import { createHash } from 'node:crypto'
import { formatDingTalkSummary } from './dingtalk-summary.js'
import { LwpClient } from './lwp.js'

const LIST_PATH = '/r/Adaptor/PortalMinutesI/fetchMinutesDataList'
const DETAIL_PATH = '/r/Adaptor/PortalMinutesI/minutesDetailV2'
const PARAGRAPHS_PATH = '/r/Adaptor/MinutesAppI/minutesParagraphList'
const MEETING_BRIEF_PATH = '/r/Adaptor/PortalMinutesI/queryMeetingBrief'
const AUDIO_HOST = 'mozi-conf-tingwu.oss-cn-beijing.aliyuncs.com'
const MAX_AUDIO_SCAN_NODES = 2000

export class PersonalMinutesError extends Error {
  constructor(message, options = {}) {
    super(message)
    this.name = 'PersonalMinutesError'
    this.code = options.code || 'PERSONAL_MINUTES_ERROR'
    this.retryable = options.retryable ?? false
  }
}

export function contentFingerprint(value) {
  return createHash('sha256').update(JSON.stringify(value ?? null)).digest('hex')
}

function finiteNumber(value, fallback = 0) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function isoTime(value) {
  const timestamp = finiteNumber(value, NaN)
  if (!Number.isFinite(timestamp) || timestamp <= 0) return null
  const milliseconds = timestamp < 100000000000 ? timestamp * 1000 : timestamp > 100000000000000 ? timestamp / 1000 : timestamp
  const date = new Date(milliseconds)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

function text(value) {
  return typeof value === 'string' ? value : ''
}

function identifier(value) {
  return typeof value === 'string' ? value : Number.isFinite(Number(value)) && value !== null && value !== '' ? String(value) : ''
}

export function normalizePersonalMinute(item) {
  if (!item || typeof item.uuid !== 'string' || !item.uuid) {
    throw new PersonalMinutesError('听记列表缺少 uuid', { code: 'INVALID_RESPONSE' })
  }
  const taskId = identifier(item.taskId) || identifier(item.id)
  const bizType = finiteNumber(item.bizType ?? item.businessType, 2)
  const startTime = finiteNumber(item.startTime, 0)
  const durationMicros = finiteNumber(item.durationMicros, 0)
  return {
    source: 'personal',
    uuid: item.uuid,
    minutesId: item.uuid,
    taskId,
    bizType,
    title: text(item.title) || undefined,
    summary: text(item.fullTextSummary) || text(item.summary) || undefined,
    startedAt: isoTime(startTime),
    durationMs: Math.max(0, Math.round(durationMicros / 1000)),
    sizeBytes: Number.isFinite(Number(item.size)) ? Number(item.size) : null,
    raw: {
      uuid: item.uuid,
      taskId,
      bizType,
      title: text(item.title),
      startTime,
      durationMicros,
      scene: text(item.scene),
    },
  }
}

function normalizeKeywords(value) {
  const items = Array.isArray(value) ? value : Array.isArray(value?.keywords) ? value.keywords : []
  return items.map(item => typeof item === 'string' ? item : text(item?.keyword) || text(item?.name)).filter(Boolean).slice(0, 50)
}

function optionalTime(value) {
  const number = finiteNumber(value, NaN)
  return Number.isFinite(number) ? number : undefined
}

function timelineClock(value) {
  const seconds = Math.max(0, Math.round(value / 1000))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainder = String(seconds % 60).padStart(2, '0')
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${remainder}`
    : `${minutes}:${remainder}`
}

function normalizeMeetingBrief(value, fallbackSummary) {
  const brief = value?.data && typeof value.data === 'object' ? value.data : value
  const fullText = formatDingTalkSummary(text(brief?.fullTextSummary?.value) || text(brief?.fullTextSummary))
  const sourceChapters = Array.isArray(brief?.keypoints)
    ? brief.keypoints
    : Array.isArray(brief?.keyPoints) ? brief.keyPoints : []
  const chapters = sourceChapters.map((chapter, index) => {
    const content = Array.isArray(chapter?.content)
      ? chapter.content.map(item => typeof item === 'string' ? item : text(item?.value) || text(item?.summary)).filter(Boolean).join('\n')
      : text(chapter?.content)
    const beginTime = optionalTime(chapter?.beginTime ?? chapter?.startTime)
    const endTime = optionalTime(chapter?.endTime)
    return {
      order: index + 1,
      uuid: identifier(chapter?.uuid) || undefined,
      title: text(chapter?.topic) || text(chapter?.title) || `章节 ${index + 1}`,
      summary: text(chapter?.summary) || content,
      beginTime,
      endTime,
      keywords: [],
    }
  }).filter(chapter => chapter.summary)
  const actions = (Array.isArray(brief?.tingwuActions) ? brief.tingwuActions : []).map((action, index) => ({
    order: index + 1,
    uuid: identifier(action?.uuid) || undefined,
    value: text(action?.value) || text(action?.content),
    assignee: text(action?.assignee) || undefined,
    beginTime: optionalTime(action?.beginTime),
  })).filter(action => action.value)
  const chapterText = chapters.map(chapter => {
    const range = chapter.beginTime !== undefined
      ? `${timelineClock(chapter.beginTime)}${chapter.endTime !== undefined ? `–${timelineClock(chapter.endTime)}` : ''}\n`
      : ''
    return `## ${chapter.title}\n${range}${chapter.summary}`
  }).join('\n\n')
  let summary = fullText || chapterText || fallbackSummary
  const missingActions = actions.filter(action => !summary.includes(action.value))
  if (missingActions.length) {
    const actionText = missingActions.map(action => `- ${action.value}${action.assignee ? `（负责人：${action.assignee}）` : ''}`).join('\n')
    summary = `${summary}${summary ? '\n\n' : ''}## 待办事项\n${actionText}`
  }
  const items = [...chapters]
  if (actions.length) {
    items.push({
      order: items.length + 1,
      title: '待办事项',
      summary: actions.map(action => `${action.value}${action.assignee ? `（负责人：${action.assignee}）` : ''}`).join('\n'),
      keywords: [],
      actions,
    })
  }
  return {
    summary,
    items: items.length ? items : [{ order: 1, title: 'AI 纪要', summary, keywords: [] }],
    complete: Boolean(fullText.trim() || chapters.length),
  }
}

