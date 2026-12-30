import { randomUUID } from 'node:crypto'
import { WebSocketClient } from './websocket.js'

export const LWP_ENDPOINT = 'wss://webalfa-cm3.dingtalk.com/long'
export const LWP_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/151.0.0.0 Safari/537.36 DingWeb/3.4.0 LANG/zh_CN'
const REFERER = 'https://shanji.dingtalk.com/app/transcribes-list'
const APP_KEY = '5b46698304b45807569d343fcc5a2b61'

export class LwpError extends Error {
  constructor(code, message, options = {}) {
    super(message)
    this.name = 'LwpError'
    this.code = code
    this.status = options.status
    this.retryable = options.retryable ?? false
  }
}

/** Personal DingTalk LWP client. `call()` resolves to the response's body. */
export class LwpClient {
  constructor(session, options = {}) {
    if (!session || typeof session.oauthToken !== 'string' || !session.oauthToken) {
      throw new LwpError('LWP_SESSION_INVALID', 'An OAuth session is required')
    }
    this.endpoint = options.endpoint || LWP_ENDPOINT
    this.session = { oauthToken: session.oauthToken, cookieHeader: cookieHeader(session, this.endpoint) }
    this.options = options
    this.timeoutMs = positive(options.timeoutMs, 60000)
    this.registrationTimeoutMs = positive(options.registrationTimeoutMs, Math.min(15000, this.timeoutMs))
    this.heartbeatIntervalMs = nonNegative(options.heartbeatIntervalMs, 30000)
    this.heartbeatTimeoutMs = positive(options.heartbeatTimeoutMs, Math.min(10000, this.timeoutMs))
    this.transport = null
    this.readyPromise = null
    this.pending = new Map()
    this.sequence = 0
    this.disposed = false
    this.heartbeatTimer = null
    this.heartbeatPending = false
    this.lifecycle = new AbortController()
  }

  /**
   * Invoke an LWP API. Calls are treated as read-only unless `readOnly:false`;
   * an interrupted read is retried once. Abort and timeout are per-call.
   */
  async call(path, body, options = {}) {
    if (typeof path !== 'string' || !path) throw new LwpError('LWP_INVALID_REQUEST', 'An LWP path is required')
    const readOnly = options.readOnly !== false
    const timeoutMs = positive(options.timeoutMs, this.timeoutMs)
    let lastError
    for (let attempt = 0; attempt < 2; attempt++) {
      this.throwIfUnavailable(options.signal)
      try {
        const deadline = Date.now() + timeoutMs
        await waitFor(this.ensureReady(), options.signal, remaining(deadline))
        const transport = this.transport
        if (!transport) throw transportError('LWP_CONNECTION_CLOSED')
        const response = await this.roundTrip(transport, {
          lwp: path,
          headers: {
            referer: REFERER,
            'TRANSCRIBE-PUBLISH-TYPE': 'normal',
            mid: this.mid(),
          },
          body,
        }, options.signal, remaining(deadline))
        if (response.code !== 200) throw responseError(response, false)
        return response.body
      } catch (error) {
        lastError = normalizeError(error)
        if (!readOnly || attempt === 1 || !lastError.retryable || this.disposed || options.signal?.aborted) throw lastError
      }
    }
    throw lastError
  }

  ensureReady() {
    this.throwIfUnavailable()
    if (this.readyPromise) return this.readyPromise
    const promise = this.connectAndRegister()
    this.readyPromise = promise
    promise.catch(() => {
      if (this.readyPromise === promise) this.readyPromise = null
    })
    return promise
  }

