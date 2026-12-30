import { spawn } from 'node:child_process'
import { mkdir, readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

export const DEFAULT_CHROME_EXECUTABLE = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
export const DINGTALK_TRANSCRIBES_URL = 'https://shanji.dingtalk.com/app/transcribes-list'
export const DINGTALK_COOKIE_URLS = Object.freeze([
  'https://shanji.dingtalk.com/',
  'https://webalfa-cm3.dingtalk.com/',
])
export const AUDIO_URL_EXPRESSION = "document.querySelector('audio')?.currentSrc||''"

const STARTUP_TIMEOUT_MS = 20000
const COMMAND_TIMEOUT_MS = 10000

export class ChromeError extends Error {
  constructor(message, options = {}) {
    super(message, options.cause ? { cause: options.cause } : undefined)
    this.name = 'ChromeError'
    this.code = options.code || 'CHROME_ERROR'
  }
}

function timeoutError(message) {
  return new ChromeError(message, { code: 'CHROME_TIMEOUT' })
}

/** A minimal, cleanup-safe CDP client using Node 22's global WebSocket. */
export class CDPClient {
  constructor(url, options = {}) {
    this.url = url
    this.WebSocket = options.WebSocket || options.WebSocketImpl || globalThis.WebSocket
    this.timeoutMs = options.timeoutMs || COMMAND_TIMEOUT_MS
    this.socket = null
    this.nextId = 1
    this.pending = new Map()
    this.closed = false
    this.lastError = null
  }

  static async connect(url, options = {}) {
    const client = new CDPClient(url, options)
    await client.open()
    return client
  }

  async open() {
    if (this.socket) throw new ChromeError('CDP client is already open', { code: 'CDP_ALREADY_OPEN' })
    if (typeof this.WebSocket !== 'function') throw new ChromeError('Node 22 global WebSocket is required', { code: 'WEBSOCKET_UNAVAILABLE' })
    await new Promise((resolve, reject) => {
      let settled = false
      const finish = (error) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        if (error) {
          this.close()
          reject(error)
        } else resolve()
      }
      const timer = setTimeout(() => finish(timeoutError('Timed out connecting to Chrome DevTools')), this.timeoutMs)
      timer.unref?.()
      let socket
      try { socket = new this.WebSocket(this.url) } catch (error) {
        finish(new ChromeError('Could not connect to Chrome DevTools', { code: 'CDP_CONNECT_FAILED', cause: error }))
        return
      }
      this.socket = socket
      this.onOpen = () => finish()
      this.onMessage = event => this.receive(event.data)
      this.onError = event => {
        this.lastError = event?.error || new Error('Chrome DevTools WebSocket error')
        if (!settled) finish(new ChromeError('Could not connect to Chrome DevTools', { code: 'CDP_CONNECT_FAILED', cause: this.lastError }))
        else this.failPending(this.lastError)
      }
      this.onClose = () => {
        this.closed = true
        this.failPending(new ChromeError('Chrome DevTools connection closed', { code: 'CDP_CLOSED' }))
        finish(new ChromeError('Chrome DevTools connection closed', { code: 'CDP_CLOSED' }))
      }
      socket.addEventListener('open', this.onOpen)
      socket.addEventListener('message', this.onMessage)
      socket.addEventListener('error', this.onError)
      socket.addEventListener('close', this.onClose)
    })
    return this
  }

  send(method, params = {}, sessionId) {
    if (this.closed || !this.socket) return Promise.reject(new ChromeError('CDP client is closed', { code: 'CDP_CLOSED' }))
    const id = this.nextId++
    const message = { id, method, params }
    if (sessionId) message.sessionId = sessionId
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id)
        reject(timeoutError(`Chrome DevTools command timed out: ${method}`))
      }, this.timeoutMs)
      timer.unref?.()
      this.pending.set(id, { resolve, reject, timer, method })
      try { this.socket.send(JSON.stringify(message)) } catch (error) {
        clearTimeout(timer)
        this.pending.delete(id)
        reject(new ChromeError(`Could not send Chrome DevTools command: ${method}`, { code: 'CDP_SEND_FAILED', cause: error }))
      }
    })
  }

  receive(data) {
    let message
    try { message = JSON.parse(typeof data === 'string' ? data : String(data)) } catch { return }
    if (!Number.isSafeInteger(message.id)) return
    const pending = this.pending.get(message.id)
    if (!pending) return
    this.pending.delete(message.id)
    clearTimeout(pending.timer)
    if (message.error) {
      pending.reject(new ChromeError(`Chrome DevTools ${pending.method} failed: ${message.error.message || 'unknown error'}`, { code: 'CDP_COMMAND_FAILED' }))
    } else pending.resolve(message.result || {})
  }

  failPending(error) {
    for (const { reject, timer } of this.pending.values()) {
      clearTimeout(timer)
      reject(error instanceof Error ? error : new ChromeError('Chrome DevTools connection failed', { code: 'CDP_CLOSED' }))
    }
    this.pending.clear()
  }

  close() {
    if (this.closed && !this.socket) return
    this.closed = true
    this.failPending(new ChromeError('CDP client closed', { code: 'CDP_CLOSED' }))
    const socket = this.socket
    this.socket = null
    if (!socket) return
    for (const [type, listener] of [['open', this.onOpen], ['message', this.onMessage], ['error', this.onError], ['close', this.onClose]]) {
      if (listener) socket.removeEventListener(type, listener)
    }
    try { socket.close() } catch {}
  }
}

