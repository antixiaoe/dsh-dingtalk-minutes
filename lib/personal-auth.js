import { AUDIO_URL_EXPRESSION, DINGTALK_TRANSCRIBES_URL, launchChrome } from './chrome.js'
import { setTimeout as delay } from 'node:timers/promises'

export const PERSONAL_SESSION_REF = 'DINGTALK_PERSONAL_SESSION'
export const PERSONAL_SESSION_VERSION = 1

const COOKIE_HOSTS = Object.freeze(['shanji.dingtalk.com', 'webalfa-cm3.dingtalk.com'])
const LOGIN_STATES = new Set(['idle', 'waiting', 'validating', 'ready', 'cancelled', 'error'])

export class PersonalAuthError extends Error {
  constructor(message, options = {}) {
    super(message, options.cause ? { cause: options.cause } : undefined)
    this.name = 'PersonalAuthError'
    this.code = options.code || 'PERSONAL_AUTH_ERROR'
  }
}

function clockMilliseconds(now) {
  const value = typeof now === 'function' ? now() : Date.now()
  return value instanceof Date ? value.getTime() : Number(value)
}

function validHost(hostname) {
  return COOKIE_HOSTS.includes(String(hostname || '').toLowerCase())
}

function domainMatches(hostname, domain) {
  const host = String(hostname || '').toLowerCase()
  const cookieDomain = String(domain || '').toLowerCase()
  if (!cookieDomain) return false
  if (cookieDomain.startsWith('.')) return host === cookieDomain.slice(1) || host.endsWith(cookieDomain)
  return host === cookieDomain
}

function expiresMilliseconds(expires) {
  const value = Number(expires)
  if (!Number.isFinite(value) || value <= 0) return null
  // CDP cookie expiry is expressed in Unix seconds, including fractional seconds.
  return Math.floor(value * 1000)
}

function normalizeCookie(cookie, now) {
  if (!cookie || typeof cookie.name !== 'string' || !cookie.name || typeof cookie.value !== 'string') return null
  if (typeof cookie.domain !== 'string' || !COOKIE_HOSTS.some(host => domainMatches(host, cookie.domain))) return null
  if (!validHost(COOKIE_HOSTS.find(host => domainMatches(host, cookie.domain)))) return null
  // Only the account cookie is accepted from the parent domain, not arbitrary sibling hosts.
  if (cookie.name === 'account' && cookie.domain.toLowerCase() !== '.dingtalk.com') return null
  if (cookie.secure !== true) return null
  const normalized = {
    name: cookie.name,
    value: cookie.value,
    domain: cookie.domain,
    path: typeof cookie.path === 'string' && cookie.path.startsWith('/') ? cookie.path : '/',
    secure: cookie.secure === true,
    expires: Number.isFinite(Number(cookie.expires)) && Number(cookie.expires) > 0 ? Number(cookie.expires) : null,
  }
  if (normalized.expires !== null && expiresMilliseconds(normalized.expires) <= now) return null
  return normalized
}

function decodedAccountToken(cookie) {
  let token
  try { token = decodeURIComponent(cookie.value) } catch {
    throw new PersonalAuthError('The DingTalk account token is not valid URI-encoded data', { code: 'TOKEN_INVALID' })
  }
  if (!token.startsWith('oauth_k1:')) {
    throw new PersonalAuthError('The DingTalk account cookie has no oauth_k1 token', { code: 'TOKEN_INVALID' })
  }
  return token
}

function normalizeSession(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new PersonalAuthError('Invalid personal session', { code: 'SESSION_INVALID' })
  if (value.version !== PERSONAL_SESSION_VERSION || typeof value.oauthToken !== 'string' || !value.oauthToken) {
    throw new PersonalAuthError('Invalid personal session', { code: 'SESSION_INVALID' })
  }
  const expiresAt = value.oauthTokenExpiresAt === null ? null : Number(value.oauthTokenExpiresAt)
  if ((expiresAt !== null && (!Number.isSafeInteger(expiresAt) || expiresAt <= 0)) || !Array.isArray(value.cookies)) {
    throw new PersonalAuthError('Invalid personal session', { code: 'SESSION_INVALID' })
  }
  const cookies = value.cookies.map(cookie => {
    if (!cookie || typeof cookie.name !== 'string' || !cookie.name || typeof cookie.value !== 'string'
      || typeof cookie.domain !== 'string' || typeof cookie.path !== 'string' || typeof cookie.secure !== 'boolean') {
      throw new PersonalAuthError('Invalid personal session cookie', { code: 'SESSION_INVALID' })
    }
    const expires = cookie.expires === null ? null : Number(cookie.expires)
    if (expires !== null && (!Number.isFinite(expires) || expires <= 0)) throw new PersonalAuthError('Invalid personal session cookie', { code: 'SESSION_INVALID' })
    return { name: cookie.name, value: cookie.value, domain: cookie.domain, path: cookie.path, secure: cookie.secure, expires }
  })
  return { version: PERSONAL_SESSION_VERSION, oauthToken: value.oauthToken, oauthTokenExpiresAt: expiresAt, cookies }
}

