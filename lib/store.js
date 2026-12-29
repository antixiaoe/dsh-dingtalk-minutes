import { createHash } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { mkdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pipeline } from 'node:stream/promises'
import { Readable } from 'node:stream'

const AUDIO_EXTENSIONS = new Set(['aac', 'm4a', 'mp3', 'mp4', 'ogg', 'opus', 'wav'])

export function idForFile(fileId) {
  return `a1-${createHash('sha256').update(String(fileId)).digest('hex').slice(0, 24)}`
}

function emptyIndex() {
  return { version: 1, records: Object.create(null), sync: { running: false } }
}

function asText(value) {
  return typeof value === 'string' ? value : ''
}

function monthOf(iso) {
  return typeof iso === 'string' && /^\d{4}-\d{2}/.test(iso) ? iso.slice(0, 7) : '未注明日期'
}

function normalizeTags(tags) {
  if (!Array.isArray(tags)) return []
  return [...new Set(tags.filter(tag => typeof tag === 'string').map(tag => tag.trim()).filter(Boolean))].slice(0, 20)
}

function safeExtension(value) {
  const extension = asText(value).toLowerCase().replace(/^\./, '')
  return AUDIO_EXTENSIONS.has(extension) ? extension : 'm4a'
}

function audioMime(extension, supplied) {
  if (typeof supplied === 'string' && /^audio\/[a-z0-9.+-]+$/i.test(supplied)) return supplied
  return {
    aac: 'audio/aac', m4a: 'audio/mp4', mp3: 'audio/mpeg', mp4: 'audio/mp4',
    ogg: 'audio/ogg', opus: 'audio/ogg', wav: 'audio/wav',
  }[extension] ?? 'application/octet-stream'
}

async function atomicWrite(file, data, mode = 0o600) {
  const temporary = `${file}.tmp-${process.pid}-${Math.random().toString(16).slice(2)}`
  await writeFile(temporary, data, { mode })
  await rename(temporary, file)
}

function transcriptMarkdown(record, text, segments) {
  const lines = [`# ${record.title}`, '']
  if (record.startedAt) lines.push(`- 开始时间：${record.startedAt}`)
  if (record.speakers?.length) lines.push(`- 发言人：${record.speakers.join('、')}`)
  lines.push('', '## ASR 转写', '')
  if (Array.isArray(segments) && segments.length > 0) {
    for (const segment of segments) {
      const speaker = asText(segment.speaker ?? segment.speakerId) || '发言人'
      const start = Number.isFinite(segment.startTime)
        ? ` [${segment.timeUnit === 'ms' ? `${Math.round(segment.startTime / 1000)}s` : `start=${segment.startTime}`}]` : ''
      const paragraph = asText(segment.paragraph ?? segment.text)
      if (paragraph) lines.push(`**${speaker}${start}** ${paragraph}`, '')
    }
  } else {
    lines.push(text || '暂无完整转写。', '')
  }
  return lines.join('\n')
}

export class LocalStore {
  constructor(dataDir) {
    this.dataDir = path.resolve(dataDir)
    this.indexPath = path.join(this.dataDir, 'index.json')
    this.index = emptyIndex()
    this.queue = Promise.resolve()
  }

  async init() {
    await mkdir(this.dataDir, { recursive: true, mode: 0o700 })
    await mkdir(path.join(this.dataDir, 'records'), { recursive: true, mode: 0o700 })
    try {
      const parsed = JSON.parse(await readFile(this.indexPath, 'utf8'))
      if (parsed?.version !== 1 || typeof parsed.records !== 'object' || parsed.records === null || Array.isArray(parsed.records)) {
        throw new Error('不支持的本地索引格式')
      }
      const records = Object.assign(Object.create(null), parsed.records)
      this.index = { ...emptyIndex(), ...parsed, records, sync: { ...parsed.sync, running: false } }
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
      await atomicWrite(this.indexPath, JSON.stringify(this.index, null, 2))
    }
  }