function audioCandidate(value) {
  if (typeof value !== 'string' || !value) return null
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password || url.hostname !== AUDIO_HOST) return null
    if (!url.pathname.toLowerCase().endsWith('.mp3')) return null
    return { url: url.toString(), fingerprint: contentFingerprint(`${url.origin}${url.pathname}`) }
  } catch { return null }
}

export function extractPersonalAudio(detail) {
  const candidates = new Map()
  const seen = new WeakSet()
  let nodes = 0
  function walk(value) {
    if (!value || typeof value !== 'object' || seen.has(value) || nodes >= MAX_AUDIO_SCAN_NODES) return
    seen.add(value)
    nodes++
    for (const child of Object.values(value)) {
      const candidate = audioCandidate(child)
      if (candidate) candidates.set(candidate.fingerprint, candidate)
      else if (child && typeof child === 'object') walk(child)
    }
  }
  walk(detail)
  if (candidates.size !== 1) return null
  return [...candidates.values()][0]
}

function normalizeParagraph(paragraph) {
  const speaker = text(paragraph?.speakerDisplayModel?.nickName)
    || text(paragraph?.speakerDisplayModel?.nickname)
    || text(paragraph?.speakerDisplay?.nickName)
    || text(paragraph?.nickName)
  const startTime = finiteNumber(paragraph?.originalStartTime ?? paragraph?.startTime, NaN)
  const endTime = finiteNumber(paragraph?.originalEndTime ?? paragraph?.endTime, NaN)
  return {
    uuid: identifier(paragraph?.uuid) || identifier(paragraph?.paragraphUuid) || undefined,
    paragraph: text(paragraph?.paragraph) || text(paragraph?.text),
    speaker,
    speakerId: identifier(paragraph?.speakerId) || identifier(paragraph?.subSpeakerId) || undefined,
    startTime: Number.isFinite(startTime) ? startTime : undefined,
    endTime: Number.isFinite(endTime) ? endTime : undefined,
    timeUnit: 'unknown',
  }
}

function timeoutSignal(signal, timeoutMs) {
  const timeout = AbortSignal.timeout(timeoutMs)
  return signal ? AbortSignal.any([signal, timeout]) : timeout
}