/** Parse the single opaque JSON credential without exposing its secrets in status. */
export function parseSession(serialized) {
  if (serialized === null || serialized === undefined || serialized === '') return null
  let value = serialized
  if (typeof serialized === 'string') {
    try { value = JSON.parse(serialized) } catch (error) {
      throw new PersonalAuthError('Personal session credential is not valid JSON', { code: 'SESSION_INVALID', cause: error })
    }
  }
  return normalizeSession(value)
}

export function createSession(cookies, now = Date.now()) {
  const timestamp = clockMilliseconds(now)
  if (!Array.isArray(cookies)) throw new PersonalAuthError('Chrome did not return DingTalk cookies', { code: 'COOKIES_MISSING' })
  const normalized = cookies.map(cookie => normalizeCookie(cookie, timestamp)).filter(Boolean)
  const account = normalized.find(cookie => cookie.name === 'account' && cookie.domain.toLowerCase() === '.dingtalk.com')
  if (!account) return null
  const oauthToken = decodedAccountToken(account)
  if (!oauthToken) throw new PersonalAuthError('The DingTalk account token is empty', { code: 'TOKEN_INVALID' })
  return {
    version: PERSONAL_SESSION_VERSION,
    oauthToken,
    // A session cookie has no expiry. Keep that unknown instead of inventing a lifetime;
    // read-only validation and later server authentication determine whether it still works.
    oauthTokenExpiresAt: account.expires === null ? null : expiresMilliseconds(account.expires),
    cookies: normalized,
  }
}

function pathMatches(requestPath, cookiePath) {
  if (requestPath === cookiePath) return true
  if (!requestPath.startsWith(cookiePath)) return false
  return cookiePath.endsWith('/') || requestPath[cookiePath.length] === '/'
}

/** Build a Cookie request header only for a supported HTTPS/HTTP DingTalk endpoint. */
export function cookieHeader(session, url = 'https://shanji.dingtalk.com/') {
  if (!session || !Array.isArray(session.cookies)) return ''
  let target
  try { target = url instanceof URL ? url : new URL(url) } catch (error) {
    throw new PersonalAuthError('Invalid cookie request URL', { code: 'COOKIE_URL_INVALID', cause: error })
  }
  if (!validHost(target.hostname) || !['https:', 'http:'].includes(target.protocol)) return ''
  const targetPath = target.pathname || '/'
  const secureRequest = target.protocol === 'https:'
  return session.cookies.filter(cookie => domainMatches(target.hostname, cookie.domain)
    && pathMatches(targetPath, cookie.path || '/')
    && (!cookie.secure || secureRequest))
    .map(cookie => `${cookie.name}=${cookie.value}`).join('; ')
}

export function sessionStatus(serialized, now = Date.now()) {
  const configured = serialized !== null && serialized !== undefined && serialized !== ''
  const timestamp = clockMilliseconds(now)
  if (!configured) return { configured: false, authenticated: false, authState: 'unauthenticated', state: 'unauthenticated', expiresAt: null }
  try {
    const session = parseSession(serialized)
    const authenticated = session.oauthTokenExpiresAt === null || session.oauthTokenExpiresAt > timestamp
    return {
      configured: true, authenticated,
      authState: authenticated ? 'authenticated' : 'expired',
      state: authenticated ? 'authenticated' : 'expired',
      expiresAt: session.oauthTokenExpiresAt,
    }
  } catch {
    return { configured: true, authenticated: false, authState: 'invalid', state: 'invalid', expiresAt: null }
  }
}

