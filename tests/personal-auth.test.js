import {
  CDPClient,
  ChromeBrowser,
  DINGTALK_COOKIE_URLS,
  AUDIO_URL_EXPRESSION,
  launchChrome,
} from '../lib/chrome.js'
import {
  PERSONAL_SESSION_REF,
  PersonalAuthError,
  PersonalLoginManager,
  cookieHeader,
  createSession,
  parseSession,
  sessionStatus,
} from '../lib/personal-auth.js'

import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { EventEmitter } from 'node:events'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'

const LOGIN_URL = 'https://shanji.dingtalk.com/app/transcribes-list'

class MockSocket extends EventEmitter {
  static instances = []
  constructor(url) {
    super()
    this.url = url
    this.sent = []
    this.closed = false
    MockSocket.instances.push(this)
  }
  addEventListener(type, listener) { this.on(type, listener) }
  removeEventListener(type, listener) { this.off(type, listener) }
  send(value) {
    const message = JSON.parse(value)
    this.sent.push(message)
    if (message.method === 'Browser.close') {
      queueMicrotask(() => this.emit('message', { data: JSON.stringify({ id: message.id, result: {} }) }))
    }
  }
  close() { this.closed = true }
  open() { queueMicrotask(() => this.emit('open')) }
}

class AutoOpenSocket extends MockSocket {
  constructor(url) {
    super(url)
    this.open()
  }
  send(value) {
    super.send(value)
    const message = JSON.parse(value)
    const result = message.method === 'Network.getCookies' ? { cookies: [] } : {}
    queueMicrotask(() => this.emit('message', { data: JSON.stringify({ id: message.id, result }) }))
  }
}

class MockChild extends EventEmitter {
  constructor() {
    super()
    this.exitCode = null
    this.signalCode = null
    this.kills = []
  }
  kill(signal) {
    this.kills.push(signal)
    this.signalCode = signal
    this.exitCode = 0
    this.emit('exit', 0, signal)
    return true
  }
}

async function temporaryDirectory(t) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'dingtalk-personal-auth-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  return directory
}

async function eventually(check, message = 'condition was not met') {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (check()) return
    await new Promise(resolve => setTimeout(resolve, 2))
  }
  assert.fail(message)
}

function credentialStore(initial = '') {
  const values = new Map(initial ? [[PERSONAL_SESSION_REF, initial]] : [])
  return {
    values,
    async resolve(ref) { return values.get(ref) || '' },
    async set(ref, value) { values.set(ref, value) },
  }
}

function mockBrowser(cookies, evaluateValues = []) {
  const calls = { cookies: 0, navigations: [], evaluations: [], closes: 0 }
  return {
    calls,
    owned: true,
    async getCookies() { calls.cookies++; return cookies },
    async navigate(url) { calls.navigations.push(url) },
    async evaluate(expression) {
      calls.evaluations.push(expression)
      return evaluateValues.length > 1 ? evaluateValues.shift() : evaluateValues[0]
    },
    async close() { calls.closes++ },
  }
}

const accountCookie = {
  name: 'account', value: 'oauth_k1%3Atoken%2Bwith%20escaping', domain: '.dingtalk.com', path: '/',
  secure: true, expires: 4102444800,
}

function validSession(overrides = {}) {
  return {
    version: 1,
    oauthToken: 'oauth_k1:token+with escaping',
    oauthTokenExpiresAt: 4102444800000,
    cookies: [accountCookie, { ...accountCookie, name: 'session', value: 'secret-cookie', domain: 'shanji.dingtalk.com' }],
    ...overrides,
  }
}