  async connectAndRegister() {
    let transport
    try {
      transport = await this.createTransport()
      if (this.disposed) {
        disposeTransport(transport)
        throw new LwpError('LWP_DISPOSED', 'LWP client has been disposed')
      }
      this.transport = transport
      this.listen(transport)
      const response = await this.roundTrip(transport, {
        lwp: '/reg',
        headers: {
          referer: REFERER,
          'cache-header': 'app-key token ua wv',
          'app-key': APP_KEY,
          token: this.session.oauthToken,
          ua: LWP_USER_AGENT,
          dt: 'j',
          wv: 'im:0,au:0,sy:6',
          sync: '0,0;0;0;',
          'set-ver': '0',
          'reg-type': '1',
          mid: this.mid(),
        },
      }, null, this.registrationTimeoutMs)
      if (response.code !== 200) throw responseError(response, true)
      this.startHeartbeat(transport)
      return true
    } catch (error) {
      if (transport) {
        if (this.transport === transport) this.transport = null
        disposeTransport(transport)
      }
      if (this.disposed) throw new LwpError('LWP_DISPOSED', 'LWP client has been disposed')
      throw normalizeError(error)
    }
  }

  async createTransport() {
    const headers = {
      Origin: 'https://shanji.dingtalk.com',
      'User-Agent': LWP_USER_AGENT,
      'Accept-Language': 'zh-CN,zh;q=0.9',
      ...(this.session.cookieHeader ? { Cookie: this.session.cookieHeader } : {}),
    }
    const options = {
      headers,
      signal: this.lifecycle.signal,
      handshakeTimeoutMs: positive(this.options.handshakeTimeoutMs, Math.min(15000, this.timeoutMs)),
      closeTimeoutMs: positive(this.options.closeTimeoutMs, 5000),
      maxFrameBytes: positive(this.options.maxFrameBytes, 8 * 1024 * 1024),
      maxMessageBytes: positive(this.options.maxMessageBytes, 16 * 1024 * 1024),
    }
    try {
      const pending = (async () => {
        const factory = this.options.clientFactory || this.options.createClient
        if (factory) return await factory(this.endpoint, options)
        const WebSocket = this.options.WebSocket || WebSocketClient
        if (typeof WebSocket.connect === 'function') return await WebSocket.connect(this.endpoint, options)
        const client = new WebSocket(this.endpoint, options)
        if (typeof client.connect === 'function') await client.connect()
        return client
      })()
      return await duringLifetime(pending, this.lifecycle.signal)
    } catch (error) {
      if (this.disposed || this.lifecycle.signal.aborted) throw new LwpError('LWP_DISPOSED', 'LWP client has been disposed')
      if (error?.status === 401 || error?.status === 403) {
        throw new LwpError('LWP_AUTH_FAILED', 'DingTalk authentication failed', { status: error.status })
      }
      throw transportError('LWP_CONNECT_FAILED')
    }
  }

  listen(transport) {
    transport.on('message', data => {
      if (this.transport !== transport) return
      if (typeof data !== 'string') return
      let message
      try { message = JSON.parse(data) } catch { return }
      const mid = message?.headers?.mid
      if (typeof mid !== 'string') return
      const pending = this.pending.get(mid)
      if (!pending || pending.transport !== transport) return
      this.pending.delete(mid)
      pending.resolve(message)
    })
    transport.on('error', () => {
      this.transportLost(transport, 'LWP_TRANSPORT_ERROR')
      disposeTransport(transport)
    })
    transport.on('close', () => this.transportLost(transport, 'LWP_CONNECTION_CLOSED'))
  }

