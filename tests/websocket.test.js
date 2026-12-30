import assert from 'node:assert/strict'
import { EventEmitter, once } from 'node:events'
import test from 'node:test'
import { WebSocketClient } from '../lib/websocket.js'

class FakeSocket extends EventEmitter {
  constructor() {
    super()
    this.writes = []
    this.destroyed = false
    this.ended = false
  }

  write(data) {
    if (this.destroyed) throw new Error('write after destroy')
    this.writes.push(Buffer.from(data))
    return true
  }

  destroy() {
    if (this.destroyed) return
    this.destroyed = true
    queueMicrotask(() => this.emit('close'))
  }

  end() {
    this.ended = true
    queueMicrotask(() => this.emit('close'))
  }

  setNoDelay() {}
}

class FakeRequest extends EventEmitter {
  constructor() {
    super()
    this.destroyed = false
  }

  end() {}
  destroy() { this.destroyed = true }
}

function frame(opcode, payload = Buffer.alloc(0), fin = true) {
  const data = Buffer.isBuffer(payload) ? payload : Buffer.from(payload)
  let header
  if (data.length < 126) {
    header = Buffer.from([(fin ? 0x80 : 0) | opcode, data.length])
  } else if (data.length <= 0xffff) {
    header = Buffer.alloc(4)
    header[0] = (fin ? 0x80 : 0) | opcode
    header[1] = 126
    header.writeUInt16BE(data.length, 2)
  } else {
    header = Buffer.alloc(10)
    header[0] = (fin ? 0x80 : 0) | opcode
    header[1] = 127
    header.writeBigUInt64BE(BigInt(data.length), 2)
  }
  return Buffer.concat([header, data])
}

function clientFrame(buffer) {
  const first = buffer[0]
  const second = buffer[1]
  let length = second & 0x7f
  let offset = 2
  if (length === 126) {
    length = buffer.readUInt16BE(2)
    offset = 4
  } else if (length === 127) {
    length = Number(buffer.readBigUInt64BE(2))
    offset = 10
  }
  assert.ok(second & 0x80, 'client frames must be masked')
  const mask = buffer.subarray(offset, offset + 4)
  offset += 4
  const payload = Buffer.from(buffer.subarray(offset, offset + length))
  for (let index = 0; index < payload.length; index++) payload[index] ^= mask[index & 3]
  return { fin: Boolean(first & 0x80), opcode: first & 0x0f, payload }
}

async function harness(options = {}) {
  const socket = new FakeSocket()
  const request = new FakeRequest()
  let requestOptions
  const clientPromise = WebSocketClient.connect('wss://example.test/long', {
    ...options,
    request(init) {
      requestOptions = init
      queueMicrotask(() => {
        if (request.destroyed) return
        const key = init.headers['Sec-WebSocket-Key']
        const accept = options.invalidAccept ? 'invalid' : acceptFor(key)
        request.emit('upgrade', { statusCode: 101, headers: { 'sec-websocket-accept': accept } }, socket, options.head)
      })
      return request
    },
  })
  const client = await clientPromise
  return { client, socket, request, requestOptions }
}

function acceptFor(key) {
  // Test-only fixed SHA-1 values are calculated by the client itself on actual
  // handshakes; use Node here rather than asserting a hard-coded credential.
  return globalThis.process.getBuiltinModule('node:crypto').createHash('sha1')
    .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')
}

test('validates upgrade headers, replays head, and sends masked text', async () => {
  const { client, socket, requestOptions } = await harness({
    head: frame(1, 'from-head'),
    headers: { Origin: 'https://shanji.dingtalk.com', 'User-Agent': 'test-agent', Cookie: 'oauth_k1=hidden' },
  })
  assert.equal(requestOptions.protocol, 'https:')
  assert.equal(requestOptions.headers.Origin, 'https://shanji.dingtalk.com')
  assert.equal(requestOptions.headers['User-Agent'], 'test-agent')
  assert.equal(requestOptions.headers.Cookie, 'oauth_k1=hidden')
  assert.equal(requestOptions.headers.Connection, 'Upgrade')
  const message = once(client, 'message')
  client.send('hello')
  const sent = clientFrame(socket.writes[0])
  assert.equal(sent.opcode, 1)
  assert.equal(sent.fin, true)
  assert.equal(sent.payload.toString(), 'hello')
  assert.deepEqual(await message, ['from-head'])
  client.dispose()
})

