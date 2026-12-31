import { PersonalMinutesClient, PersonalMinutesError, contentFingerprint } from './personal.js'
import { idForPersonalUuid } from './store.js'

function transcriptFingerprint(segments) {
  return contentFingerprint(segments.map(segment => ({
    uuid: segment.uuid || '', paragraph: segment.paragraph, speaker: segment.speaker, speakerId: segment.speakerId,
    startTime: segment.startTime, endTime: segment.endTime,
  })))
}

async function markFailure(store, record, kind, message) {
  const state = record[kind]?.state === 'ready' ? 'ready' : 'error'
  await store.markKind(record.id, kind, state, message)
}

export class SyncEngine {
  constructor(store, getSession, options = {}) {
    this.store = store
    this.getSession = getSession
    this.options = options
    this.current = null
    this.abort = null
    this.capabilities = {
      audioDownload: 'unknown',
      fullTranscript: 'unknown',
      aiSummary: 'unknown',
    }
  }

  async run(request = {}) {
    if (this.current) return this.current
    this.current = this.perform(request).finally(() => { this.current = null })
    return this.current
  }

  createClient(session) {
    if (this.options.createClient) return this.options.createClient(session)
    return new PersonalMinutesClient(session, {
      fetch: this.options.fetch,
      timeoutMs: this.options.timeoutMs,
      audioTimeoutMs: this.options.audioTimeoutMs,
      audioUrlProvider: this.options.audioUrlProvider,
    })
  }

  async perform() {
    const controller = new AbortController()
    this.abort = controller
    const signal = controller.signal
    const session = await this.getSession()
    if (!session?.oauthToken) throw new PersonalMinutesError('请先在钉钉听记面板连接个人钉钉账号', { code: 'AUTH_REQUIRED' })
    if (Number.isFinite(session.oauthTokenExpiresAt) && session.oauthTokenExpiresAt <= Date.now()) {
      throw new PersonalMinutesError('个人钉钉登录已过期，请重新连接', { code: 'AUTH_EXPIRED' })
    }
    const client = this.createClient(session)
    const startedAt = new Date().toISOString()
    await this.store.setSync({ running: true, lastStartedAt: startedAt, lastError: null, truncated: false, progress: '正在读取个人听记列表' })
    const result = {
      discovered: 0, added: 0, audioDownloaded: 0, transcripts: 0,
      transcriptSummaries: 0, summaries: 0, errors: 0, truncated: false,
    }
    try {
      const listed = await client.listMinutes({ signal })
      result.discovered = listed.records.length
      result.truncated = listed.truncated
      if (listed.truncated) result.errors++
      for (let index = 0; index < listed.records.length; index++) {
        signal.throwIfAborted()
        const remote = listed.records[index]
        const recordId = idForPersonalUuid(remote.uuid)
        const wasExisting = Boolean(this.store.raw(recordId))
        await this.store.upsertRemote(remote)
        let record = this.store.raw(recordId)
        if (!wasExisting) result.added++
        const errors = []
        await this.store.setSync({ running: true, progress: `正在同步 ${index + 1}/${listed.records.length}：${record.title}` })

        let detail = null
        try {
          detail = await client.detail(remote, { signal })
          if (detail.title && detail.title !== record.title) {
            record = await this.store.upsertRemote({ ...remote, title: detail.title })
          }
          await this.syncSummary(record, detail, result, errors)
        } catch (error) {
          if (signal.aborted) throw error
          const message = `AI 摘要：${error.message}`
          await markFailure(this.store, record, 'summary', error.message)
          errors.push(message)
        }

        await this.syncTranscript(client, remote, record, result, errors, signal)
        await this.syncAudio(client, remote, record, detail, result, errors, signal)
        record.syncError = errors.length ? errors.join('；') : null
        if (errors.length) result.errors++
        await this.store.setSync({ running: true, progress: `已完成 ${index + 1}/${listed.records.length}` })
      }
      const finishedAt = new Date().toISOString()
      const warnings = []
      if (result.errors) warnings.push(`${result.errors} 个同步项目未完成`)
      if (result.truncated) warnings.push('列表分页未达到终点')
      await this.store.setSync({
        running: false, lastFinishedAt: finishedAt, lastResult: result,
        lastError: warnings.join('；') || null, truncated: result.truncated, progress: null,
      })
      return result
    } catch (error) {
      await this.store.setSync({
        running: false, lastFinishedAt: new Date().toISOString(), lastResult: result,
        lastError: error.message, truncated: result.truncated, progress: null,
      })
      throw error
    } finally {
      await client.dispose()
      if (this.abort === controller) this.abort = null
    }
  }