test('launches visible dedicated Chrome, discovers DevTools, and scopes cookie requests', async t => {
  const directory = await temporaryDirectory(t)
  await mkdir(path.join(directory, 'browser-profile'), { recursive: true })
  await writeFile(path.join(directory, 'browser-profile', 'DevToolsActivePort'), '54321\n/devtools/browser/test-browser\n')
  MockSocket.instances = []
  const child = new MockChild()
  let invocation
  const fetched = []
  const browser = await launchChrome({
    dataDir: directory,
    executable: '/mock/Google Chrome',
    spawn(executable, args, options) {
      invocation = { executable, args, options }
      queueMicrotask(() => writeFile(path.join(directory, 'browser-profile', 'DevToolsActivePort'), '54321\n/devtools/browser/test-browser\n'))
      return child
    },
    async fetch(url) {
      fetched.push(url)
      return new Response(JSON.stringify([
        { type: 'page', url: 'https://shanji.dingtalk.com.evil.example/app', webSocketDebuggerUrl: 'ws://evil' },
        { type: 'page', url: 'https://SHANJI.dingtalk.com/app/transcribes-list', webSocketDebuggerUrl: 'ws://page' },
      ]), { status: 200, headers: { 'content-type': 'application/json' } })
    },
    WebSocket: AutoOpenSocket,
    startupTimeoutMs: 100,
    pollIntervalMs: 1,
    closeTimeoutMs: 5,
  })
  t.after(() => browser.close())
  assert.equal(MockSocket.instances.length, 2)
  assert.equal(MockSocket.instances[0].url, 'ws://127.0.0.1:54321/devtools/browser/test-browser')
  assert.equal(invocation.executable, '/mock/Google Chrome')
  assert.deepEqual(invocation.options, { shell: false })
  assert.ok(invocation.args.includes('--remote-debugging-address=127.0.0.1'))
  assert.ok(invocation.args.includes('--remote-debugging-port=0'))
  assert.ok(invocation.args.includes(`--user-data-dir=${path.join(directory, 'browser-profile')}`))
  assert.equal(invocation.args.at(-1), LOGIN_URL)
  assert.equal(invocation.args.includes('--headless'), false)
  assert.equal(invocation.args.some(argument => argument.startsWith('--remote-allow-origins')), false)
  assert.deepEqual(fetched, ['http://127.0.0.1:54321/json/list'])
  assert.equal(browser.page.url, 'https://SHANJI.dingtalk.com/app/transcribes-list')

  await browser.getCookies()
  const cookieCommand = MockSocket.instances[1].sent.find(command => command.method === 'Network.getCookies')
  assert.deepEqual(cookieCommand.params, { urls: [...DINGTALK_COOKIE_URLS] })
  assert.equal(JSON.stringify(MockSocket.instances.flatMap(socket => socket.sent)).includes('getAllCookies'), false)
  await browser.close()
})

test('launchChrome ignores stale DevTools markers and retries a transient CDP connection failure', async t => {
  const directory = await temporaryDirectory(t)
  const profile = path.join(directory, 'browser-profile')
  const marker = path.join(profile, 'DevToolsActivePort')
  await mkdir(profile, { recursive: true })
  await writeFile(marker, '50001\n/devtools/browser/stale-browser\n')
  MockSocket.instances = []
  let failed = false
  class FlakySocket extends MockSocket {
    constructor(url) {
      super(url)
      if (!failed && url.includes('/devtools/browser/')) {
        failed = true
        queueMicrotask(() => this.emit('error', { error: new Error('transient connection failure') }))
      } else this.open()
    }
    send(value) {
      const message = JSON.parse(value)
      this.sent.push(message)
      queueMicrotask(() => this.emit('message', { data: JSON.stringify({ id: message.id, result: {} }) }))
    }
  }
  const child = new MockChild()
  const browser = await launchChrome({
    dataDir: directory,
    executable: '/mock/Google Chrome',
    spawn() {
      queueMicrotask(() => writeFile(marker, '54322\n/devtools/browser/fresh-browser\n'))
      return child
    },
    async fetch() {
      return new Response(JSON.stringify([
        { type: 'page', url: LOGIN_URL, webSocketDebuggerUrl: 'ws://page' },
      ]), { status: 200, headers: { 'content-type': 'application/json' } })
    },
    WebSocket: FlakySocket,
    startupTimeoutMs: 500,
    commandTimeoutMs: 20,
    pollIntervalMs: 1,
    closeTimeoutMs: 5,
  })
  t.after(() => browser.close())
  assert.equal(failed, true)
  assert.equal(MockSocket.instances.length, 3)
  assert.equal(MockSocket.instances[0].url, 'ws://127.0.0.1:54322/devtools/browser/fresh-browser')
  assert.equal(MockSocket.instances[1].url, MockSocket.instances[0].url)
  assert.equal(MockSocket.instances[2].url, 'ws://page')
})