  async persist() {
    await atomicWrite(this.indexPath, JSON.stringify(this.index, null, 2))
  }

  mutate(operation) {
    const pending = this.queue.then(async () => {
      const result = await operation()
      await this.persist()
      return result
    })
    this.queue = pending.catch(() => {})
    return pending
  }

  recordDir(id) {
    const record = this.index.records[id]
    if (!record) throw new Error('记录不存在')
    return path.join(this.dataDir, 'records', id)
  }

  relativePaths(record) {
    const directory = path.join(this.dataDir, 'records', record.id)
    const extension = safeExtension(record.audio?.extension)
    return {
      audio: record.audio?.state === 'ready' ? path.join(directory, `audio.${extension}`) : null,
      transcript: record.transcript?.state === 'ready' ? path.join(directory, 'transcript.md') : null,
      transcriptSummary: record.transcriptSummary?.state === 'ready' ? path.join(directory, 'transcript-summary.md') : null,
      summary: record.summary?.state === 'ready' ? path.join(directory, 'summary.md') : null,
      metadata: path.join(directory, 'metadata.json'),
    }
  }

  toListRecord(record) {
    return {
      id: record.id,
      title: record.title,
      startedAt: record.startedAt ?? null,
      durationMs: Number.isFinite(record.durationMs) ? record.durationMs : 0,
      category: record.category || '未分类',
      tags: normalizeTags(record.tags),
      speakers: Array.isArray(record.speakers) ? record.speakers : [],
      month: monthOf(record.startedAt),
      preview: record.preview || '',
      hasAudio: record.audio?.state === 'ready',
      hasTranscript: record.transcript?.state === 'ready',
      hasTranscriptSummary: record.transcriptSummary?.state === 'ready',
      hasSummary: record.summary?.state === 'ready',
      audioState: record.audio?.state || 'pending',
      transcriptState: record.transcript?.state || 'pending',
      transcriptSummaryState: record.transcriptSummary?.state || 'pending',
      summaryState: record.summary?.state || 'pending',
      syncError: record.syncError || null,
    }
  }

  list(request = {}) {
    const query = asText(request.query).trim().toLocaleLowerCase()
    const category = asText(request.category).trim()
    const month = asText(request.month).trim()
    const fromTimestamp = Number.isFinite(request.fromTimestamp) ? request.fromTimestamp : null
    const toTimestamp = Number.isFinite(request.toTimestamp) ? request.toTimestamp : null
    const offset = Number.isSafeInteger(request.offset) && request.offset >= 0 ? request.offset : 0
    const limit = Number.isSafeInteger(request.limit) ? Math.max(1, Math.min(100, request.limit)) : 50
    const all = Object.values(this.index.records)
    const filtered = all.filter(record => {
      if (category && record.category !== category) return false
      if (month && monthOf(record.startedAt) !== month) return false
      if (query && !asText(record.searchText).toLocaleLowerCase().includes(query)) return false
      if (fromTimestamp !== null || toTimestamp !== null) {
        const startedAt = Date.parse(record.startedAt || '')
        if (!Number.isFinite(startedAt)) return false
        if (fromTimestamp !== null && startedAt < fromTimestamp) return false
        if (toTimestamp !== null && startedAt >= toTimestamp) return false
      }
      return true
    }).sort((left, right) => String(right.startedAt || '').localeCompare(String(left.startedAt || '')))
    const categories = [...new Set(all.map(record => record.category || '未分类'))].sort((a, b) => a.localeCompare(b, 'zh-CN'))
    const months = [...new Set(all.map(record => monthOf(record.startedAt)))].sort().reverse()
    return {
      records: filtered.slice(offset, offset + limit).map(record => this.toListRecord(record)),
      total: filtered.length,
      facets: { categories, months },
    }
  }

  get(id) {
    const record = this.index.records[id]
    return record ? this.toListRecord(record) : null
  }

  raw(id) {
    return this.index.records[id]
  }