function sanitizedError(error) {
  if (error === null || error === undefined) return null
  const message = typeof error?.message === 'string' ? error.message : 'Personal authentication failed'
  return message
    .replace(/(account|oauth_k1)\s*[:=]\s*[^\s;,]+/gi, (_match, name) => `${name}=[redacted]`)
    .replace(/((?:oauth[_-]?)?token\s*[=:]\s*)[^\s;,]+/gi, '$1[redacted]')
    .replace(/(cookie\s*[=:]\s*)[^\n]+/gi, '$1[redacted]')
    .slice(0, 240)
}

function jobSnapshot(job) {
  return {
    state: job.loginState,
    loginState: job.loginState,
    startedAt: job.startedAt,
    updatedAt: job.updatedAt,
    finishedAt: job.finishedAt,
    error: job.error ? { code: job.error.code, message: sanitizedError(job.error) } : null,
  }
}

export class PersonalLoginManager {
  constructor({ dataDir, credentials, validateSession, chromeFactory, now, loginTimeoutMs, pollIntervalMs } = {}) {
    if (typeof dataDir !== 'string' || !dataDir) throw new PersonalAuthError('dataDir is required', { code: 'DATA_DIR_REQUIRED' })
    if (typeof credentials?.resolve !== 'function' || typeof credentials?.set !== 'function') {
      throw new PersonalAuthError('credentials.resolve and credentials.set are required', { code: 'CREDENTIALS_REQUIRED' })
    }
    this.dataDir = dataDir
    this.credentials = credentials
    this.validateSession = typeof validateSession === 'function' ? validateSession : async () => {}
    this.chromeFactory = typeof chromeFactory === 'function' ? chromeFactory : launchChrome
    this.now = typeof now === 'function' ? now : Date.now
    this.loginTimeoutMs = Number.isFinite(loginTimeoutMs) && loginTimeoutMs > 0 ? loginTimeoutMs : 120000
    this.pollIntervalMs = Number.isFinite(pollIntervalMs) && pollIntervalMs > 0 ? pollIntervalMs : 1000
    this.job = null
    this.browser = null
    this.abortController = null
    this.disposed = false
    this.serializedSession = undefined
    this.sessionLoaded = false
    this.authNotice = null
    this.audioControllers = new Set()
    this.audioBrowsers = new Set()
  }

  timestamp() { return clockMilliseconds(this.now) }

  currentAuth() {
    const auth = sessionStatus(this.sessionLoaded ? this.serializedSession : '', this.now)
    if (!this.authNotice) return { ...auth, error: null }
    return {
      ...auth,
      authenticated: false,
      authState: this.authNotice.state,
      state: this.authNotice.state,
      error: this.authNotice.message,
      message: this.authNotice.message,
    }
  }

  noteError(error) {
    const state = error?.code === 'AUTH_REQUIRED' ? 'unauthenticated'
      : ['AUTH_EXPIRED', 'AUTH_INVALID', 'LWP_AUTH_FAILED'].includes(error?.code) ? 'expired' : 'error'
    this.authNotice = { state, message: sanitizedError(error) || 'Personal authentication failed' }
  }

  noteSuccess() {
    this.authNotice = null
  }

  async readCredential() {
    if (!this.sessionLoaded) {
      this.serializedSession = await this.credentials.resolve(PERSONAL_SESSION_REF)
      this.sessionLoaded = true
    }
    return this.serializedSession
  }

  async loadSession() {
    return parseSession(await this.readCredential())
  }

  async getSession() { return this.loadSession() }

  async session() {
    try { return await this.loadSession() } catch (error) {
      if (error instanceof PersonalAuthError && error.code === 'SESSION_INVALID') return null
      throw error
    }
  }

  async refreshSession() {
    this.serializedSession = await this.credentials.resolve(PERSONAL_SESSION_REF)
    this.sessionLoaded = true
    return parseSession(this.serializedSession)
  }

  async cookieHeader(url = 'https://shanji.dingtalk.com/', session) {
    const resolved = session === undefined ? await this.loadSession() : session
    return cookieHeader(resolved, url)
  }

  async sessionStatus() {
    await this.readCredential()
    return sessionStatus(this.serializedSession, this.now)
  }

  loginStatus() {
    const auth = this.currentAuth()
    const login = this.job ? jobSnapshot(this.job) : {
      state: 'idle', loginState: 'idle', startedAt: null, updatedAt: null, finishedAt: null, error: null,
    }
    // Deliberately no token, cookie, credential, browser, stack, or cause properties.
    const { state: loginStateAlias, ...flatLogin } = login
    return { ...auth, ...flatLogin, error: login.error || auth.error }
  }