test('CDP client correlates IDs, applies timeouts, and cleans up pending requests', async t => {
  MockSocket.instances = []
  const clientPromise = CDPClient.connect('ws://mock', { WebSocket: MockSocket, timeoutMs: 20 })
  const socket = MockSocket.instances[0]
  socket.open()
  const client = await clientPromise
  t.after(() => client.close())
  const first = client.send('Page.navigate', { url: LOGIN_URL })
  const second = client.send('Runtime.evaluate', { expression: AUDIO_URL_EXPRESSION })
  assert.deepEqual(socket.sent.map(command => command.id), [1, 2])
  socket.emit('message', { data: JSON.stringify({ id: 2, result: { result: { value: 'ok' } } }) })
  assert.deepEqual(await second, { result: { value: 'ok' } })
  socket.emit('message', { data: JSON.stringify({ id: 1, error: { message: 'denied' } }) })
  await assert.rejects(first, /denied/)
  await assert.rejects(client.send('Network.getCookies'), /timed out/)
  assert.equal(client.pending.size, 0)
  const pending = client.send('Page.navigate')
  client.close()
  await assert.rejects(pending, /closed/)
  assert.equal(socket.closed, true)
  assert.equal(client.pending.size, 0)
})

test('ChromeBrowser uses fixed navigation/evaluation commands and closes only its owned child', async () => {
  const sent = []
  const pageClient = {
    async send(method, params) { sent.push({ method, params }); return { result: { value: 'audio-url' } } },
    close() {},
  }
  const browserClient = { async send(method) { sent.push({ method }) }, close() {} }
  const child = new MockChild()
  const owned = new ChromeBrowser({ child, profileDir: '/mock', pageClient, browserClient, page: {}, closeTimeoutMs: 5 })
  await owned.navigate(LOGIN_URL)
  assert.equal(await owned.evaluate(AUDIO_URL_EXPRESSION), 'audio-url')
  await owned.close()
  await owned.close()
  assert.deepEqual(sent, [
    { method: 'Page.navigate', params: { url: LOGIN_URL } },
    { method: 'Runtime.evaluate', params: { expression: AUDIO_URL_EXPRESSION, returnByValue: true, awaitPromise: false } },
    { method: 'Browser.close' },
  ])

  const foreign = new ChromeBrowser({ child: null, profileDir: '/mock', pageClient, browserClient, page: {}, closeTimeoutMs: 5 })
  await foreign.close()
  assert.equal(sent.filter(call => call.method === 'Browser.close').length, 1)
})