export function connectCDP(url, options = {}) {
  return CDPClient.connect(url, options)
}

async function connectWithRetry(url, options, { child, deadline, now, pollIntervalMs }) {
  let lastError
  while (now() < deadline) {
    if (child.exitCode !== null || child.signalCode !== null) {
      throw new ChromeError('Dedicated Chrome exited before DevTools became ready', { code: 'CHROME_EXITED', cause: lastError })
    }
    try {
      return await connectCDP(url, {
        ...options,
        timeoutMs: Math.max(1, Math.min(options.timeoutMs, deadline - now())),
      })
    } catch (error) { lastError = error }
    await delay(Math.min(pollIntervalMs, Math.max(1, deadline - now())))
  }
  throw new ChromeError('Timed out connecting to Chrome DevTools', { code: 'CHROME_TIMEOUT', cause: lastError })
}

function usableTarget(target, hostname) {
  if (target?.type !== 'page' || typeof target.url !== 'string' || typeof target.webSocketDebuggerUrl !== 'string') return false
  try { return new URL(target.url).hostname === hostname } catch { return false }
}

async function responseJson(response, description) {
  if (!response?.ok) throw new ChromeError(`${description} returned HTTP ${response?.status || 0}`, { code: 'CHROME_DEBUG_HTTP_ERROR' })
  try { return await response.json() } catch (error) {
    throw new ChromeError(`${description} returned invalid JSON`, { code: 'CHROME_DEBUG_HTTP_ERROR', cause: error })
  }
}

async function readDebuggingPort(profileDir) {
  const contents = await readFile(path.join(profileDir, 'DevToolsActivePort'), 'utf8')
  const [first, second] = contents.split(/\r?\n/)
  const port = Number(first)
  const browserPath = second?.trim()
  if (!Number.isSafeInteger(port) || port <= 0 || port > 65535 || !browserPath?.startsWith('/devtools/browser/')) throw new Error('Invalid DevToolsActivePort')
  return { port, browserPath }
}

/** A visible Chrome process and CDP connections created and owned by this instance. */
export class ChromeBrowser {
  constructor({ child, profileDir, debugging, pageClient, browserClient, page, closeTimeoutMs }) {
    this.child = child
    this.profileDir = profileDir
    this.debugging = debugging
    this.pageClient = pageClient
    this.browserClient = browserClient
    this.page = page
    this.closeTimeoutMs = closeTimeoutMs
    this.closed = false
    this.closePromise = null
  }

  get owned() { return Boolean(this.child) }
  get wsUrl() { return this.pageClient?.url || this.page?.webSocketDebuggerUrl || null }

  async getCookies() {
    const result = await this.pageClient.send('Network.getCookies', { urls: [...DINGTALK_COOKIE_URLS] })
    return Array.isArray(result.cookies) ? result.cookies : []
  }

  async navigate(url) {
    await this.pageClient.send('Page.navigate', { url })
  }

  async evaluate(expression) {
    const result = await this.pageClient.send('Runtime.evaluate', {
      expression, returnByValue: true, awaitPromise: false,
    })
    if (result.exceptionDetails) throw new ChromeError('Fixed Chrome expression failed', { code: 'CHROME_EVALUATION_FAILED' })
    return result.result?.value
  }

  async close() {
    if (this.closePromise) return this.closePromise
    this.closed = true
    this.closePromise = (async () => {
      // Only this launched process is closed; no pre-existing Chrome is ever signalled.
      if (this.browserClient && this.owned) {
        try { await this.browserClient.send('Browser.close') } catch {}
      }
      this.pageClient?.close()
      this.browserClient?.close()
      if (this.owned && this.child?.exitCode === null && this.child?.signalCode === null) {
        const exited = new Promise(resolve => {
          this.child.once('exit', resolve)
          this.child.once('error', resolve)
        })
        const timeout = delay(this.closeTimeoutMs).then(() => 'timeout').catch(() => 'timeout')
        const result = await Promise.race([exited.then(() => 'exit'), timeout])
        if (result === 'timeout') {
          try { this.child.kill('SIGTERM') } catch {}
        }
      }
    })()
    return this.closePromise
  }
}