  async detail(id) {
    const record = this.index.records[id]
    if (!record) return null
    const paths = this.relativePaths(record)
    const readOptional = async file => {
      if (!file) return ''
      try { return await readFile(file, 'utf8') } catch (error) {
        if (error?.code === 'ENOENT') return ''
        throw error
      }
    }
    const [transcriptText, transcriptSummaryText, summaryText] = await Promise.all([
      readOptional(paths.transcript), readOptional(paths.transcriptSummary), readOptional(paths.summary),
    ])
    return {
      ...this.toListRecord(record),
      transcriptText,
      transcriptSummaryText,
      summaryText,
      audioUrl: paths.audio ? `/dingtalk-minutes/audio/${encodeURIComponent(id)}` : null,
      localFiles: paths,
    }
  }

  async upsertRemote(remote) {
    return this.mutate(async () => {
      const id = idForFile(remote.fileId)
      const existing = this.index.records[id]
      const startedAt = remote.startedAt || existing?.startedAt || null
      const title = remote.title || existing?.title || `钉钉录音 ${startedAt || remote.fileId}`
      const record = {
        ...existing,
        id,
        fileId: String(remote.fileId),
        minutesId: remote.minutesId || existing?.minutesId || null,
        agentId: remote.agentId || existing?.agentId || null,
        sn: remote.sn || existing?.sn || null,
        title,
        startedAt,
        durationMs: Number.isFinite(remote.durationMs) ? remote.durationMs : existing?.durationMs ?? 0,
        remoteSizeBytes: Number.isFinite(remote.sizeBytes) ? remote.sizeBytes : existing?.remoteSizeBytes ?? null,
        category: existing?.category || '未分类',
        tags: normalizeTags(existing?.tags),
        speakers: Array.isArray(remote.speakers) ? remote.speakers : existing?.speakers || [],
        audio: existing?.audio || { state: 'pending' },
        transcript: existing?.transcript || { state: 'pending' },
        transcriptSummary: existing?.transcriptSummary || { state: 'pending' },
        summary: existing?.summary || { state: 'pending' },
        preview: existing?.preview || '',
        searchText: existing?.searchText || `${title} ${id}`,
        rawRemote: remote.raw ?? existing?.rawRemote ?? null,
        firstSeenAt: existing?.firstSeenAt || new Date().toISOString(),
        lastSeenAt: new Date().toISOString(),
      }
      await mkdir(this.recordDirFor(record), { recursive: true, mode: 0o700 })
      this.index.records[id] = record
      this.refreshSearchText(record)
      await atomicWrite(path.join(this.recordDir(id), 'metadata.json'), JSON.stringify(record.rawRemote ?? record, null, 2))
      return record
    })
  }

  recordDirFor(record) {
    return path.join(this.dataDir, 'records', record.id)
  }

  async writeTextKind(id, kind, value) {
    const record = this.index.records[id]
    if (!record) throw new Error('记录不存在')
    const text = asText(value?.text)
    const segments = value?.segments
    const names = { transcript: 'transcript.md', transcriptSummary: 'transcript-summary.md', summary: 'summary.md' }
    const file = path.join(this.recordDir(id), names[kind])
    if (!names[kind]) throw new Error('未知内容类型')
    const body = kind === 'transcript' ? transcriptMarkdown(record, text, segments) : text
    if (kind === 'transcript' && segments !== undefined) {
      await atomicWrite(path.join(this.recordDir(id), 'transcript.json'), JSON.stringify(segments ?? [], null, 2))
    }
    await atomicWrite(file, body)
    if (kind === 'summary' && Array.isArray(value?.items)) {
      await atomicWrite(path.join(this.recordDir(id), 'summary.json'), JSON.stringify(value.items, null, 2))
    }
    record[kind] = { state: text || segments?.length ? 'ready' : 'empty', updatedAt: new Date().toISOString() }
    record.preview = kind === 'summary' && text ? text.slice(0, 240) : record.preview || text.slice(0, 240)
    const speakers = new Set(record.speakers || [])
    if (Array.isArray(segments)) {
      for (const segment of segments) {
        const speaker = asText(segment.speaker ?? segment.speakerId)
        if (speaker) speakers.add(speaker)
      }
    }
    record.speakers = [...speakers]
    this.refreshSearchText(record, { [kind]: body })
    return record
  }

