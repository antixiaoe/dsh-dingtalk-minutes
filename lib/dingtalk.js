import { setTimeout as delay } from 'node:timers/promises'

const API_ORIGIN = 'https://api.dingtalk.com'

function timeoutSignal(signal, timeoutMs) {
  const timeout = AbortSignal.timeout(timeoutMs)
  return signal ? AbortSignal.any([signal, timeout]) : timeout
}

export class DingTalkError extends Error {
  constructor(message, options = {}) {
    super(message)
    this.name = 'DingTalkError'
    this.code = options.code || 'DINGTALK_ERROR'
    this.status = options.status || 0
    this.retryable = options.retryable ?? (this.status === 429 || this.status >= 500)
  }
}

function errorMessage(body, status) {
  const code = typeof body?.code === 'string' ? body.code : ''
  const message = typeof body?.message === 'string' ? body.message : typeof body?.msg === 'string' ? body.msg : ''
  return `钉钉接口请求失败${code ? `（${code}）` : ''}${message ? `：${message}` : `，HTTP ${status}`}`
}

function safeUrl(value) {
  if (typeof value !== 'string' || !value) return null
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password) return null
    return url.toString()
  } catch { return null }
}

function extractDownloadUrl(body) {
  return safeUrl(body?.downloadUrl) || safeUrl(body?.audioUrl)
    || safeUrl(body?.result?.downloadUrl) || safeUrl(body?.result?.audioUrl) || safeUrl(body?.result?.url)
}

export function normalizeRecording(item, sn) {
  if (!item || typeof item.fileId !== 'string' || !item.fileId) throw new Error('录音列表缺少 fileId')
  const createTime = Number(item.createTime)
  return {
    fileId: item.fileId,
    title: typeof item.fileName === 'string' && item.fileName ? item.fileName : undefined,
    startedAt: Number.isFinite(createTime) && createTime > 0 ? new Date(createTime).toISOString() : null,
    durationMs: Number.isFinite(Number(item.duration)) ? Number(item.duration) : 0,
    sizeBytes: Number.isFinite(Number(item.fileSize)) ? Number(item.fileSize) : null,
    minutesId: typeof item.attributes?.minutesId === 'string' ? item.attributes.minutesId : null,
    sn,
    raw: item,
  }
}

export class DingTalkClient {
  constructor(connection, options = {}) {
    this.connection = connection
    this.fetch = options.fetch || globalThis.fetch
    this.timeoutMs = options.timeoutMs || 20000
    this.audioUrlTemplate = options.audioUrlTemplate || ''
    this.token = null
    this.tokenExpiresAt = 0
  }