export async function launchChrome(options = {}) {
  const dataDir = options.dataDir
  if (typeof dataDir !== 'string' || !dataDir) throw new ChromeError('dataDir is required', { code: 'DATA_DIR_REQUIRED' })
  const executable = options.executable || DEFAULT_CHROME_EXECUTABLE
  const spawnImpl = options.spawn || options.spawnImpl || spawn
  const fetchImpl = options.fetch || globalThis.fetch
  const profileDir = path.join(path.resolve(dataDir), 'browser-profile')
  const url = options.url || DINGTALK_TRANSCRIBES_URL
  const startupTimeoutMs = options.startupTimeoutMs || STARTUP_TIMEOUT_MS
  const commandTimeoutMs = options.commandTimeoutMs || COMMAND_TIMEOUT_MS
  const pollIntervalMs = options.pollIntervalMs ?? 50
  const closeTimeoutMs = options.closeTimeoutMs || 2000
  const now = options.now || Date.now
  await mkdir(profileDir, { recursive: true, mode: 0o700 })
  // Chrome leaves this file behind on exit. Never race a new process against last run's port.
  const debuggingMarker = path.join(profileDir, 'DevToolsActivePort')
  await rm(debuggingMarker, { force: true })
  const args = [
    `--user-data-dir=${profileDir}`,
    '--remote-debugging-address=127.0.0.1',
    '--remote-debugging-port=0',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-session-crashed-bubble',
    '--new-window',
    url,
  ]
  let child
  try { child = spawnImpl(executable, args, { shell: false }) } catch (error) {
    throw new ChromeError('Could not start dedicated Chrome', { code: 'CHROME_SPAWN_FAILED', cause: error })
  }
  let browserClient
  let pageClient
  const cleanup = async () => {
    pageClient?.close()
    browserClient?.close()
    if (child && child.exitCode === null && child.signalCode === null) {
      try { child.kill('SIGTERM') } catch {}
    }
  }
  try {
    if (child?.once) {
      child.once('error', () => {})
      child.once('exit', () => {})
    }
    if (!child || typeof child.kill !== 'function') throw new ChromeError('Chrome launcher did not return a child process', { code: 'CHROME_SPAWN_FAILED' })
    const deadline = now() + startupTimeoutMs
    let debugging
    let lastError
    while (now() < deadline) {
      if (child.exitCode !== null || child.signalCode !== null) throw new ChromeError('Dedicated Chrome exited before DevTools became ready', { code: 'CHROME_EXITED' })
      try {
        debugging = await readDebuggingPort(profileDir)
        break
      } catch (error) { lastError = error }
      await delay(Math.min(pollIntervalMs, Math.max(1, deadline - now())))
    }
    if (!debugging) throw new ChromeError('Timed out waiting for Chrome DevToolsActivePort', { code: 'CHROME_TIMEOUT', cause: lastError })
    const endpoint = `http://127.0.0.1:${debugging.port}`
    const browserUrl = new URL(debugging.browserPath, endpoint).toString().replace(/^http:/, 'ws:')
    const retryOptions = { child, deadline, now, pollIntervalMs }
    const connectionOptions = { WebSocket: options.WebSocket || options.WebSocketImpl, timeoutMs: commandTimeoutMs }
    browserClient = await connectWithRetry(browserUrl, connectionOptions, retryOptions)
    let page
    let targetError
    while (now() < deadline) {
      try {
        const targets = await responseJson(await fetchImpl(`${endpoint}/json/list`), 'Chrome target list')
        page = Array.isArray(targets) ? targets.find(target => usableTarget(target, 'shanji.dingtalk.com')) : null
        if (page) break
      } catch (error) { targetError = error }
      await delay(Math.min(pollIntervalMs, Math.max(1, deadline - now())))
    }
    if (!page) throw new ChromeError('Dedicated Chrome did not open the DingTalk page', { code: 'CHROME_PAGE_NOT_FOUND', cause: targetError })
    pageClient = await connectWithRetry(page.webSocketDebuggerUrl, connectionOptions, retryOptions)
    return new ChromeBrowser({ child, profileDir, debugging, pageClient, browserClient, page, closeTimeoutMs })
  } catch (error) {
    await cleanup()
    throw error
  }
}
