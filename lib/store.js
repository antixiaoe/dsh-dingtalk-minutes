import { createHash } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { mkdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pipeline } from 'node:stream/promises'
import { Readable, Transform } from 'node:stream'
import { MAX_AUDIO_BYTES } from './audio.js'
import { formatDingTalkSummary } from './dingtalk-summary.js'
import { createSummaryArtifacts } from './summary-document.js'

const AUDIO_EXTENSIONS = new Set(['aac', 'm4a', 'mp3', 'mp4', 'ogg', 'opus', 'wav'])
export const FIXED_CATEGORIES = Object.freeze(['未分类', '会议', '访谈', '课程', '灵感', '其他'])
const FIXED_CATEGORY_SET = new Set(FIXED_CATEGORIES)

export function idForFile(fileId) {
  return `a1-${createHash('sha256').update(String(fileId)).digest('hex').slice(0, 24)}`
}

export function idForPersonalUuid(uuid) {
  return `personal-${createHash('sha256').update(`dingtalk-personal\0${String(uuid)}`).digest('hex').slice(0, 24)}`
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

function normalizeNote(note) {
  return asText(note).replace(/\s+/g, ' ').trim().slice(0, 120)
}

function localDay(timestamp) {
  const date = new Date(timestamp || '')
  if (!Number.isFinite(date.getTime())) return null
  const pad = value => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function matchesRequest(record, request, { ignoreCategory = false } = {}) {
  const query = asText(request.query).trim().toLocaleLowerCase()
  const category = asText(request.category).trim()
  const month = asText(request.month).trim()
  if (!ignoreCategory && category && record.category !== category) return false
  if (month && monthOf(record.startedAt) !== month) return false
  if (query && !asText(record.searchText).toLocaleLowerCase().includes(query)) return false
  const fromTimestamp = Number.isFinite(request.fromTimestamp) ? request.fromTimestamp : null
  const toTimestamp = Number.isFinite(request.toTimestamp) ? request.toTimestamp : null
  if (fromTimestamp !== null || toTimestamp !== null) {
    const startedAt = Date.parse(record.startedAt || '')
    if (!Number.isFinite(startedAt)) return false
    if (fromTimestamp !== null && startedAt < fromTimestamp) return false
    if (toTimestamp !== null && startedAt >= toTimestamp) return false
  }
  return true
}

function summarizeRecords(records) {
  const daily = new Map()
  for (const record of records) {
    const day = localDay(record.startedAt)
    if (!day) continue
    const bucket = daily.get(day) || { day, count: 0, durationMs: 0 }
    bucket.count += 1
    bucket.durationMs += Number.isFinite(record.durationMs) ? record.durationMs : 0
    daily.set(day, bucket)
  }
  return {
    total: records.length,
    withAudio: records.filter(record => record.audio?.state === 'ready').length,
    withTranscript: records.filter(record => record.transcript?.state === 'ready').length,
    withSummary: records.filter(record => record.summary?.state === 'ready').length,
    withGeneratedSummary: records.filter(record => record.generatedSummary?.state === 'ready').length,
    activeDays: daily.size,
    totalDurationMs: records.reduce((total, record) => total + (Number.isFinite(record.durationMs) ? record.durationMs : 0), 0),
    daily: [...daily.values()].sort((left, right) => left.day.localeCompare(right.day)),
  }
}

function categoryCounts(records) {
  const counts = new Map()
  for (const record of records) {
    const category = record.category || '未分类'
    counts.set(category, (counts.get(category) || 0) + 1)
  }
  return Object.fromEntries(counts)
}

function selectSummarySource(detail) {
  if (detail.transcriptText?.trim()) return { kind: '完整 ASR', text: detail.transcriptText }
  if (detail.transcriptSummaryText?.trim()) return { kind: '转写概要', text: detail.transcriptSummaryText }
  if (detail.summaryText?.trim()) return { kind: '钉钉 AI 摘要', text: detail.summaryText }
  return null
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

function chaptersMarkdown(value) {
  let items = value
  if (typeof value === 'string') {
    try { items = JSON.parse(value) } catch { return '' }
  }
  if (!Array.isArray(items)) return ''
  const clock = value => {
    if (!Number.isFinite(value)) return ''
    const seconds = Math.max(0, Math.round(value / 1000))
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const remainder = String(seconds % 60).padStart(2, '0')
    return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${remainder}` : `${minutes}:${remainder}`
  }
  const lines = []
  for (const [index, item] of items.slice(0, 500).entries()) {
    if (!item || typeof item !== 'object') continue
    const title = asText(item.title).replace(/\s+/g, ' ').trim() || `章节 ${index + 1}`
    const summary = asText(item.summary).trim()
    const actions = Array.isArray(item.actions) ? item.actions : []
    if (!summary && !actions.length) continue
    lines.push(`## ${title}`, '')
    const start = clock(item.beginTime)
    const end = clock(item.endTime)
    if (start || end) lines.push(`🕒 ${start}${start && end ? ' – ' : ''}${end}`, '')
    const keywords = Array.isArray(item.keywords) ? item.keywords.filter(keyword => typeof keyword === 'string' && keyword.trim()).slice(0, 50) : []
    if (keywords.length) lines.push(`关键词：${keywords.join('、')}`, '')
    if (actions.length) {
      for (const action of actions.slice(0, 100)) {
        const value = asText(action?.value).replace(/\s+/g, ' ').trim()
        if (!value) continue
        const assignee = asText(action?.assignee).replace(/\s+/g, ' ').trim()
        lines.push(`- ${value}${assignee ? `（负责人：${assignee}）` : ''}`)
      }
      lines.push('')
    } else {
      lines.push(summary, '')
    }
  }
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()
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
      summaryJson: record.summary?.state === 'ready' ? path.join(directory, 'summary.json') : null,
      metadata: path.join(directory, 'metadata.json'),
      aiSummary: record.generatedSummary?.state === 'ready' ? path.join(directory, 'ai-summary.md') : null,
      aiSummaryJson: record.generatedSummary?.state === 'ready' ? path.join(directory, 'ai-summary.json') : null,
      visualSummary: record.generatedSummary?.state === 'ready' ? path.join(directory, 'visual-summary.svg') : null,
    }
  }

  toListRecord(record) {
    const preview = formatDingTalkSummary(record.summary?.textCache || record.preview || '').slice(0, 240)
    return {
      id: record.id,
      title: record.title,
      startedAt: record.startedAt ?? null,
      durationMs: Number.isFinite(record.durationMs) ? record.durationMs : 0,
      category: record.category || '未分类',
      tags: normalizeTags(record.tags),
      note: normalizeNote(record.note),
      hasGeneratedSummary: record.generatedSummary?.state === 'ready',
      generatedSummaryState: record.generatedSummary?.state || 'empty',
      generatedSummaryUpdatedAt: record.generatedSummary?.updatedAt || null,
      summaryJob: record.summaryJob ? {
        state: record.summaryJob.state,
        startedAt: record.summaryJob.startedAt || null,
        finishedAt: record.summaryJob.finishedAt || null,
        error: record.summaryJob.error || null,
      } : null,
      speakers: Array.isArray(record.speakers) ? record.speakers : [],
      month: monthOf(record.startedAt),
      preview,
      hasAudio: record.audio?.state === 'ready',
      hasTranscript: record.transcript?.state === 'ready',
      hasTranscriptSummary: record.transcriptSummary?.state === 'ready',
      hasSummary: record.summary?.state === 'ready',
      audioState: record.audio?.state || 'pending',
      audioSizeBytes: Number.isFinite(record.audio?.sizeBytes) ? record.audio.sizeBytes : null,
      transcriptState: record.transcript?.state || 'pending',
      transcriptSummaryState: record.transcriptSummary?.state || 'pending',
      summaryState: record.summary?.state || 'pending',
      syncError: record.syncError || null,
    }
  }

  list(request = {}) {
    const category = asText(request.category).trim()
    const offset = Number.isSafeInteger(request.offset) && request.offset >= 0 ? request.offset : 0
    const limit = Number.isSafeInteger(request.limit) ? Math.max(1, Math.min(100, request.limit)) : 50
    const all = Object.values(this.index.records)
    const withoutCategory = all.filter(record => matchesRequest(record, request, { ignoreCategory: true }))
    const filtered = category ? withoutCategory.filter(record => record.category === category) : withoutCategory
    const sorted = [...filtered].sort((left, right) => String(right.startedAt || '').localeCompare(String(left.startedAt || '')))
    const legacyCategories = [...new Set(all.map(record => record.category || '未分类'))]
      .filter(category => !FIXED_CATEGORY_SET.has(category)).sort((a, b) => a.localeCompare(b, 'zh-CN'))
    const categories = [...FIXED_CATEGORIES, ...legacyCategories]
    const months = [...new Set(all.map(record => monthOf(record.startedAt)))].sort().reverse()
    return {
      records: sorted.slice(offset, offset + limit).map(record => this.toListRecord(record)),
      total: filtered.length,
      facets: { categories, fixedCategories: [...FIXED_CATEGORIES], months },
      analytics: { ...summarizeRecords(filtered), categoryCounts: categoryCounts(withoutCategory) },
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
    const [transcriptText, transcriptSummaryText, summaryText, generatedSummaryText, summaryJson] = await Promise.all([
      readOptional(paths.transcript), readOptional(paths.transcriptSummary), readOptional(paths.summary), readOptional(paths.aiSummary), readOptional(paths.summaryJson),
    ])
    const detail = {
      ...this.toListRecord(record),
      transcriptText,
      transcriptSummaryText,
      summaryText: formatDingTalkSummary(summaryText),
      chaptersText: chaptersMarkdown(summaryJson),
      generatedSummaryText,
      visualSummaryUrl: paths.visualSummary ? `/dingtalk-minutes/visual-summary/${encodeURIComponent(id)}` : null,
      audioUrl: paths.audio ? `/dingtalk-minutes/audio/${encodeURIComponent(id)}` : null,
      localFiles: paths,
    }
    return { ...detail, summarySourceKind: selectSummarySource(detail)?.kind || null }
  }

  async summarySource(id, jobId) {
    const record = this.index.records[id]
    if (!record) throw new Error('记录不存在')
    if (jobId !== undefined && (record.summaryJob?.id !== jobId || record.summaryJob?.state !== 'pending')) {
      throw new Error('总结任务已失效，请从详情重新发起')
    }
    const source = selectSummarySource(await this.detail(id))
    if (!source) throw new Error('该记录没有可用于总结的文本')
    return source
  }

  async beginSummaryJob(id, jobId) {
    return this.mutate(async () => {
      const record = this.index.records[id]
      if (!record) throw new Error('记录不存在')
      if (typeof jobId !== 'string' || !jobId) throw new Error('无效总结任务')
      record.summaryJob = { id: jobId, state: 'pending', startedAt: new Date().toISOString(), error: null }
      return this.toListRecord(record)
    })
  }

  async cancelSummaryJob(id, jobId, message) {
    return this.mutate(async () => {
      const record = this.index.records[id]
      if (!record || record.summaryJob?.id !== jobId || record.summaryJob?.state !== 'pending') return false
      record.summaryJob = {
        ...record.summaryJob,
        state: 'error',
        finishedAt: new Date().toISOString(),
        error: asText(message).slice(0, 300) || '总结会话未能发起',
      }
      return this.toListRecord(record)
    })
  }

  async saveGeneratedSummary(id, jobId, input) {
    return this.mutate(async () => {
      const record = this.index.records[id]
      if (!record) throw new Error('记录不存在')
      if (record.summaryJob?.id !== jobId || record.summaryJob?.state !== 'pending') {
        throw new Error('总结任务已失效，不能覆盖较新的结果')
      }
      const source = selectSummarySource(await this.detail(id))
      if (!source) throw new Error('该记录没有可用于总结的文本')
      const artifacts = createSummaryArtifacts(input, {
        sourceText: source.text,
        sourceKind: source.kind,
        title: record.title,
        generatedAt: new Date().toISOString(),
      })
      const directory = this.recordDir(id)
      await Promise.all([
        atomicWrite(path.join(directory, 'ai-summary.json'), artifacts.json),
        atomicWrite(path.join(directory, 'ai-summary.md'), artifacts.markdown),
        atomicWrite(path.join(directory, 'visual-summary.svg'), artifacts.svg),
      ])
      const finishedAt = new Date().toISOString()
      record.generatedSummary = {
        state: 'ready',
        updatedAt: finishedAt,
        sourceKind: source.kind,
        sourceCharacters: source.text.length,
        textCache: artifacts.markdown,
      }
      record.summaryJob = { ...record.summaryJob, state: 'ready', finishedAt, error: null }
      this.refreshSearchText(record)
      return this.toListRecord(record)
    })
  }

  visualSummaryFile(id) {
    const record = this.index.records[id]
    if (!record || record.generatedSummary?.state !== 'ready') return null
    return this.relativePaths(record).visualSummary
  }

  async upsertRemote(remote) {
    return this.mutate(async () => {
      const personal = remote.source === 'personal'
      const id = personal ? idForPersonalUuid(remote.uuid) : idForFile(remote.fileId)
      const existing = this.index.records[id]
      const startedAt = remote.startedAt || existing?.startedAt || null
      const identity = personal ? remote.uuid : remote.fileId
      const title = remote.title || existing?.title || `钉钉录音 ${startedAt || identity}`
      const record = {
        ...existing,
        id,
        source: personal ? 'personal' : existing?.source || 'legacy',
        fileId: personal ? existing?.fileId || null : String(remote.fileId),
        uuid: personal ? remote.uuid : existing?.uuid || null,
        taskId: personal ? remote.taskId || existing?.taskId || '' : existing?.taskId || null,
        bizType: personal ? remote.bizType ?? existing?.bizType ?? 2 : existing?.bizType ?? null,
        minutesId: remote.minutesId || existing?.minutesId || null,
        agentId: remote.agentId || existing?.agentId || null,
        sn: remote.sn || existing?.sn || null,
        title,
        startedAt,
        durationMs: Number.isFinite(remote.durationMs) ? remote.durationMs : existing?.durationMs ?? 0,
        remoteSizeBytes: Number.isFinite(remote.sizeBytes) ? remote.sizeBytes : existing?.remoteSizeBytes ?? null,
        category: existing?.category || '未分类',
        tags: normalizeTags(existing?.tags),
        note: normalizeNote(existing?.note),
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
    record[kind] = {
      state: text || segments?.length ? 'ready' : 'empty',
      updatedAt: new Date().toISOString(),
      ...(value?.fingerprint ? { fingerprint: value.fingerprint } : {}),
    }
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
    const pieces = [record.title, record.note, record.category, ...(record.tags || []), ...(record.speakers || [])]
    for (const [kind, file] of [['transcript', 'transcript.md'], ['transcriptSummary', 'transcript-summary.md'], ['summary', 'summary.md'], ['generatedSummary', 'ai-summary.md']]) {
      if (overrides[kind] !== undefined) pieces.push(overrides[kind])
      else if (record[kind]?.textCache) pieces.push(record[kind].textCache)
    }
    record.searchText = pieces.join('\n')
    for (const kind of ['transcript', 'transcriptSummary', 'summary', 'generatedSummary']) {
      if (overrides[kind] !== undefined && record[kind]) record[kind].textCache = overrides[kind].slice(0, 2000000)
    }
  }

  async saveAudio(id, response, options = {}) {
    const record = this.index.records[id]
    if (!record) throw new Error('记录不存在')
    if (!response?.body) throw new Error('音频响应没有内容')
    const maxBytes = Number.isSafeInteger(options.maxBytes) && options.maxBytes > 0 ? options.maxBytes : MAX_AUDIO_BYTES
    const lengthHeader = response.headers.get('content-length')?.trim() || ''
    const declaredLength = Number(lengthHeader)
    if (lengthHeader && /^\d+$/.test(lengthHeader) && (!Number.isSafeInteger(declaredLength) || declaredLength > maxBytes)) {
      await response.body.cancel().catch(() => {})
      throw new Error('音频超过本机大小上限')
    }
    const extension = safeExtension(options.extension)
    const file = path.join(this.recordDir(id), `audio.${extension}`)
    const temporary = `${file}.download-${process.pid}`
    let received = 0
    const limiter = new Transform({
      transform(chunk, _encoding, callback) {
        received += chunk.length
        if (received > maxBytes) callback(new Error('音频超过本机大小上限'))
        else callback(null, chunk)
      },
    })
    try {
      await pipeline(Readable.fromWeb(response.body), limiter, createWriteStream(temporary, { mode: 0o600 }))
      const info = await stat(temporary)
      if (info.size === 0) throw new Error('音频下载结果为空文件')
      await rename(temporary, file)
      record.audio = {
        state: 'ready', extension, mime: audioMime(extension, options.mime),
        sizeBytes: info.size, updatedAt: new Date().toISOString(),
        ...(options.fingerprint ? { fingerprint: options.fingerprint } : {}),
      }
      return record
    } catch (error) {
      await unlink(temporary).catch(() => {})
      throw error
    }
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
      const changes = {}
      if (request.category !== undefined) {
        if (typeof request.category !== 'string') throw new Error('无效分类')
        const category = request.category.trim() || '未分类'
        if (!FIXED_CATEGORY_SET.has(category) && category !== record.category) throw new Error('无效分类')
        changes.category = category
      }
      if (request.tags !== undefined) changes.tags = normalizeTags(request.tags)
      if (request.note !== undefined) {
        if (typeof request.note !== 'string') throw new Error('无效备注')
        changes.note = normalizeNote(request.note)
      }
      Object.assign(record, changes)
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