  refreshSearchText(record, overrides = {}) {
    const pieces = [record.title, record.category, ...(record.tags || []), ...(record.speakers || [])]
    for (const [kind, file] of [['transcript', 'transcript.md'], ['transcriptSummary', 'transcript-summary.md'], ['summary', 'summary.md']]) {
      if (overrides[kind] !== undefined) pieces.push(overrides[kind])
      else if (record[kind]?.textCache) pieces.push(record[kind].textCache)
    }
    record.searchText = pieces.join('\n')
    for (const kind of ['transcript', 'transcriptSummary', 'summary']) {
      if (overrides[kind] !== undefined && record[kind]) record[kind].textCache = overrides[kind].slice(0, 2000000)
    }
  }

  async saveAudio(id, response, options = {}) {
    const record = this.index.records[id]
    if (!record) throw new Error('记录不存在')
    if (!response?.body) throw new Error('音频响应没有内容')
    const extension = safeExtension(options.extension)
    const file = path.join(this.recordDir(id), `audio.${extension}`)
    const temporary = `${file}.download-${process.pid}`
    try {
      await pipeline(Readable.fromWeb(response.body), createWriteStream(temporary, { mode: 0o600 }))
    } catch (error) {
      await unlink(temporary).catch(() => {})
      throw error
    }
    await rename(temporary, file)
    const info = await stat(file)
    if (info.size === 0) {
      await unlink(file).catch(() => {})
      throw new Error('音频下载结果为空文件')
    }
    record.audio = {
      state: 'ready', extension, mime: audioMime(extension, options.mime),
      sizeBytes: info.size, updatedAt: new Date().toISOString(),
    }
    return record
  }

  audioFile(id) {
    const record = this.index.records[id]
    if (!record || record.audio?.state !== 'ready') return null
    const file = this.relativePaths(record).audio
    return file ? { file, mime: record.audio.mime || audioMime(record.audio.extension), sizeBytes: record.audio.sizeBytes } : null
  }

  async markKind(id, kind, state, message) {
    const record = this.index.records[id]
    if (!record) return
    record[kind] = { ...record[kind], state, error: message || null, updatedAt: new Date().toISOString() }
  }

  async updateMetadata(request) {
    return this.mutate(async () => {
      const record = this.index.records[request.id]
      if (!record) throw new Error('记录不存在')
      if (typeof request.category === 'string') record.category = request.category.trim().slice(0, 80) || '未分类'
      if (request.tags !== undefined) record.tags = normalizeTags(request.tags)
      this.refreshSearchText(record)
      return this.toListRecord(record)
    })
  }

  async setSync(sync) {
    return this.mutate(async () => {
      this.index.sync = { ...this.index.sync, ...sync }
      return this.index.sync
    })
  }

  counts() {
    const records = Object.values(this.index.records)
    return {
      total: records.length,
      withAudio: records.filter(record => record.audio?.state === 'ready').length,
      withTranscript: records.filter(record => record.transcript?.state === 'ready').length,
      withSummary: records.filter(record => record.summary?.state === 'ready').length,
      totalDurationMs: records.reduce((total, record) => total + (Number.isFinite(record.durationMs) ? record.durationMs : 0), 0),
    }
  }

  async cleanupPartialDownload(id) {
    const record = this.index.records[id]
    if (!record) return
    const extension = safeExtension(record.audio?.extension)
    const temporary = path.join(this.recordDir(id), `audio.${extension}.download-${process.pid}`)
    await unlink(temporary).catch(() => {})
  }
}
