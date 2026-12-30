import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { setImmediate as immediate, setTimeout as delay } from 'node:timers/promises'
import test from 'node:test'
import { LwpClient } from '../lib/lwp.js'

const TOKEN = 'oauth-secret-do-not-leak'
const SIGNED_URL = 'https://media.example.test/audio?X-Amz-Signature=do-not-leak'

class FakeTransport extends EventEmitter {
  constructor(options = {}) {
    super()
    this.options = options
    this.frames = []
    this.disposed = false
    this.pings = 0
  }

  send(text) {
    if (this.disposed) throw new Error('transport disposed')
    const frame = JSON.parse(text)
    this.frames.push(frame)
    if (frame.lwp === '/reg' && this.options.autoRegister !== false) {
      queueMicrotask(() => this.respond(frame, 200, { registered: true }))
    } else if (frame.lwp !== '/reg' && this.options.businessResponse) {
      queueMicrotask(() => {
        const result = this.options.businessResponse(frame)
        this.respond(frame, result.code, result.body)
      })
    }
  }

  respond(frame, code = 200, body = null, mid = frame.headers.mid) {
    this.emit('message', JSON.stringify({ code, body, headers: { mid, sid: 'safe-sid' } }))
  }

  businessFrames() {
    return this.frames.filter(frame => frame.lwp !== '/reg')
  }

  ping() { this.pings++ }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.emit('close', { code: 1000, reason: '' })
  }
}

function fixture(options = {}) {
  const transports = []
  const attempts = []
  const client = new LwpClient({ oauthToken: TOKEN, cookies: [{ name: 'oauth_k1', value: TOKEN }] }, {
    timeoutMs: 200,
    heartbeatIntervalMs: 0,
    ...options,
    clientFactory(url, connectOptions) {
      attempts.push({ url, connectOptions })
      const transport = new FakeTransport(options.transportOptions)
      transports.push(transport)
      return transport
    },
  })
  return { client, transports, attempts }
}

async function waitUntil(predicate, message = 'condition not reached') {
  for (let index = 0; index < 50; index++) {
    if (predicate()) return
    await delay(1)
  }
  assert.fail(message)
}

test('shares one registration and routes out-of-order responses by mid', async () => {
  const { client, transports, attempts } = fixture()
  const first = client.call('/r/Adaptor/PortalMinutesI/fetchMinutesDataList', [{ page: 1 }])
  const second = client.call('/r/Adaptor/PortalMinutesI/minutesDetailV2', [{ id: 'two' }])
  await waitUntil(() => transports[0]?.businessFrames().length === 2)
  const transport = transports[0]
  assert.equal(transports.length, 1)
  assert.equal(transport.frames.filter(frame => frame.lwp === '/reg').length, 1)
  const registration = transport.frames[0]
  assert.equal(registration.headers['app-key'], '5b46698304b45807569d343fcc5a2b61')
  assert.equal(registration.headers.token, TOKEN)
  assert.equal(registration.headers.referer, 'https://shanji.dingtalk.com/app/transcribes-list')
  assert.equal(registration.headers['reg-type'], '1')
  assert.equal(attempts[0].url, 'wss://webalfa-cm3.dingtalk.com/long')
  assert.equal(attempts[0].connectOptions.headers.Origin, 'https://shanji.dingtalk.com')
  assert.equal(attempts[0].connectOptions.headers.Cookie, `oauth_k1=${TOKEN}`)

  const [firstFrame, secondFrame] = transport.businessFrames()
  assert.notEqual(firstFrame.headers.mid, secondFrame.headers.mid)
  assert.equal(firstFrame.headers['TRANSCRIBE-PUBLISH-TYPE'], 'normal')
  transport.respond(secondFrame, 200, { itemList: [{ id: 'two' }] })
  transport.respond(firstFrame, 200, { data: ['one'] })
  assert.deepEqual(await first, { data: ['one'] })
  assert.deepEqual(await second, { itemList: [{ id: 'two' }] })
  client.dispose()
})

test('scopes stored cookies to the LWP host and request path', async () => {
  let transport
  let connectOptions
  const client = new LwpClient({
    oauthToken: TOKEN,
    cookies: [
      { name: 'account', value: 'parent', domain: '.dingtalk.com', path: '/', secure: true },
      { name: 'web', value: 'host', domain: 'webalfa-cm3.dingtalk.com', path: '/', secure: true },
      { name: 'page', value: 'wrong-host', domain: 'shanji.dingtalk.com', path: '/', secure: true },
      { name: 'other', value: 'wrong-path', domain: 'webalfa-cm3.dingtalk.com', path: '/other', secure: true },
      { name: 'outside', value: 'wrong-domain', domain: '.example.test', path: '/', secure: true },
    ],
  }, {
    heartbeatIntervalMs: 0,
    clientFactory(_url, options) { connectOptions = options; transport = new FakeTransport(); return transport },
  })
  const call = client.call('/read', [], { readOnly: false })
  await waitUntil(() => transport?.businessFrames().length === 1)
  assert.equal(connectOptions.headers.Cookie, 'account=parent; web=host')
  assert.equal(connectOptions.headers.Origin, 'https://shanji.dingtalk.com')
  transport.respond(transport.businessFrames()[0], 200, {})
  await call
  client.dispose()
})

