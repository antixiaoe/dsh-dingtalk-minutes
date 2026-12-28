import { idForFile } from './store.js'
import { DingTalkClient, DingTalkError } from './dingtalk.js'

function isPending(error) {
  return ['minutes.not.exists', 'file.not.found', 'query.file.error'].includes(error?.code)
}

function isPermission(error) {
  return error?.code === 'request.permission.denied' || error?.status === 401 || error?.status === 403
}

export class SyncEngine {
  constructor(store, getConnection, options = {}) {
    this.store = store
    this.getConnection = getConnection
    this.options = options
    this.current = null
    this.abort = null
    this.capabilities = {
      audioDownload: 'unknown',
      fullTranscript: 'requires-union-id',
      aiSummary: 'unknown',
    }
  }

  async run(request = {}) {
    if (this.current) return this.current
    this.current = this.perform(request).finally(() => { this.current = null })
    return this.current
  }

  async perform(request) {
    const controller = new AbortController()
    this.abort = controller
    const signal = controller.signal
    const connection = await this.getConnection()
    if (!connection.appKey || !connection.appSecret) throw new Error('请先在钉钉听记面板配置 AppKey 和 AppSecret')
    if (!connection.sn) throw new Error('请先配置 A1/A1 Pro 的设备 SN')
    this.capabilities.fullTranscript = connection.unionId ? 'unknown' : 'requires-union-id'
    const startedAt = new Date().toISOString()
    if (request.full) this.capabilities.audioDownload = 'unknown'
    await this.store.setSync({ running: true, lastStartedAt: startedAt, lastError: null, progress: '正在读取录音列表' })
    const result = { discovered: 0, added: 0, audioDownloaded: 0, transcripts: 0, transcriptSummaries: 0, summaries: 0, errors: 0 }
    try {
      const client = new DingTalkClient(connection, {
        fetch: this.options.fetch, timeoutMs: this.options.timeoutMs,
        audioUrlTemplate: this.options.audioUrlTemplate,
      })
      // DingTalk filters by recording start time, not upload time. A rolling
      // reconciliation window catches recordings uploaded after offline use.
      const startTimestamp = request.full
        ? undefined : Date.now() - (this.options.initialLookbackDays || 90) * 86400000
      const listed = await client.listAudio({ sn: connection.sn, startTimestamp, endTimestamp: Date.now(), signal })
      result.discovered = listed.records.length
      for (let index = 0; index < listed.records.length; index++) {
        signal.throwIfAborted()
        const remote = listed.records[index]
        const id = idForFile(remote.fileId)
        if (!this.store.raw(id)) result.added++
        const record = await this.store.upsertRemote(remote)
        const errors = []
        await this.store.setSync({ running: true, progress: `正在同步 ${index + 1}/${listed.records.length}：${record.title}` })
        await this.syncTranscriptSummary(client, record, result, errors, signal)
        await this.syncFullTranscript(client, record, result, errors, signal, connection.unionId)
        await this.syncAiSummary(client, record, result, errors, signal)
        await this.syncAudio(client, record, result, errors, signal)
        record.syncError = errors.length ? errors.join('；') : null
        await this.store.setSync({ running: true, progress: `已完成 ${index + 1}/${listed.records.length}` })
      }
      result.errors += errorsForResult(this.store)
      const finishedAt = new Date().toISOString()
      const lastError = result.errors ? `${result.errors} 条记录存在未完成的同步项目` : null
      await this.store.setSync({ running: false, lastFinishedAt: finishedAt, lastResult: result, lastError, progress: null })
      return result
    } catch (error) {
      await this.store.setSync({ running: false, lastFinishedAt: new Date().toISOString(), lastResult: result, lastError: error.message, progress: null })
      throw error
    }
  }

  async syncTranscriptSummary(client, record, result, errors, signal) {
    if (record.transcriptSummary?.state === 'ready') return
    try {
      const text = await client.transcriptSummary(record.fileId, signal)
      if (text) {
        await this.store.writeTextKind(record.id, 'transcriptSummary', { text })
        result.transcriptSummaries++
      } else await this.store.markKind(record.id, 'transcriptSummary', 'pending', '钉钉尚未生成听记概要')
    } catch (error) {
      if (signal?.aborted) throw error
      if (isPending(error)) await this.store.markKind(record.id, 'transcriptSummary', 'pending', '钉钉尚未生成听记概要')
      else {
        await this.store.markKind(record.id, 'transcriptSummary', isPermission(error) ? 'permission-denied' : 'error', error.message)
        errors.push(`听记概要：${error.message}`)
      }
    }
  }