test('extracts and URI-decodes oauth_k1 only from the exact account cookie and filters secure cookies', async t => {
  const credentials = credentialStore()
  const browsers = []
  let validated
  const manager = new PersonalLoginManager({
    dataDir: '/mock', credentials,
    async validateSession(session) { validated = session },
    chromeFactory: async () => {
      const browser = mockBrowser([
        accountCookie,
        { name: 'account', value: 'oauth_k1%3Awrong-subdomain', domain: 'login.dingtalk.com', path: '/', secure: true },
        { name: 'account', value: 'oauth_k1%3Awrong-domain', domain: '.example.com', path: '/', secure: true },
        { name: 'insecure', value: 'not-secure', domain: '.dingtalk.com', path: '/', secure: false },
        { name: 'unexpired', value: 'yes', domain: '.DINGTALK.com', path: '/app', secure: true, expires: 4102444800 },
        { name: 'expired', value: 'no', domain: '.dingtalk.com', path: '/', secure: true, expires: 1 },
        { name: 'other', value: 'no', domain: '.example.com', path: '/', secure: true },
      ])
      browsers.push(browser)
      return browser
    },
    loginTimeoutMs: 100,
    pollIntervalMs: 1,
  })
  t.after(() => manager.dispose())
  const initial = manager.startLogin()
  assert.equal(initial.loginState, 'waiting')
  assert.equal(manager.startLogin(), initial)
  await initial.done
  assert.equal(initial.loginState, 'ready')
  assert.equal(browsers.length, 1)
  assert.equal(browsers[0].calls.closes, 1)
  const serialized = credentials.values.get(PERSONAL_SESSION_REF)
  const stored = JSON.parse(serialized)
  assert.equal(stored.oauthToken, 'oauth_k1:token+with escaping')
  assert.equal(stored.oauthTokenExpiresAt, 4102444800000)
  assert.deepEqual(stored.cookies, [accountCookie, { name: 'unexpired', value: 'yes', domain: '.DINGTALK.com', path: '/app', secure: true, expires: 4102444800 }])
  assert.equal(Object.hasOwn(stored, 'raw'), false)
  assert.equal(validated.oauthToken, stored.oauthToken)
  const status = manager.loginStatus()
  assert.equal(status.authenticated, true)
  assert.equal(status.expiresAt, 4102444800000)
  assert.equal(JSON.stringify(status).includes(stored.oauthToken), false)
})

test('accepts session account cookies with unknown expiry and relies on server validation', () => {
  for (const cookie of [
    { ...accountCookie, expires: -1 },
    { ...accountCookie, expires: 0 },
    { ...accountCookie, expires: undefined },
  ]) {
    const session = createSession([cookie], 1000)
    assert.equal(session.oauthToken, 'oauth_k1:token+with escaping')
    assert.equal(session.oauthTokenExpiresAt, null)
    assert.equal(session.cookies[0].expires, null)
    const serialized = JSON.stringify(session)
    assert.equal(parseSession(serialized).oauthTokenExpiresAt, null)
    assert.deepEqual(sessionStatus(serialized, Number.MAX_SAFE_INTEGER), {
      configured: true, authenticated: true, authState: 'authenticated', state: 'authenticated', expiresAt: null,
    })
  }
  assert.throws(() => parseSession(JSON.stringify(validSession({ oauthTokenExpiresAt: undefined }))), error => error.code === 'SESSION_INVALID')
})

test('rejects malformed or expired stored sessions and builds host/path/secure scoped cookie headers', () => {
  assert.throws(() => parseSession('{bad json'), error => error instanceof PersonalAuthError && error.code === 'SESSION_INVALID')
  assert.throws(() => createSession([{ ...accountCookie, value: 'not-an-oauth-token' }]), error => error.code === 'TOKEN_INVALID')
  assert.equal(createSession([accountCookie]).oauthToken, 'oauth_k1:token+with escaping')
  assert.equal(parseSession(''), null)
  assert.equal(sessionStatus('', 1000).configured, false)
  assert.equal(sessionStatus(JSON.stringify(validSession({ oauthTokenExpiresAt: 999 })), 1000).authenticated, false)
  assert.equal(sessionStatus(JSON.stringify(validSession()), 1000).authenticated, true)
  const session = parseSession(JSON.stringify(validSession({
    cookies: [
      { ...accountCookie, name: 'parent', value: 'parent' },
      { ...accountCookie, name: 'host', value: 'host', domain: 'shanji.dingtalk.com' },
      { ...accountCookie, name: 'other-path', value: 'path', domain: 'shanji.dingtalk.com', path: '/private' },
      { ...accountCookie, name: 'insecure', value: 'http', domain: 'webalfa-cm3.dingtalk.com', secure: false },
    ],
  })))
  assert.equal(cookieHeader(session, 'https://shanji.dingtalk.com/app'), 'parent=parent; host=host')
  assert.equal(cookieHeader(session, 'https://shanji.dingtalk.com/private/item'), 'parent=parent; host=host; other-path=path')
  assert.equal(cookieHeader(session, 'http://shanji.dingtalk.com/app'), '')
  assert.equal(cookieHeader(session, 'https://webalfa-cm3.dingtalk.com/app'), 'parent=parent; insecure=http')
  assert.equal(cookieHeader(session, 'https://not-dingtalk.example/'), '')
  assert.equal(cookieHeader(session, 'file:///tmp/test'), '')
})