export class PersonalMinutesClient {
  constructor(session, options = {}) {
    this.lwp = options.lwp || new LwpClient(session, { timeoutMs: options.timeoutMs })
    this.fetch = options.fetch || globalThis.fetch
    this.timeoutMs = options.timeoutMs || 20000
    this.audioTimeoutMs = options.audioTimeoutMs || 10 * 60 * 1000
    this.audioUrlProvider = options.audioUrlProvider || null
    this.detailCache = new Map()
  }

  async checkConnection({ signal } = {}) {
    const body = await this.lwp.call(LIST_PATH, [{
      pageSize: 1, offset: '0', belongingConditionId: 'noLimit', tagId: 'noLimit', sourceConditionIdList: ['all'],
    }], { signal, timeoutMs: this.timeoutMs })
    if (!Array.isArray(body?.itemList)) throw new PersonalMinutesError('听记列表响应格式无效', { code: 'INVALID_RESPONSE' })
    return { checkedAt: new Date().toISOString() }
  }

  async listMinutes({ signal, pageSize = 50, maxPages = 1000 } = {}) {
    const records = []
    const seenUuids = new Set()
    const seenOffsets = new Set()
    let offset = '0'
    let truncated = false
    for (let page = 0; page < maxPages; page++) {
      if (seenOffsets.has(offset)) throw new PersonalMinutesError('听记列表分页游标未前进', { code: 'PAGINATION_LOOP' })
      seenOffsets.add(offset)
      const body = await this.lwp.call(LIST_PATH, [{
        pageSize, offset, belongingConditionId: 'noLimit', tagId: 'noLimit', sourceConditionIdList: ['all'],
      }], { signal, timeoutMs: this.timeoutMs })
      if (!Array.isArray(body?.itemList)) throw new PersonalMinutesError('听记列表响应缺少 itemList', { code: 'INVALID_RESPONSE' })
      for (const item of body.itemList) {
        const record = normalizePersonalMinute(item)
        if (!seenUuids.has(record.uuid)) {
          seenUuids.add(record.uuid)
          records.push(record)
        }
      }
      if (!body.hasMore) return { records, truncated }
      const nextOffset = text(body.offset)
      if (!nextOffset || nextOffset === offset || body.itemList.length === 0) {
        throw new PersonalMinutesError('听记列表分页响应不完整', { code: 'PAGINATION_LOOP' })
      }
      offset = nextOffset
      truncated = page + 1 >= maxPages
    }
    return { records, truncated: true }
  }

  async detail(record, { signal } = {}) {
    const key = record.uuid
    if (this.detailCache.has(key)) return this.detailCache.get(key)
    const pending = (async () => {
      const body = await this.lwp.call(DETAIL_PATH, [{
        taskId: record.taskId, uuid: record.uuid, bizType: record.bizType,
        enableScreen: true, enableCloudMeeting: true, enableMinutesDetailTab: true, skipLowClientVersionCheck: false,
      }], { signal, timeoutMs: this.timeoutMs })
      const data = body?.data && typeof body.data === 'object' ? body.data : body
      const fallbackSummary = text(data?.summary) || text(data?.fullTextSummary) || text(record.summary)
      let brief = null
      let summaryError = null
      try {
        brief = await this.lwp.call(MEETING_BRIEF_PATH, [record.uuid], { signal, timeoutMs: this.timeoutMs })
      } catch (error) {
        if (signal?.aborted) throw error
        summaryError = error
      }
      const normalizedSummary = normalizeMeetingBrief(brief, fallbackSummary)
      const summary = normalizedSummary.summary
      const keywords = normalizeKeywords(data?.keywordsInfo)
      const summaryItems = normalizedSummary.items.map(item => ({ ...item, keywords: item.keywords?.length ? item.keywords : keywords }))
      const audio = extractPersonalAudio(data)
      return {
        title: text(data?.title) || undefined,
        summary,
        summaryItems,
        summaryComplete: normalizedSummary.complete,
        summaryError,
        keywords,
        summaryFingerprint: contentFingerprint({ summary, items: summaryItems, keywords }),
        audioUrl: audio?.url || null,
        audioFingerprint: audio?.fingerprint || null,
      }
    })()
    this.detailCache.set(key, pending)
    try { return await pending } catch (error) {
      this.detailCache.delete(key)
      throw error
    }
  }