  async accessToken(force = false, signal) {
    if (!force && this.token && Date.now() < this.tokenExpiresAt) return this.token
    const response = await this.fetch(`${API_ORIGIN}/v1.0/oauth2/accessToken`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ appKey: this.connection.appKey, appSecret: this.connection.appSecret }),
      signal: timeoutSignal(signal, this.timeoutMs),
    })
    const body = await response.json().catch(() => null)
    if (!response.ok || typeof body?.accessToken !== 'string') {
      throw new DingTalkError(errorMessage(body, response.status), { code: body?.code || 'AUTH_FAILED', status: response.status })
    }
    this.token = body.accessToken
    const expires = Number(body.expireIn)
    this.tokenExpiresAt = Date.now() + Math.max(60, Number.isFinite(expires) ? expires : 7200) * 1000 - 60000
    return this.token
  }

  async request(method, pathname, options = {}, attempt = 0) {
    const token = await this.accessToken(attempt > 0 && options.refreshToken === true, options.signal)
    const url = new URL(pathname, API_ORIGIN)
    for (const [key, value] of Object.entries(options.query || {})) {
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value))
    }
    let response
    try {
      response = await this.fetch(url, {
        method,
        headers: { 'x-acs-dingtalk-access-token': token, ...(options.body !== undefined ? { 'content-type': 'application/json' } : {}) },
        ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
        signal: timeoutSignal(options.signal, this.timeoutMs),
      })
    } catch (error) {
      if (error?.name === 'AbortError' || error?.name === 'TimeoutError') throw error
      throw new DingTalkError(`无法连接钉钉接口：${error.message}`, { code: 'NETWORK_ERROR', retryable: true })
    }
    const body = await response.json().catch(() => null)
    const code = typeof body?.code === 'string' ? body.code : ''
    if (!response.ok) {
      if ((code === 'request.too.fast' || response.status === 429 || response.status >= 500) && attempt < 3) {
        await delay(300 * (2 ** attempt), undefined, { signal: options.signal })
        return this.request(method, pathname, options, attempt + 1)
      }
      if ((response.status === 401 || code === 'InvalidAccessToken') && attempt === 0) {
        return this.request(method, pathname, { ...options, refreshToken: true }, attempt + 1)
      }
      throw new DingTalkError(errorMessage(body, response.status), { code: code || `HTTP_${response.status}`, status: response.status })
    }
    return body
  }

  async listAudio(request) {
    const records = []
    let nextToken
    let totalCount = 0
    for (let page = 0; page < 1000; page++) {
      const body = await this.request('POST', '/v1.0/dvi/device/audio/list', {
        body: {
          deviceType: 'A1', sn: request.sn,
          ...(request.startTimestamp ? { startTimestamp: request.startTimestamp } : {}),
          ...(request.endTimestamp ? { endTimestamp: request.endTimestamp } : {}),
          ...(nextToken ? { nextToken } : {}),
        },
        signal: request.signal,
      })
      if (!Array.isArray(body?.result)) throw new DingTalkError('录音列表响应缺少 result 数组', { code: 'INVALID_RESPONSE' })
      records.push(...body.result.map(item => normalizeRecording(item, request.sn)))
      totalCount = Number(body.totalCount) || records.length
      nextToken = typeof body.nextToken === 'string' && body.nextToken ? body.nextToken : undefined
      if (!nextToken || body.result.length === 0) break
    }
    return { records, totalCount }
  }

  async deviceDetails(sn, signal) {
    const body = await this.request('POST', '/v1.0/dvi/device/list', {
      body: { deviceType: 'A1', snList: [sn] }, signal,
    })
    if (!Array.isArray(body?.result)) throw new DingTalkError('设备详情响应缺少 result 数组', { code: 'INVALID_RESPONSE' })
    return body.result.map(item => ({
      sn: typeof item?.sn === 'string' ? item.sn : '',
      deviceName: typeof item?.deviceName === 'string' ? item.deviceName : '',
      bindTimestamp: typeof item?.bindTimestamp === 'string' ? item.bindTimestamp : '',
    }))
  }

  async a1DeviceDetails(sn, signal) {
    const body = await this.request('POST', '/v1.0/dvi/a1/devices/info/query', {
      body: { sn }, signal,
    })
    const item = body?.result?.device
    if (!item || typeof item !== 'object') return []
    return [{
      sn: typeof item.sn === 'string' ? item.sn : '',
      deviceName: typeof item.deviceName === 'string' ? item.deviceName : '',
      deviceModel: typeof item.deviceModel === 'string' ? item.deviceModel : '',
      bindingStatus: typeof item.bindingStatus === 'string' ? item.bindingStatus : '',
      bindTimestamp: item.bindTimestamp === undefined ? '' : String(item.bindTimestamp),
    }]
  }

  async transcriptSummary(fileId, signal) {
    const body = await this.request('GET', '/v1.0/dvi/transcripts/summary', {
      query: { fileId, deviceType: 'A1' }, signal,
    })
    return typeof body?.result?.content === 'string' ? body.result.content : ''
  }

  async aiSummary(fileId, agentId, signal) {
    const body = await this.request('POST', '/v1.0/minutes/smartdevice/aisummary', {
      body: { openFileId: fileId, ...(agentId ? { agentId } : {}) }, signal,
    })
    const items = Array.isArray(body?.aiSummaryList) ? [...body.aiSummaryList].sort((a, b) => (a.order || 0) - (b.order || 0)) : []
    const state = Number(body?.state ?? items[0]?.state ?? 0)
    const text = items.filter(item => typeof item.summary === 'string' && item.summary).map(item => {
      const title = typeof item.title === 'string' && item.title ? `## ${item.title}\n\n` : ''
      return `${title}${item.summary}`
    }).join('\n\n')
    return { state, text, items }
  }

  async minutesText(minutesId, unionId, signal) {
    const segments = []
    let nextToken
    for (let page = 0; page < 1000; page++) {
      const body = await this.request('GET', `/v1.0/minutes/flashMinutes/${encodeURIComponent(minutesId)}/textInfos`, {
        query: { unionId, ...(nextToken ? { nextToken } : {}) }, signal,
      })
      const paragraphs = Array.isArray(body?.paragraphList) ? body.paragraphList : []
      for (const paragraph of paragraphs) {
        if (typeof paragraph?.paragraph !== 'string') continue
        segments.push({
          ...paragraph,
          speaker: paragraph.speakerDisplay?.nickName || paragraph.nickName || paragraph.subSpeakerId || paragraph.unionId || '',
        })
      }
      nextToken = typeof body?.nextToken === 'string' && body.nextToken ? body.nextToken : undefined
      if (!body?.hasNext || !nextToken || paragraphs.length === 0) break
    }
    return { segments }
  }

  audioCandidate(file) {
    const raw = file.rawRemote ?? file.raw
    const direct = extractDownloadUrl(raw) || extractDownloadUrl(raw?.attributes)
    if (direct) return direct
    if (!this.audioUrlTemplate) return null
    return safeUrl(this.audioUrlTemplate.replaceAll('{fileId}', encodeURIComponent(file.fileId)))
  }

  async downloadAudio(file, signal) {
    let url = this.audioCandidate(file)
    if (!url) {
      let body
      try {
        body = await this.request('POST', '/v1.0/dvi/device/audio/download', {
          body: { deviceType: 'A1', fileId: file.fileId }, signal,
        })
      } catch (error) {
        if (error instanceof DingTalkError && (error.code === 'request.permission.denied' || error.status === 403)) {
          throw new DingTalkError(error.message, { code: 'AUDIO_WHITELIST_REQUIRED', status: error.status })
        }
        throw error
      }
      url = extractDownloadUrl(body)
      if (!url) throw new DingTalkError('音频下载接口没有返回 result.url 下载地址', { code: 'AUDIO_URL_MISSING' })
    }
    let response = await this.fetch(url, { signal: timeoutSignal(signal, this.timeoutMs) })
    const mediaType = response.headers.get('content-type')?.toLowerCase() || ''
    if (mediaType.includes('application/json')) {
      const body = await response.json().catch(() => null)
      if (!response.ok) throw new DingTalkError(errorMessage(body, response.status), { code: body?.code || 'AUDIO_DOWNLOAD_FAILED', status: response.status })
      url = extractDownloadUrl(body)
      if (!url) throw new DingTalkError('音频接口没有返回下载地址', { code: 'AUDIO_URL_MISSING' })
      response = await this.fetch(url, { signal: timeoutSignal(signal, this.timeoutMs) })
    }
    if (!response.ok) throw new DingTalkError(`音频下载失败，HTTP ${response.status}`, { code: 'AUDIO_MEDIA_DOWNLOAD_FAILED', status: response.status })
    const finalMediaType = response.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase() || ''
    const validMedia = finalMediaType.startsWith('audio/')
      || ['application/octet-stream', 'binary/octet-stream', 'application/mp4'].includes(finalMediaType)
    if (!validMedia || !response.body) {
      await response.body?.cancel().catch(() => {})
      throw new DingTalkError(`音频下载返回了无效内容类型：${finalMediaType || '未提供'}`, { code: 'AUDIO_CONTENT_TYPE_INVALID' })
    }
    return response
  }
}