test('login polls until ready, exposes redacted status, and preserves terminal state', async t => {
  let clock = 1000
  let resolveBrowser
  const browserPromise = new Promise(resolve => { resolveBrowser = resolve })
  const browser = mockBrowser([accountCookie])
  let cookiePolls = 0
  browser.getCookies = async () => { browser.calls.cookies++; return ++cookiePolls === 1 ? [] : [accountCookie] }
  const credentials = credentialStore()
  const manager = new PersonalLoginManager({
    dataDir: '/mock', credentials, chromeFactory: () => browserPromise,
    validateSession: async () => {}, now: () => clock,
    loginTimeoutMs: 200, pollIntervalMs: 100,
  })
  t.after(() => manager.dispose())
  const job = manager.startLogin()
  assert.deepEqual(Object.keys(job).sort(), ['auth', 'configured', 'login'])
  assert.equal(job.login.state, 'waiting')
  assert.equal(JSON.stringify(job).includes('done'), false)
  const integrated = await manager.status()
  assert.deepEqual(Object.keys(integrated), ['configured', 'auth', 'login'])
  assert.equal(integrated.login.loginState, 'waiting')
  assert.equal(await manager.session(), null)
  resolveBrowser(browser)
  await eventually(() => browser.calls.cookies === 1)
  assert.equal(manager.loginStatus().loginState, 'waiting')
  clock += 100
  await job.done
  const status = manager.loginStatus()
  assert.equal(status.loginState, 'ready')
  assert.equal(status.startedAt, 1000)
  assert.equal(status.finishedAt, 1100)
  assert.equal(status.configured, true)
  assert.equal(Object.hasOwn(status, 'oauthToken'), false)
  assert.equal(Object.hasOwn(status, 'cookies'), false)
  assert.equal(Object.hasOwn(status, 'session'), false)
})

test('cancelLogin aborts polling, closes owned Chrome, and does not write credentials', async t => {
  const browser = mockBrowser([])
  const credentials = credentialStore()
  const manager = new PersonalLoginManager({
    dataDir: '/mock', credentials, chromeFactory: async () => browser,
    loginTimeoutMs: 10000, pollIntervalMs: 10000,
  })
  t.after(() => manager.dispose())
  const job = manager.startLogin()
  await eventually(() => browser.calls.cookies === 1)
  const cancelled = await manager.cancelLogin()
  await job.done
  assert.equal(cancelled.loginState, 'cancelled')
  assert.equal(browser.calls.closes, 1)
  assert.equal(credentials.values.has(PERSONAL_SESSION_REF), false)
  assert.equal(manager.loginStatus().error, null)
})

test('validation failure does not persist the unverified session or expose its token', async t => {
  const credentials = credentialStore()
  const browser = mockBrowser([accountCookie])
  const manager = new PersonalLoginManager({
    dataDir: '/mock', credentials,
    chromeFactory: async () => browser,
    async validateSession() { throw new Error('oauth_k1:do-not-expose was rejected') },
    loginTimeoutMs: 100, pollIntervalMs: 1,
  })
  t.after(() => manager.dispose())
  const job = manager.startLogin()
  await job.done
  assert.equal(job.loginState, 'error')
  assert.equal(credentials.values.has(PERSONAL_SESSION_REF), false)
  assert.equal(job.error.message.includes('do-not-expose'), false)
  assert.equal(job.error.message.includes('[redacted]'), true)
  assert.equal(browser.calls.closes, 1)
})