  async syncSummary(record, detail, result, errors) {
    const canWrite = detail.summary && (detail.summaryComplete || record.summary?.state !== 'ready')
    if (canWrite && (record.summary?.state !== 'ready' || record.summary.fingerprint !== detail.summaryFingerprint)) {
      await this.store.writeTextKind(record.id, 'summary', {
        text: detail.summary,
        fingerprint: detail.summaryFingerprint,
        items: detail.summaryItems || [{ order: 1, title: 'AI 纪要', summary: detail.summary, keywords: detail.keywords }],
      })
      result.summaries++
    } else if (detail.summary && record.summary?.state === 'ready' && record.summary.error && !detail.summaryError) {
      await this.store.markKind(record.id, 'summary', 'ready', null)
    }
    if (detail.summaryError && !detail.summaryComplete) {
      const message = `完整 AI 纪要读取失败，已保留现有摘要：${detail.summaryError.message}`
      await markFailure(this.store, record, 'summary', message)
      errors.push(message)
    } else if (!detail.summary) {
      if (record.summary?.state !== 'ready') await this.store.markKind(record.id, 'summary', 'pending', '钉钉尚未生成 AI 摘要')
      return
    }
    this.capabilities.aiSummary = 'available'
  }

  async syncTranscript(client, remote, record, result, errors, signal) {
    try {
      const { segments, truncated, error: pageError } = await client.transcript(remote, { signal })
      if (!segments.length) {
        if (record.transcript?.state !== 'ready') await this.store.markKind(record.id, 'transcript', 'pending', '钉钉尚未生成完整逐字稿')
        return
      }
      const fingerprint = transcriptFingerprint(segments)
      if (record.transcript?.state !== 'ready' || record.transcript.fingerprint !== fingerprint) {
        await this.store.writeTextKind(record.id, 'transcript', {
          text: segments.map(segment => segment.paragraph).join('\n'), segments, fingerprint,
        })
        result.transcripts++
      } else if (record.transcript.error && !truncated && !pageError) {
        await this.store.markKind(record.id, 'transcript', 'ready', null)
      }
      this.capabilities.fullTranscript = 'available'
      if (truncated || pageError) {
        const message = pageError
          ? `分页中断，已保存 ${segments.length} 段已读取内容，当前逐字稿不完整：${pageError.message}`
          : '逐字稿分页未达到终点，请下次同步继续核对'
        await markFailure(this.store, record, 'transcript', message)
        errors.push(`完整逐字稿：${message}`)
      }
    } catch (error) {
      if (signal.aborted) throw error
      await markFailure(this.store, record, 'transcript', error.message)
      errors.push(`完整逐字稿：${error.message}`)
      this.capabilities.fullTranscript = error.code === 'AUTH_EXPIRED' ? 'permission-denied' : 'unknown'
    }
  }

  async syncAudio(client, remote, record, detail, result, errors, signal) {
    if (record.audio?.state === 'ready' && (!detail?.audioFingerprint || record.audio.fingerprint === detail.audioFingerprint)) return
    try {
      const downloaded = await client.downloadAudio(remote, { signal })
      const response = downloaded.response || downloaded
      const fingerprint = downloaded.fingerprint || detail?.audioFingerprint
      await this.store.saveAudio(record.id, response, { extension: 'mp3', mime: 'audio/mpeg', fingerprint })
      result.audioDownloaded++
      this.capabilities.audioDownload = 'available'
    } catch (error) {
      if (signal.aborted) throw error
      const message = error?.name === 'TimeoutError' ? '音频下载超时，请检查网络后重试' : error.message
      await markFailure(this.store, record, 'audio', message)
      errors.push(`原始音频：${message}`)
    }
  }

  stop() {
    this.abort?.abort()
  }
}