test('transport close rejects pending writes and dispose rejects all pending calls', async () => {
  const first = fixture()
  const closedCall = first.client.call('/write', [], { readOnly: false })
  await waitUntil(() => first.transports[0]?.businessFrames().length === 1)
  first.transports[0].emit('close', { code: 1006, reason: '' })
  await assert.rejects(closedCall, error => error.code === 'LWP_CONNECTION_CLOSED' && error.retryable)
  assert.equal(first.client.pending.size, 0)
  first.client.dispose()

  const second = fixture()
  const pendingCall = second.client.call('/read', [], { readOnly: false })
  await waitUntil(() => second.transports[0]?.businessFrames().length === 1)
  const rejection = assert.rejects(pendingCall, error => error.code === 'LWP_DISPOSED' && !error.retryable)
  second.client.dispose()
  await rejection
  assert.equal(second.transports[0].disposed, true)
  await assert.rejects(second.client.call('/read', []), error => error.code === 'LWP_DISPOSED')
})

test('per-call abort removes its pending mid without disposing shared transport', async () => {
  const { client, transports } = fixture()
  const controller = new AbortController()
  const call = client.call('/read', [], { signal: controller.signal, readOnly: false })
  await waitUntil(() => transports[0]?.businessFrames().length === 1)
  controller.abort()
  await assert.rejects(call, error => error.code === 'LWP_ABORTED')
  assert.equal(client.pending.size, 0)
  assert.equal(transports[0].disposed, false)
  assert.equal(client.transport, transports[0])
  client.dispose()
})

test('an interrupted read reconnects and registers once on the new transport', async () => {
  const { client, transports } = fixture()
  const call = client.call('/r/Adaptor/MinutesAppI/minutesParagraphList', [{ id: 'one' }])
  await waitUntil(() => transports[0]?.businessFrames().length === 1)
  transports[0].emit('close', { code: 1006, reason: '' })
  await waitUntil(() => transports[1]?.businessFrames().length === 1)
  assert.equal(transports.length, 2)
  assert.equal(transports[1].frames.filter(frame => frame.lwp === '/reg').length, 1)
  const retry = transports[1].businessFrames()[0]
  assert.notEqual(retry.headers.mid, transports[0].businessFrames()[0].headers.mid)
  transports[1].respond(retry, 200, { paragraphs: ['ok'] })
  assert.deepEqual(await call, { paragraphs: ['ok'] })
  client.dispose()
})

test('authentication and API errors are sanitized and never retried', async () => {
  const { client, transports } = fixture({
    transportOptions: {
      businessResponse() {
        return { code: 401, body: { message: `bad token ${TOKEN}`, url: SIGNED_URL } }
      },
    },
  })
  const call = client.call('/read', [])
  await assert.rejects(call, error => {
    assert.equal(error.code, 'LWP_AUTH_FAILED')
    assert.equal(error.retryable, false)
    const exposed = `${error.name}: ${error.message}`
    assert.ok(!exposed.includes(TOKEN))
    assert.ok(!exposed.includes('Cookie'))
    assert.ok(!exposed.includes('X-Amz-Signature'))
    return true
  })
  assert.equal(transports.length, 1)
  assert.equal(transports[0].businessFrames().length, 1)
  client.dispose()
})

test('dispose rejects an in-flight factory and cleans up a late transport', async () => {
  let finishFactory
  const lateTransport = new FakeTransport()
  const client = new LwpClient({ oauthToken: TOKEN }, {
    heartbeatIntervalMs: 0,
    clientFactory() {
      return new Promise(resolve => { finishFactory = () => resolve(lateTransport) })
    },
  })
  const call = client.call('/read', [], { readOnly: false })
  await waitUntil(() => Boolean(finishFactory))
  const rejection = assert.rejects(call, error => error.code === 'LWP_DISPOSED')
  client.dispose()
  await rejection
  finishFactory()
  await immediate()
  assert.equal(lateTransport.disposed, true)
})

test('sends the DingTalk application heartbeat and correlates its response', async () => {
  const { client, transports } = fixture({ heartbeatIntervalMs: 5, heartbeatTimeoutMs: 100 })
  const call = client.call('/read', [], { readOnly: false })
  await waitUntil(() => transports[0]?.businessFrames().length === 1)
  const transport = transports[0]
  transport.respond(transport.businessFrames()[0], 200, { ok: true })
  assert.deepEqual(await call, { ok: true })

  await waitUntil(() => transport.frames.some(frame => frame.lwp === '/!'))
  const heartbeat = transport.frames.find(frame => frame.lwp === '/!')
  assert.equal(heartbeat.headers.referer, 'https://shanji.dingtalk.com/app/transcribes-list')
  assert.equal(typeof heartbeat.headers.mid, 'string')
  assert.equal(transport.pings, 0)
  transport.respond(heartbeat, 200, {})
  client.dispose()
})

test('factory failures cannot leak tokens, cookies, signed URLs, or response bodies', async () => {
  const client = new LwpClient({ oauthToken: TOKEN, cookieHeader: `oauth_k1=${TOKEN}` }, {
    heartbeatIntervalMs: 0,
    clientFactory() {
      throw new Error(`token=${TOKEN}; Cookie=oauth_k1=${TOKEN}; url=${SIGNED_URL}`)
    },
  })
  await assert.rejects(client.call('/read', [], { readOnly: false }), error => {
    assert.equal(error.code, 'LWP_CONNECT_FAILED')
    const exposed = `${error.name}: ${error.message}\n${error.stack}`
    assert.ok(!exposed.includes(TOKEN))
    assert.ok(!exposed.includes('oauth_k1='))
    assert.ok(!exposed.includes('X-Amz-Signature'))
    return true
  })
  client.dispose()
})