test('disconnect cancels login and clears the credential using credentials.set(ref, empty string)', async t => {
  const browser = mockBrowser([])
  const credentials = credentialStore(JSON.stringify(validSession()))
  const writes = []
  const originalSet = credentials.set
  credentials.set = async (ref, value) => { writes.push({ ref, value }); return originalSet(ref, value) }
  const manager = new PersonalLoginManager({
    dataDir: '/mock', credentials, chromeFactory: async () => browser,
    loginTimeoutMs: 10000, pollIntervalMs: 10000,
  })
  t.after(() => manager.dispose())
  manager.startLogin()
  await eventually(() => browser.calls.cookies === 1)
  await manager.disconnect()
  assert.equal(browser.calls.closes, 1)
  assert.ok(writes.some(write => write.ref === PERSONAL_SESSION_REF && write.value === ''))
  assert.equal(await credentials.resolve(PERSONAL_SESSION_REF), '')
  assert.equal(manager.loginStatus().configured, false)
  assert.equal(manager.loginStatus().authenticated, false)
})

test('login errors and timeouts are sanitized and never reject startLogin synchronously', async t => {
  const credentials = credentialStore()
  const manager = new PersonalLoginManager({
    dataDir: '/mock', credentials,
    chromeFactory: async () => { throw new Error('oauth_k1=super-secret token=another-secret') },
    loginTimeoutMs: 100, pollIntervalMs: 1,
  })
  t.after(() => manager.dispose())
  const job = manager.startLogin()
  await job.done
  assert.equal(job.loginState, 'error')
  assert.equal(manager.loginStatus().error.message.includes('super-secret'), false)
  assert.equal(manager.loginStatus().error.message.includes('another-secret'), false)
  assert.equal(manager.loginStatus().error.message.includes('[redacted]'), true)

  let clock = 0
  const timeout = new PersonalLoginManager({
    dataDir: '/mock', credentials: credentialStore(), chromeFactory: async () => mockBrowser([]),
    now: () => clock, loginTimeoutMs: 5, pollIntervalMs: 1000,
  })
  t.after(() => timeout.dispose())
  const timeoutJob = timeout.startLogin()
  await eventually(() => timeout.loginStatus().loginState === 'waiting')
  clock = 6
  await timeoutJob.done
  assert.equal(timeoutJob.loginState, 'error')
  assert.equal(timeoutJob.error.code, 'LOGIN_TIMEOUT')
})

test('getAudioUrl navigates an encoded record URL, polls the fixed expression, and closes Chrome', async t => {
  const browser = mockBrowser([], ['', 'https://cdn.example/audio.m4a?signature=1'])
  let factoryOptions
  const manager = new PersonalLoginManager({
    dataDir: '/mock/data', credentials: credentialStore(), validateSession: async () => {},
    chromeFactory: async options => { factoryOptions = options; return browser },
    loginTimeoutMs: 100, pollIntervalMs: 1,
  })
  t.after(() => manager.dispose())
  const url = await manager.getAudioUrl({ uuid: 'record id/+%?' })
  assert.equal(url, 'https://cdn.example/audio.m4a?signature=1')
  assert.deepEqual(factoryOptions, { dataDir: '/mock/data', url: LOGIN_URL })
  assert.deepEqual(browser.calls.navigations, ['https://shanji.dingtalk.com/app/transcribes/record%20id%2F%2B%25%3F?from=minutes_portal'])
  assert.deepEqual(browser.calls.evaluations, [AUDIO_URL_EXPRESSION, AUDIO_URL_EXPRESSION])
  assert.equal(browser.calls.evaluations.every(expression => !expression.includes('record id')), true)
  assert.equal(browser.calls.closes, 1)
  assert.equal(manager.loginStatus().loginState, 'idle')
})