  roundTrip(transport, frame, signal, timeoutMs) {
    if (signal?.aborted) return Promise.reject(abortError())
    if (this.disposed) return Promise.reject(new LwpError('LWP_DISPOSED', 'LWP client has been disposed'))
    const mid = frame.headers.mid
    return new Promise((resolve, reject) => {
      let settled = false
      let timer
      const finish = (callback, value) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        signal?.removeEventListener('abort', onAbort)
        this.pending.delete(mid)
        callback(value)
      }
      const onAbort = () => finish(reject, abortError())
      const entry = {
        transport,
        resolve: value => finish(resolve, value),
        reject: error => finish(reject, error),
      }
      this.pending.set(mid, entry)
      timer = setTimeout(() => {
        finish(reject, new LwpError('LWP_TIMEOUT', 'LWP request timed out', { retryable: true }))
        if (this.transport === transport) this.transportLost(transport, 'LWP_TIMEOUT')
        disposeTransport(transport)
      }, positive(timeoutMs, this.timeoutMs))
      timer.unref?.()
      signal?.addEventListener('abort', onAbort, { once: true })
      try {
        transport.send(JSON.stringify(frame))
      } catch {
        finish(reject, transportError('LWP_TRANSPORT_ERROR'))
        if (this.transport === transport) this.transportLost(transport, 'LWP_TRANSPORT_ERROR')
        disposeTransport(transport)
      }
    })
  }

  transportLost(transport, code) {
    if (this.transport !== transport) return
    this.transport = null
    this.readyPromise = null
    this.stopHeartbeat()
    const error = code === 'LWP_TIMEOUT'
      ? new LwpError(code, 'LWP request timed out', { retryable: true })
      : transportError(code)
    for (const [mid, pending] of this.pending) {
      if (pending.transport !== transport) continue
      this.pending.delete(mid)
      pending.reject(error)
    }
  }

  startHeartbeat(transport) {
    if (!this.heartbeatIntervalMs) return
    this.heartbeatTimer = setInterval(() => {
      if (this.transport !== transport || this.disposed || this.heartbeatPending) return
      this.heartbeatPending = true
      this.roundTrip(transport, {
        lwp: '/!', headers: { referer: REFERER, mid: this.mid() },
      }, null, this.heartbeatTimeoutMs).then(response => {
        if (response.code !== 200) throw responseError(response, false)
      }).catch(() => {
        if (this.transport === transport) {
          this.transportLost(transport, 'LWP_TRANSPORT_ERROR')
          disposeTransport(transport)
        }
      }).finally(() => { this.heartbeatPending = false })
    }, this.heartbeatIntervalMs)
    this.heartbeatTimer.unref?.()
  }

  stopHeartbeat() {
    clearInterval(this.heartbeatTimer)
    this.heartbeatTimer = null
    this.heartbeatPending = false
  }

  mid() {
    return `${randomUUID()} ${++this.sequence}`
  }

  throwIfUnavailable(signal) {
    if (this.disposed) throw new LwpError('LWP_DISPOSED', 'LWP client has been disposed')
    if (signal?.aborted) throw abortError()
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.lifecycle.abort()
    this.stopHeartbeat()
    const transport = this.transport
    this.transport = null
    this.readyPromise = null
    const error = new LwpError('LWP_DISPOSED', 'LWP client has been disposed')
    for (const pending of this.pending.values()) pending.reject(error)
    this.pending.clear()
    if (transport) disposeTransport(transport)
  }
}

function responseError(response, registration) {
  const status = Number.isInteger(response.code) ? response.code : undefined
  const auth = status === 401 || status === 403 || isAuthResponse(response.body)
  if (auth) return new LwpError('LWP_AUTH_FAILED', 'DingTalk authentication failed', { status })
  if (registration) return new LwpError('LWP_REGISTER_FAILED', 'DingTalk LWP registration failed', { status })
  return new LwpError('LWP_CALL_FAILED', 'DingTalk LWP request failed', { status })
}

function isAuthResponse(body) {
  if (!body || typeof body !== 'object') return false
  const values = [body.code, body.error, body.message, body.msg]
  return values.some(value => typeof value === 'string' && /auth|token|cookie|login|session|unauthor|forbidden|expire/i.test(value))
}

function transportError(code) {
  return new LwpError(code, code === 'LWP_CONNECT_FAILED'
    ? 'Unable to connect to DingTalk LWP'
    : 'DingTalk LWP connection was interrupted', { retryable: true })
}

function abortError() {
  return new LwpError('LWP_ABORTED', 'LWP request was aborted')
}

function normalizeError(error) {
  if (error instanceof LwpError) return error
  return transportError('LWP_TRANSPORT_ERROR')
}