test('reassembles fragmented UTF-8 around ping and returns a masked pong', async () => {
  const { client, socket } = await harness()
  const messages = []
  client.on('message', message => messages.push(message))
  const wire = Buffer.concat([
    frame(1, Buffer.from('你', 'utf8').subarray(0, 2), false),
    frame(9, 'alive'),
    frame(0, Buffer.concat([Buffer.from('你', 'utf8').subarray(2), Buffer.from('好')]), true),
  ])
  socket.emit('data', wire.subarray(0, 3))
  socket.emit('data', wire.subarray(3))
  assert.deepEqual(messages, ['你好'])
  const pong = clientFrame(socket.writes[0])
  assert.equal(pong.opcode, 10)
  assert.equal(pong.payload.toString(), 'alive')
  client.dispose()
})

test('rejects oversize frames before waiting for their payload', async () => {
  const { client, socket } = await harness({ maxFrameBytes: 4, maxMessageBytes: 20 })
  const errors = []
  client.on('error', error => errors.push(error))
  const declared = Buffer.alloc(10)
  declared[0] = 0x81
  declared[1] = 127
  declared.writeBigUInt64BE(1024n, 2)
  socket.emit('data', declared)
  assert.equal(errors[0].code, 'WS_FRAME_TOO_LARGE')
  assert.equal(client.state, 'CLOSED')
  assert.equal(clientFrame(socket.writes[0]).payload.readUInt16BE(0), 1009)
})

test('bounds fragmented message size and fails invalid UTF-8 fatally', async () => {
  const first = await harness({ maxFrameBytes: 8, maxMessageBytes: 5 })
  const firstErrors = []
  first.client.on('error', error => firstErrors.push(error))
  first.socket.emit('data', frame(1, '1234', false))
  first.socket.emit('data', frame(0, '5678', true))
  assert.equal(firstErrors[0].code, 'WS_MESSAGE_TOO_LARGE')

  const second = await harness()
  const secondErrors = []
  second.client.on('error', error => secondErrors.push(error))
  second.socket.emit('data', frame(1, Buffer.from([0xc3, 0x28])))
  assert.equal(secondErrors[0].code, 'WS_INVALID_UTF8')
  assert.equal(second.client.state, 'CLOSED')
})

test('close handshake resolves and dispose is idempotent', async () => {
  const { client, socket } = await harness({ closeTimeoutMs: 100 })
  const closing = client.close(1000, 'done')
  assert.equal(client.state, 'CLOSING')
  assert.equal(clientFrame(socket.writes[0]).opcode, 8)
  socket.emit('data', frame(8, Buffer.from([0x03, 0xe8])))
  const info = await closing
  assert.equal(info.code, 1000)
  assert.equal(client.state, 'CLOSED')
  assert.equal(client.closeTimer, null)
  client.dispose()
  client.dispose()
})

test('dispose rejects a pending handshake', async () => {
  let request
  const client = new WebSocketClient('wss://example.test/long', {
    request() {
      request = new FakeRequest()
      return request
    },
  })
  const connecting = client.connect()
  const rejection = assert.rejects(connecting, error => error.code === 'WS_DISPOSED')
  client.dispose()
  await rejection
  assert.equal(request.destroyed, true)
})

test('rejects a bad accept, non-upgrade response, and handshake timeout', async () => {
  await assert.rejects(harness({ invalidAccept: true }), error => error.code === 'WS_HANDSHAKE_INVALID')

  const nonUpgrade = WebSocketClient.connect('wss://example.test/long', {
    request() {
      const request = new FakeRequest()
      queueMicrotask(() => request.emit('response', { statusCode: 403, resume() {} }))
      return request
    },
  })
  await assert.rejects(nonUpgrade, error => error.code === 'WS_HANDSHAKE_REJECTED' && error.status === 403)

  let abandoned
  const timedOut = WebSocketClient.connect('wss://example.test/long', {
    handshakeTimeoutMs: 5,
    request() {
      abandoned = new FakeRequest()
      return abandoned
    },
  })
  await assert.rejects(timedOut, error => error.code === 'WS_HANDSHAKE_TIMEOUT')
  assert.equal(abandoned.destroyed, true)
})