  async status() {
    await this.readCredential()
    const auth = this.currentAuth()
    const login = this.job ? jobSnapshot(this.job) : {
      state: 'idle', loginState: 'idle', startedAt: null, updatedAt: null, finishedAt: null, error: null,
    }
    return { configured: auth.configured, auth, login }
  }

  startLogin() {
    if (this.disposed) throw new PersonalAuthError('Personal login manager is disposed', { code: 'DISPOSED' })
    if (this.job && ['waiting', 'validating'].includes(this.job.loginState)) return this.publicJob(this.job)
    const timestamp = this.timestamp()
    const abortController = new AbortController()
    const job = {
      loginState: 'waiting', startedAt: timestamp, updatedAt: timestamp, finishedAt: null,
      error: null, abortController, done: null, resolve: null,
    }
    this.job = job
    this.abortController = abortController
    const result = this.publicJob(job)
    job.done = this.runLogin(job, abortController.signal)
    result.done = job.done
    return result
  }

  publicJob(job) {
    const auth = this.currentAuth()
    if (!job.public) {
      job.public = { configured: auth.configured, auth, login: jobSnapshot(job) }
      Object.defineProperty(job.public, 'done', { value: job.done || Promise.resolve(), writable: true, enumerable: false })
      for (const key of ['loginState', 'startedAt', 'updatedAt', 'finishedAt', 'error']) {
        Object.defineProperty(job.public, key, { enumerable: false, get: () => job.public.login[key] })
      }
    } else {
      job.public.configured = auth.configured
      job.public.auth = auth
      Object.assign(job.public.login, jobSnapshot(job))
    }
    return job.public
  }

  updateJob(job, loginState, error = null) {
    if (!LOGIN_STATES.has(loginState)) throw new Error('Invalid personal login state')
    job.loginState = loginState
    job.updatedAt = this.timestamp()
    job.error = error
    if (['ready', 'cancelled', 'error'].includes(loginState)) job.finishedAt = job.updatedAt
    if (job.public) this.publicJob(job)
  }

  cancellationError() {
    return new PersonalAuthError('Personal login was cancelled', { code: 'LOGIN_CANCELLED' })
  }

  throwIfCancelled(signal) {
    if (signal.aborted) throw this.cancellationError()
  }

  async runLogin(job, signal) {
    try {
      this.throwIfCancelled(signal)
      const browser = await this.chromeFactory({ dataDir: this.dataDir, url: DINGTALK_TRANSCRIBES_URL })
      if (signal.aborted) {
        await browser.close().catch(() => {})
        throw this.cancellationError()
      }
      this.browser = browser
      const deadline = this.timestamp() + this.loginTimeoutMs
      let session = null
      while (this.timestamp() < deadline) {
        this.throwIfCancelled(signal)
        const cookies = await browser.getCookies()
        this.throwIfCancelled(signal)
        session = createSession(cookies, this.now)
        if (session) break
        const remaining = deadline - this.timestamp()
        if (remaining <= 0) break
        await delay(Math.min(this.pollIntervalMs, remaining), undefined, { signal })
      }
      if (!session) throw new PersonalAuthError('Timed out waiting for DingTalk personal login', { code: 'LOGIN_TIMEOUT' })
      this.updateJob(job, 'validating')
      // Validate the read-only connection before persisting the opaque credential.
      const serialized = JSON.stringify(session)
      await this.validateSession(session)
      this.throwIfCancelled(signal)
      await this.credentials.set(PERSONAL_SESSION_REF, serialized)
      this.serializedSession = serialized
      this.sessionLoaded = true
      this.authNotice = null
      this.updateJob(job, 'ready')
    } catch (error) {
      if (signal.aborted || error?.code === 'LOGIN_CANCELLED' || error?.name === 'AbortError') this.updateJob(job, 'cancelled')
      else {
        const wrapped = error instanceof PersonalAuthError ? error : new PersonalAuthError(sanitizedError(error) || 'Personal login failed', {
          code: error?.code || 'LOGIN_FAILED', cause: error,
        })
        this.updateJob(job, 'error', wrapped)
      }
    } finally {
      const browser = this.browser
      this.browser = null
      if (browser) await browser.close().catch(() => {})
      if (this.job === job) this.abortController = null
    }
  }