function disposeTransport(transport) {
  try {
    if (typeof transport.dispose === 'function') transport.dispose()
    else if (typeof transport.close === 'function') {
      const result = transport.close()
      result?.catch?.(() => {})
    }
  } catch {}
}

function duringLifetime(promise, signal) {
  if (signal.aborted) {
    promise.then(disposeTransport, () => {})
    return Promise.reject(new LwpError('LWP_DISPOSED', 'LWP client has been disposed'))
  }
  return new Promise((resolve, reject) => {
    let settled = false
    let aborted = false
    const finish = (callback, value) => {
      if (settled) return
      settled = true
      signal.removeEventListener('abort', onAbort)
      callback(value)
    }
    const onAbort = () => {
      aborted = true
      finish(reject, new LwpError('LWP_DISPOSED', 'LWP client has been disposed'))
    }
    signal.addEventListener('abort', onAbort, { once: true })
    promise.then(value => {
      if (aborted || signal.aborted) disposeTransport(value)
      finish(resolve, value)
    }, error => finish(reject, error))
  })
}

function waitFor(promise, signal, timeoutMs) {
  if (signal?.aborted) return Promise.reject(abortError())
  return new Promise((resolve, reject) => {
    let settled = false
    const finish = (callback, value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
      callback(value)
    }
    const onAbort = () => finish(reject, abortError())
    const timer = setTimeout(() => finish(reject, new LwpError('LWP_TIMEOUT', 'LWP request timed out', { retryable: true })), positive(timeoutMs, 1))
    timer.unref?.()
    signal?.addEventListener('abort', onAbort, { once: true })
    promise.then(value => finish(resolve, value), error => finish(reject, error))
  })
}

function cookieHeader(session, url) {
  if (typeof session.cookieHeader === 'string') return safeCookie(session.cookieHeader)
  const cookies = session.cookies
  if (!cookies) return ''
  let target
  try { target = new URL(url) } catch {
    throw new LwpError('LWP_INVALID_REQUEST', 'Invalid LWP endpoint')
  }
  let value
  if (typeof cookies === 'string') value = cookies
  else if (Array.isArray(cookies)) {
    value = cookies.map(cookie => {
      if (typeof cookie === 'string') return cookie
      if (!cookie || typeof cookie.name !== 'string' || typeof cookie.value !== 'string') return ''
      if (!cookieMatches(cookie, target)) return ''
      return `${cookie.name}=${cookie.value}`
    }).filter(Boolean).join('; ')
  } else if (typeof cookies === 'object') {
    value = Object.entries(cookies).map(([name, item]) => `${name}=${String(item)}`).join('; ')
  } else throw new LwpError('LWP_SESSION_INVALID', 'Invalid session cookies')
  return safeCookie(value)
}

function cookieMatches(cookie, target) {
  if (cookie.secure && !['wss:', 'https:'].includes(target.protocol)) return false
  if (cookie.domain) {
    const domain = String(cookie.domain).toLowerCase()
    const hostname = target.hostname.toLowerCase()
    if (domain.startsWith('.')) {
      if (hostname !== domain.slice(1) && !hostname.endsWith(domain)) return false
    } else if (hostname !== domain) return false
  }
  if (cookie.path) {
    const cookiePath = String(cookie.path)
    const requestPath = target.pathname || '/'
    if (requestPath !== cookiePath && (!requestPath.startsWith(cookiePath)
      || (!cookiePath.endsWith('/') && requestPath[cookiePath.length] !== '/'))) return false
  }
  return true
}

function safeCookie(value) {
  if (/[\r\n]/.test(value)) throw new LwpError('LWP_SESSION_INVALID', 'Invalid session cookies')
  return value
}

function positive(value, fallback) {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback
}

function nonNegative(value, fallback) {
  return Number.isFinite(value) && value >= 0 ? Math.floor(value) : fallback
}

function remaining(deadline) {
  return Math.max(1, deadline - Date.now())
}