test('getAudioUrl rejects an active login job and does not launch another browser', async () => {
  const browser = mockBrowser([])
  let launches = 0
  const manager = new PersonalLoginManager({
    dataDir: '/mock', credentials: credentialStore(),
    chromeFactory: async () => { launches++; return browser },
    loginTimeoutMs: 10000, pollIntervalMs: 10000,
  })
  manager.startLogin()
  await eventually(() => launches === 1)
  await assert.rejects(manager.getAudioUrl({ uuid: 'record' }), error => error instanceof PersonalAuthError && error.code === 'LOGIN_ACTIVE')
  assert.equal(launches, 1)
  await manager.cancelLogin()
  await manager.dispose()
})

test('session and noteError expose sanitized auth state without clearing the stored credential', async t => {
  const serialized = JSON.stringify(validSession())
  const credentials = credentialStore(serialized)
  const manager = new PersonalLoginManager({ dataDir: '/mock', credentials, now: () => 1000 })
  t.after(() => manager.dispose())
  assert.equal((await manager.session()).oauthToken, 'oauth_k1:token+with escaping')
  manager.noteError({ code: 'AUTH_REQUIRED', message: 'login required' })
  assert.equal((await manager.status()).auth.state, 'unauthenticated')
  manager.noteError({ code: 'AUTH_EXPIRED', message: 'oauth_k1=do-not-expose expired' })
  let status = await manager.status()
  assert.equal(status.configured, true)
  assert.equal(status.auth.state, 'expired')
  assert.equal(status.auth.error.includes('do-not-expose'), false)
  assert.equal(status.auth.error.includes('[redacted]'), true)
  assert.equal(await credentials.resolve(PERSONAL_SESSION_REF), serialized)
  manager.noteError({ code: 'LWP_AUTH_FAILED', message: 'login expired' })
  assert.equal((await manager.status()).auth.state, 'expired')
  manager.noteError({ code: 'NETWORK_FAILED', message: 'token=do-not-expose failed' })
  status = await manager.status()
  assert.equal(status.auth.state, 'error')
  assert.equal(status.auth.message.includes('do-not-expose'), false)
  assert.equal(await credentials.resolve(PERSONAL_SESSION_REF), serialized)
  manager.noteSuccess()
  status = await manager.status()
  assert.equal(status.auth.state, 'authenticated')
  assert.equal(status.auth.error, null)
})

test('getAudioUrl accepts an external abort signal and closes its browser', async t => {
  const browser = mockBrowser([], [''])
  const manager = new PersonalLoginManager({
    dataDir: '/mock', credentials: credentialStore(), chromeFactory: async () => browser,
    loginTimeoutMs: 10000, pollIntervalMs: 10000,
  })
  t.after(() => manager.dispose())
  const controller = new AbortController()
  const pending = manager.getAudioUrl({ uuid: 'record' }, { signal: controller.signal })
  await eventually(() => browser.calls.evaluations.length === 1)
  controller.abort()
  await assert.rejects(pending, error => error instanceof PersonalAuthError && error.code === 'AUDIO_CANCELLED')
  assert.equal(browser.calls.closes, 1)
})

test('malformed stored credentials return null sessions and invalid sanitized status', async t => {
  const manager = new PersonalLoginManager({ dataDir: '/mock', credentials: credentialStore('{not-json') })
  t.after(() => manager.dispose())
  assert.equal(await manager.session(), null)
  const status = await manager.status()
  assert.equal(status.configured, true)
  assert.equal(status.auth.state, 'invalid')
  assert.equal(status.auth.authenticated, false)
  assert.equal(JSON.stringify(status).includes('not-json'), false)
})