  async transcript(record, { signal, maxPages = 1000 } = {}) {
    const segments = []
    const seenParagraphs = new Set()
    const seenCursors = new Set()
    let cursor = null
    let truncated = false
    for (let page = 0; page < maxPages; page++) {
      try {
        const params = { taskUuid: record.uuid, taskId: record.taskId, pageSize: 50 }
        if (cursor) { params.startTime = cursor.startTime; params.uuid = cursor.uuid }
        const cursorKey = cursor ? JSON.stringify([cursor.startTime, cursor.uuid]) : 'first'
        if (seenCursors.has(cursorKey)) throw new PersonalMinutesError('逐字稿分页游标未前进', { code: 'PAGINATION_LOOP' })
        seenCursors.add(cursorKey)
        const body = await this.lwp.call(PARAGRAPHS_PATH, [params], { signal, timeoutMs: this.timeoutMs })
        if (!Array.isArray(body?.itemList)) throw new PersonalMinutesError('逐字稿响应缺少 itemList', { code: 'INVALID_RESPONSE' })
        const hasMore = body.hasMore ?? body.hasNext
        if (body.itemList.length === 0) {
          if (hasMore) throw new PersonalMinutesError('逐字稿在仍有下一页时返回空页', { code: 'INVALID_RESPONSE' })
          return { segments, truncated }
        }
        for (const item of body.itemList) {
          const paragraph = normalizeParagraph(item)
          if (paragraph.uuid && seenParagraphs.has(paragraph.uuid)) continue
          if (paragraph.uuid) seenParagraphs.add(paragraph.uuid)
          segments.push(paragraph)
        }
        // The real last page can be non-empty and have no usable next cursor.
        // Older responses omit hasMore, so a short page is also a terminal page.
        if (hasMore === false || (hasMore !== true && body.itemList.length < 50)) {
          return { segments, truncated }
        }
        const last = normalizeParagraph(body.itemList.at(-1))
        const next = { startTime: last.startTime, uuid: last.uuid }
        if (!next.uuid || next.startTime === undefined || (cursor && next.startTime === cursor.startTime && next.uuid === cursor.uuid)) {
          throw new PersonalMinutesError('逐字稿分页游标无效', { code: 'PAGINATION_LOOP' })
        }
        cursor = next
        truncated = page + 1 >= maxPages
      } catch (error) {
        if (signal?.aborted || segments.length === 0) throw error
        return { segments, truncated: true, error }
      }
    }
    return { segments, truncated: true }
  }

  async downloadAudio(record, { signal } = {}) {
    const detail = await this.detail(record, { signal })
    let url = detail.audioUrl
    let fingerprint = detail.audioFingerprint
    if (!url && this.audioUrlProvider) {
      const supplied = await this.audioUrlProvider(record, { signal })
      const candidate = audioCandidate(supplied)
      url = candidate?.url || null
      fingerprint = candidate?.fingerprint || null
    }
    if (!url) throw new PersonalMinutesError('该听记尚未提供可用的 MP3 播放地址', { code: 'AUDIO_URL_MISSING', retryable: true })
    let response
    try {
      response = await this.fetch(url, { signal: timeoutSignal(signal, this.audioTimeoutMs) })
    } catch (error) {
      if (signal?.aborted) throw error
      if (error?.name === 'AbortError' || error?.name === 'TimeoutError') {
        throw new PersonalMinutesError('音频下载超时，请检查网络后重试', { code: 'AUDIO_DOWNLOAD_TIMEOUT', retryable: true })
      }
      throw new PersonalMinutesError('音频下载网络请求失败', { code: 'AUDIO_NETWORK_ERROR', retryable: true })
    }
    if (!response.ok) {
      await response.body?.cancel().catch(() => {})
      throw new PersonalMinutesError(`音频下载失败，HTTP ${response.status}`, { code: 'AUDIO_DOWNLOAD_FAILED', retryable: response.status >= 500 || response.status === 429 })
    }
    const mediaType = response.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase() || ''
    if (!['audio/mpeg', 'audio/mp3', 'application/octet-stream', 'binary/octet-stream'].includes(mediaType) || !response.body) {
      await response.body?.cancel().catch(() => {})
      throw new PersonalMinutesError(`音频下载返回了无效内容类型：${mediaType || '未提供'}`, { code: 'AUDIO_CONTENT_TYPE_INVALID' })
    }
    return { response, fingerprint }
  }

  async dispose() {
    await this.lwp.dispose()
  }
}