  async syncAiSummary(client, record, result, errors, signal) {
    if (record.summary?.state === 'ready') return
    try {
      const summary = await client.aiSummary(record.fileId, record.agentId, signal)
      if (summary.state === 2 && summary.text) {
        await this.store.writeTextKind(record.id, 'summary', { text: summary.text, items: summary.items })
        result.summaries++
        this.capabilities.aiSummary = 'available'
      } else if (summary.state === 3) await this.store.markKind(record.id, 'summary', 'error', '钉钉 AI 总结生成失败')
      else await this.store.markKind(record.id, 'summary', 'pending', '钉钉 AI 总结尚未生成')
    } catch (error) {
      if (signal?.aborted) throw error
      if (isPending(error)) await this.store.markKind(record.id, 'summary', 'pending', '该录音暂未关联可读取的 AI 总结')
      else {
        if (isPermission(error)) this.capabilities.aiSummary = 'permission-denied'
        await this.store.markKind(record.id, 'summary', isPermission(error) ? 'permission-denied' : 'error', error.message)
        errors.push(`AI 总结：${error.message}`)
      }
    }
  }

  async syncFullTranscript(client, record, result, errors, signal, unionId) {
    if (record.transcript?.state === 'ready') return
    if (!record.minutesId) {
      await this.store.markKind(record.id, 'transcript', 'pending', '录音尚未返回 minutesId，等待钉钉生成听记')
      return
    }
    if (!unionId) {
      await this.store.markKind(record.id, 'transcript', 'requires-union-id', '配置操作者 UnionId 后可尝试读取完整 ASR')
      return
    }
    try {
      const transcript = await client.minutesText(record.minutesId, unionId, signal)
      if (transcript.segments.length === 0) {
        await this.store.markKind(record.id, 'transcript', 'pending', '听记暂未返回转写段落')
        return
      }
      await this.store.writeTextKind(record.id, 'transcript', {
        text: transcript.segments.map(segment => segment.paragraph).join('\n'), segments: transcript.segments,
      })
      result.transcripts++
      this.capabilities.fullTranscript = 'available'
    } catch (error) {
      if (signal?.aborted) throw error
      if (isPending(error)) await this.store.markKind(record.id, 'transcript', 'pending', '完整听记尚未生成或当前操作者不可见')
      else if (error?.status === 404) {
        this.capabilities.fullTranscript = 'unavailable'
        await this.store.markKind(record.id, 'transcript', 'unavailable', '当前组织或应用未开放完整听记接口')
      } else {
        if (isPermission(error)) this.capabilities.fullTranscript = 'permission-denied'
        await this.store.markKind(record.id, 'transcript', isPermission(error) ? 'permission-denied' : 'error', error.message)
        errors.push(`完整 ASR：${error.message}`)
      }
    }
  }

  async syncAudio(client, record, result, errors, signal) {
    if (record.audio?.state === 'ready') return
    if (this.capabilities.audioDownload === 'whitelist-required') {
      record.audio = { ...record.audio, state: 'whitelist-required', error: '音频下载权限或组织白名单未满足' }
      return
    }
    try {
      const response = await client.downloadAudio(record, signal)
      const mime = response.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase()
      const mimeExtension = {
        'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/aac': 'aac',
        'audio/ogg': 'ogg', 'audio/opus': 'opus', 'audio/wav': 'wav', 'audio/x-wav': 'wav',
      }[mime]
      const fileName = record.rawRemote?.fileName || ''
      const fileExtension = fileName.includes('.') ? fileName.split('.').pop() : ''
      await this.store.saveAudio(record.id, response, {
        extension: mimeExtension || fileExtension, mime,
      })
      result.audioDownloaded++
      this.capabilities.audioDownload = 'available'
    } catch (error) {
      if (signal?.aborted) throw error
      const whitelist = error instanceof DingTalkError && error.code === 'AUDIO_WHITELIST_REQUIRED'
      if (whitelist) this.capabilities.audioDownload = 'whitelist-required'
      await this.store.markKind(record.id, 'audio', whitelist ? 'whitelist-required' : 'error', error.message)
      if (!whitelist) errors.push(`原始音频：${error.message}`)
    }
  }

  stop() {
    this.abort?.abort()
  }
}

function errorsForResult(store) {
  return Object.values(store.index.records).filter(record => record.syncError).length
}