  async cancelLogin() {
    const job = this.job
    if (!job || !['waiting', 'validating'].includes(job.loginState)) return this.job ? this.publicJob(job) : null
    job.abortController.abort(this.cancellationError())
    this.updateJob(job, 'cancelled')
    const browser = this.browser
    this.browser = null
    if (browser) await browser.close().catch(() => {})
    await job.done
    return this.publicJob(job)
  }

  async disconnect() {
    await this.cancelLogin()
    // An empty string is the credential store's deletion convention.
    await this.credentials.set(PERSONAL_SESSION_REF, '')
    this.serializedSession = ''
    this.sessionLoaded = true
    this.authNotice = null
  }

  async getAudioUrl(record, { signal } = {}) {
    if (this.disposed) throw new PersonalAuthError('Personal login manager is disposed', { code: 'DISPOSED' })
    if (signal?.aborted) throw new PersonalAuthError('Audio URL retrieval was cancelled', { code: 'AUDIO_CANCELLED', cause: signal.reason })
    if (this.job && ['waiting', 'validating'].includes(this.job.loginState)) {
      throw new PersonalAuthError('Cannot retrieve audio while personal login is active', { code: 'LOGIN_ACTIVE' })
    }
    if (typeof record?.uuid !== 'string' || !record.uuid) throw new PersonalAuthError('record.uuid is required', { code: 'RECORD_UUID_REQUIRED' })
    const controller = new AbortController()
    this.audioControllers.add(controller)
    const abortAudio = () => controller.abort(new PersonalAuthError('Audio URL retrieval was cancelled', { code: 'AUDIO_CANCELLED', cause: signal?.reason }))
    signal?.addEventListener('abort', abortAudio, { once: true })
    const timer = setTimeout(() => controller.abort(new PersonalAuthError('Timed out waiting for audio URL', { code: 'AUDIO_TIMEOUT' })), this.loginTimeoutMs)
    timer.unref?.()
    let browser
    try {
      browser = await this.chromeFactory({ dataDir: this.dataDir, url: DINGTALK_TRANSCRIBES_URL })
      this.audioBrowsers.add(browser)
      if (controller.signal.aborted) throw controller.signal.reason
      const target = `https://shanji.dingtalk.com/app/transcribes/${encodeURIComponent(record.uuid)}?from=minutes_portal`
      await browser.navigate(target)
      if (controller.signal.aborted) throw controller.signal.reason
      const deadline = this.timestamp() + this.loginTimeoutMs
      while (this.timestamp() < deadline) {
        if (controller.signal.aborted) throw controller.signal.reason
        // Fixed expression only: record identifiers and remote page data never enter JavaScript source.
        const value = await browser.evaluate(AUDIO_URL_EXPRESSION)
        if (controller.signal.aborted) throw controller.signal.reason
        if (typeof value === 'string' && value) return value
        const remaining = deadline - this.timestamp()
        if (remaining <= 0) break
        await delay(Math.min(this.pollIntervalMs, remaining), undefined, { signal: controller.signal })
      }
      throw new PersonalAuthError('Timed out waiting for audio URL', { code: 'AUDIO_TIMEOUT' })
    } catch (error) {
      if (signal?.aborted && error?.code !== 'AUDIO_CANCELLED') {
        throw new PersonalAuthError('Audio URL retrieval was cancelled', { code: 'AUDIO_CANCELLED', cause: error })
      }
      if (error instanceof PersonalAuthError) throw error
      throw new PersonalAuthError(sanitizedError(error) || 'Could not retrieve audio URL', {
        code: error?.name === 'AbortError' ? 'AUDIO_TIMEOUT' : error?.code || 'AUDIO_URL_FAILED', cause: error,
      })
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort', abortAudio)
      this.audioControllers.delete(controller)
      this.audioBrowsers.delete(browser)
      if (browser) await browser.close().catch(() => {})
    }
  }

  async dispose() {
    if (this.disposed) return
    await this.cancelLogin()
    for (const controller of this.audioControllers) {
      controller.abort(new PersonalAuthError('Personal login manager is disposed', { code: 'DISPOSED' }))
    }
    const audioBrowsers = [...this.audioBrowsers]
    this.audioBrowsers.clear()
    await Promise.all(audioBrowsers.map(browser => browser.close().catch(() => {})))
    this.disposed = true
    const browser = this.browser
    this.browser = null
    if (browser) await browser.close().catch(() => {})
  }
}
