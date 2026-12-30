import { randomBytes, createHash, timingSafeEqual } from 'node:crypto'
import { EventEmitter } from 'node:events'
import http from 'node:http'
import https from 'node:https'

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'
const utf8 = new TextDecoder('utf-8', { fatal: true })

export class WebSocketError extends Error {
  constructor(code, message, options = {}) {
    super(message)
    this.name = 'WebSocketError'
    this.code = code
    this.status = options.status
    this.retryable = options.retryable ?? false
  }
}

/**
 * Small RFC6455 client. Events: open, message (string|Buffer), ping/pong
 * (Buffer), activity, error, and close ({ code, reason, error }).
 * Use `await WebSocketClient.connect(url, options)`; client frames are masked.
 * Test transports may inject `request`; production uses node:http(s).
 */
export class WebSocketClient extends EventEmitter {
  constructor(url, options = {}) {
    super()
    const parsed = new URL(url)
    if (!['ws:', 'wss:'].includes(parsed.protocol) || parsed.username || parsed.password) {
      throw new WebSocketError('WS_URL_INVALID', 'Invalid WebSocket URL')
    }
    this.url = parsed
    this.options = options
    this.headers = { ...options.headers }
    this.handshakeTimeoutMs = positive(options.handshakeTimeoutMs ?? options.timeoutMs, 10000)
    this.closeTimeoutMs = positive(options.closeTimeoutMs, 5000)
    this.maxFrameBytes = positive(options.maxFrameBytes, 8 * 1024 * 1024)
    this.maxMessageBytes = positive(options.maxMessageBytes, 16 * 1024 * 1024)
    this.state = 'CONNECTING'
    this.socket = null
    this.request = null
    this.buffer = Buffer.alloc(0)
    this.fragments = null
    this.fragmentBytes = 0
    this.closeSent = false
    this.closeReceived = false
    this.closeCode = 1005
    this.closeReason = ''
    this.handshakeTimer = null
    this.closeTimer = null
    this.abortSignal = options.signal
    this.abortListener = null
    this.openPromise = null
    this.openResolve = null
    this.openReject = null
    this.closePromise = null
    this.closeResolve = null
  }

  static async connect(url, options = {}) {
    const client = new WebSocketClient(url, options)
    await client.connect()
    return client
  }

  connect() {
    if (this.openPromise) return this.openPromise
    this.openPromise = new Promise((resolve, reject) => {
      this.openResolve = resolve
      this.openReject = reject
    })
    if (this.abortSignal?.aborted) {
      this.failOpen(new WebSocketError('WS_ABORTED', 'WebSocket connection aborted'))
      return this.openPromise
    }
    if (this.abortSignal) {
      this.abortListener = () => this.dispose(new WebSocketError('WS_ABORTED', 'WebSocket connection aborted'))
      this.abortSignal.addEventListener('abort', this.abortListener, { once: true })
    }

    const key = randomBytes(16).toString('base64')
    this.expectedAccept = createHash('sha1').update(key + GUID).digest('base64')
    const headers = {
      ...this.headers,
      Connection: 'Upgrade',
      Upgrade: 'websocket',
      'Sec-WebSocket-Key': key,
      'Sec-WebSocket-Version': '13',
    }
    const requestOptions = {
      protocol: this.url.protocol === 'wss:' ? 'https:' : 'http:',
      hostname: this.url.hostname,
      port: this.url.port || (this.url.protocol === 'wss:' ? 443 : 80),
      path: this.url.pathname + this.url.search,
      method: 'GET',
      headers,
    }
    const request = this.options.request || (this.url.protocol === 'wss:' ? https.request : http.request)
    try {
      this.request = request(requestOptions)
      this.request.once('upgrade', (response, socket, head) => this.onUpgrade(response, socket, head))
      this.request.once('response', response => {
        response.resume?.()
        this.failOpen(new WebSocketError('WS_HANDSHAKE_REJECTED', 'WebSocket upgrade rejected', {
          status: response.statusCode,
          retryable: true,
        }))
      })
      this.request.once('error', () => {
        this.failOpen(new WebSocketError('WS_CONNECT_FAILED', 'WebSocket connection failed', { retryable: true }))
      })
      this.handshakeTimer = setTimeout(() => {
        this.failOpen(new WebSocketError('WS_HANDSHAKE_TIMEOUT', 'WebSocket handshake timed out', { retryable: true }))
      }, this.handshakeTimeoutMs)
      this.handshakeTimer.unref?.()
      this.request.end()
    } catch {
      this.failOpen(new WebSocketError('WS_CONNECT_FAILED', 'WebSocket connection failed', { retryable: true }))
    }
    return this.openPromise
  }

  onUpgrade(response, socket, head) {
    if (this.state !== 'CONNECTING') {
      socket.destroy()
      return
    }
    const accept = response.headers?.['sec-websocket-accept']
    if (response.statusCode !== 101 || typeof accept !== 'string' || !sameSecret(accept, this.expectedAccept)) {
      socket.destroy()
      this.failOpen(new WebSocketError('WS_HANDSHAKE_INVALID', 'WebSocket handshake validation failed'))
      return
    }
    clearTimeout(this.handshakeTimer)
    this.handshakeTimer = null
    this.socket = socket
    this.state = 'OPEN'
    socket.setNoDelay?.(true)
    socket.on('data', chunk => this.onData(chunk))
    socket.on('error', () => {
      if (this.state !== 'CLOSED') {
        this.dispose(new WebSocketError('WS_TRANSPORT_ERROR', 'WebSocket transport error', { retryable: true }))
      }
    })
    socket.once('end', () => {
      if (this.state !== 'CLOSED') {
        this.dispose(new WebSocketError('WS_ABNORMAL_CLOSE', 'WebSocket connection ended', { retryable: true }))
      }
    })
    socket.once('close', () => {
      if (this.state !== 'CLOSED') {
        const error = this.closeReceived ? null : new WebSocketError(
          this.state === 'CLOSING' ? 'WS_CLOSE_INCOMPLETE' : 'WS_ABNORMAL_CLOSE',
          'WebSocket connection closed',
          { retryable: true },
        )
        this.finalize(error)
      }
    })
    this.emit('open')
    this.openResolve?.(this)
    this.openResolve = null
    this.openReject = null
    if (head?.length) setImmediate(() => {
      if (this.socket === socket && this.state !== 'CLOSED') this.onData(head)
    })
  }

  failOpen(error) {
    if (this.state !== 'CONNECTING') return
    this.finalize(error)
    this.request?.destroy()
  }

  send(text) {
    if (this.state !== 'OPEN') throw new WebSocketError('WS_NOT_OPEN', 'WebSocket is not open')
    if (typeof text !== 'string') throw new WebSocketError('WS_INVALID_DATA', 'Only text messages are supported')
    const payload = Buffer.from(text, 'utf8')
    if (payload.length > this.maxMessageBytes || payload.length > this.maxFrameBytes) {
      throw new WebSocketError('WS_MESSAGE_TOO_LARGE', 'WebSocket message is too large')
    }
    this.writeFrame(0x1, payload, true)
  }

  ping(payload = Buffer.alloc(0)) {
    if (this.state !== 'OPEN') throw new WebSocketError('WS_NOT_OPEN', 'WebSocket is not open')
    const data = Buffer.from(payload)
    if (data.length > 125) throw new WebSocketError('WS_PROTOCOL_ERROR', 'WebSocket control frame is too large')
    this.writeFrame(0x9, data, true)
  }

  pong(payload = Buffer.alloc(0)) {
    if (!['OPEN', 'CLOSING'].includes(this.state)) return
    const data = Buffer.from(payload)
    if (data.length <= 125 && !this.closeSent) this.writeFrame(0xa, data, true)
  }

  close(code = 1000, reason = '') {
    if (this.state === 'CLOSED') return this.closePromise || Promise.resolve(this.closeInfo())
    if (this.closePromise) return this.closePromise
    this.closePromise = new Promise(resolve => { this.closeResolve = resolve })
    if (this.state === 'CONNECTING') {
      this.dispose(new WebSocketError('WS_ABORTED', 'WebSocket connection closed during handshake'))
      return this.closePromise
    }
    if (!validCloseCode(code) || Buffer.byteLength(reason, 'utf8') > 123) {
      this.dispose(new WebSocketError('WS_PROTOCOL_ERROR', 'Invalid WebSocket close arguments'))
      return this.closePromise
    }
    this.state = 'CLOSING'
    const reasonBytes = Buffer.from(reason, 'utf8')
    const payload = Buffer.alloc(2 + reasonBytes.length)
    payload.writeUInt16BE(code, 0)
    reasonBytes.copy(payload, 2)
    try {
      this.writeFrame(0x8, payload, true)
      this.closeSent = true
      this.closeTimer = setTimeout(() => {
        this.dispose(new WebSocketError('WS_CLOSE_TIMEOUT', 'WebSocket close timed out', { retryable: true }))
      }, this.closeTimeoutMs)
      this.closeTimer.unref?.()
    } catch {
      this.dispose(new WebSocketError('WS_TRANSPORT_ERROR', 'WebSocket transport error', { retryable: true }))
    }
    return this.closePromise
  }

  dispose(error = null) {
    if (this.state === 'CLOSED') return
    const socket = this.socket
    this.socket = null
    this.finalize(error)
    try { this.request?.destroy() } catch {}
    try { socket?.destroy() } catch {}
  }

  writeFrame(opcode, payload, fin) {
    if (!this.socket || this.socket.destroyed) throw new WebSocketError('WS_NOT_OPEN', 'WebSocket is not open')
    const mask = randomBytes(4)
    const length = payload.length
    let header
    if (length < 126) {
      header = Buffer.alloc(2)
      header[1] = 0x80 | length
    } else if (length <= 0xffff) {
      header = Buffer.alloc(4)
      header[1] = 0x80 | 126
      header.writeUInt16BE(length, 2)
    } else {
      header = Buffer.alloc(10)
      header[1] = 0x80 | 127
      header.writeBigUInt64BE(BigInt(length), 2)
    }
    header[0] = (fin ? 0x80 : 0) | opcode
    const masked = Buffer.allocUnsafe(length)
    for (let index = 0; index < length; index++) masked[index] = payload[index] ^ mask[index & 3]
    this.socket.write(Buffer.concat([header, mask, masked]))
  }

  onData(chunk) {
    if (this.state === 'CLOSED' || !chunk?.length) return
    this.buffer = this.buffer.length ? Buffer.concat([this.buffer, chunk]) : Buffer.from(chunk)
    try {
      while (this.parseFrame()) {}
    } catch (error) {
      const protocolError = error instanceof WebSocketError ? error : new WebSocketError('WS_PROTOCOL_ERROR', 'Invalid WebSocket frame')
      const closeCode = protocolError.code === 'WS_INVALID_UTF8' ? 1007
        : protocolError.code === 'WS_MESSAGE_TOO_LARGE' || protocolError.code === 'WS_FRAME_TOO_LARGE' ? 1009 : 1002
      this.failProtocol(protocolError, closeCode)
    }
  }

  parseFrame() {
    if (this.buffer.length < 2) return false
    const first = this.buffer[0]
    const second = this.buffer[1]
    if ((first & 0x70) !== 0 || (second & 0x80) !== 0) throw new WebSocketError('WS_PROTOCOL_ERROR', 'Invalid WebSocket frame')
    const fin = (first & 0x80) !== 0
    const opcode = first & 0x0f
    if (![0, 1, 2, 8, 9, 10].includes(opcode)) throw new WebSocketError('WS_PROTOCOL_ERROR', 'Invalid WebSocket opcode')
    const control = opcode >= 8
    if (control && !fin) throw new WebSocketError('WS_PROTOCOL_ERROR', 'Fragmented WebSocket control frame')
    let length = second & 0x7f
    let offset = 2
    if (length === 126) {
      if (this.buffer.length < 4) return this.incompleteFrame()
      length = this.buffer.readUInt16BE(2)
      offset = 4
      if (length < 126) throw new WebSocketError('WS_PROTOCOL_ERROR', 'Non-minimal WebSocket frame length')
    } else if (length === 127) {
      if (this.buffer.length < 10) return this.incompleteFrame()
      const wideLength = this.buffer.readBigUInt64BE(2)
      if (wideLength > BigInt(this.maxFrameBytes)) throw new WebSocketError('WS_FRAME_TOO_LARGE', 'WebSocket frame is too large')
      length = Number(wideLength)
      offset = 10
      if (length < 65536) throw new WebSocketError('WS_PROTOCOL_ERROR', 'Non-minimal WebSocket frame length')
    }
    if (control && length > 125) throw new WebSocketError('WS_PROTOCOL_ERROR', 'WebSocket control frame is too large')
    if (length > this.maxFrameBytes) throw new WebSocketError('WS_FRAME_TOO_LARGE', 'WebSocket frame is too large')
    if (this.buffer.length < offset + length) return this.incompleteFrame()
    const payload = Buffer.from(this.buffer.subarray(offset, offset + length))
    this.buffer = this.buffer.subarray(offset + length)
    this.handleFrame(opcode, fin, payload)
    return this.buffer.length > 0 && this.state !== 'CLOSED'
  }

  incompleteFrame() {
    if (this.buffer.length > this.maxFrameBytes + 14) throw new WebSocketError('WS_FRAME_TOO_LARGE', 'WebSocket frame is too large')
    return false
  }

  handleFrame(opcode, fin, payload) {
    this.emit('activity')
    if (opcode === 0x9) {
      this.emit('ping', payload)
      this.pong(payload)
      return
    }
    if (opcode === 0xa) {
      this.emit('pong', payload)
      return
    }
    if (opcode === 0x8) {
      this.receiveClose(payload)
      return
    }
    if (opcode === 0) {
      if (!this.fragments) throw new WebSocketError('WS_PROTOCOL_ERROR', 'Unexpected WebSocket continuation')
      this.addFragment(payload)
      if (fin) {
        const complete = Buffer.concat(this.fragments, this.fragmentBytes)
        const type = this.fragmentOpcode
        this.fragments = null
        this.fragmentBytes = 0
        this.emitMessage(type, complete)
      }
      return
    }
    if (this.fragments) throw new WebSocketError('WS_PROTOCOL_ERROR', 'Interleaved WebSocket data message')
    if (payload.length > this.maxMessageBytes) throw new WebSocketError('WS_MESSAGE_TOO_LARGE', 'WebSocket message is too large')
    if (fin) this.emitMessage(opcode, payload)
    else {
      this.fragmentOpcode = opcode
      this.fragments = [payload]
      this.fragmentBytes = payload.length
    }
  }

  addFragment(payload) {
    if (this.fragmentBytes + payload.length > this.maxMessageBytes) {
      throw new WebSocketError('WS_MESSAGE_TOO_LARGE', 'WebSocket message is too large')
    }
    this.fragments.push(payload)
    this.fragmentBytes += payload.length
  }

  emitMessage(opcode, payload) {
    if (opcode === 1) {
      let text
      try { text = utf8.decode(payload) } catch {
        throw new WebSocketError('WS_INVALID_UTF8', 'WebSocket text is not valid UTF-8')
      }
      this.emit('message', text)
    } else this.emit('message', payload)
  }

  receiveClose(payload) {
    if (payload.length === 1) throw new WebSocketError('WS_PROTOCOL_ERROR', 'Invalid WebSocket close frame')
    let code = 1005
    let reason = ''
    if (payload.length >= 2) {
      code = payload.readUInt16BE(0)
      if (!validCloseCode(code)) throw new WebSocketError('WS_PROTOCOL_ERROR', 'Invalid WebSocket close code')
      try { reason = utf8.decode(payload.subarray(2)) } catch {
        throw new WebSocketError('WS_INVALID_UTF8', 'WebSocket close reason is not valid UTF-8')
      }
    }
    this.closeReceived = true
    this.closeCode = code
    this.closeReason = reason
    if (!this.closeSent) {
      try {
        this.writeFrame(0x8, payload, true)
        this.closeSent = true
      } catch {}
    }
    try { this.socket?.end() } catch {}
    this.finalize(null)
  }

  failProtocol(error, closeCode) {
    if (this.state === 'OPEN' && this.socket && !this.socket.destroyed) {
      try {
        const payload = Buffer.alloc(2)
        payload.writeUInt16BE(closeCode, 0)
        this.writeFrame(0x8, payload, true)
        this.closeSent = true
      } catch {}
    }
    this.dispose(error)
  }

  closeInfo(error = null) {
    return { code: this.closeCode, reason: this.closeReason, error }
  }

  finalize(error) {
    if (this.state === 'CLOSED') return
    this.state = 'CLOSED'
    clearTimeout(this.handshakeTimer)
    clearTimeout(this.closeTimer)
    this.handshakeTimer = null
    this.closeTimer = null
    if (this.abortSignal && this.abortListener) this.abortSignal.removeEventListener('abort', this.abortListener)
    this.abortListener = null
    if (this.openReject) {
      const openError = error || new WebSocketError('WS_DISPOSED', 'WebSocket connection was disposed')
      this.openReject(openError)
      if (!error && this.listenerCount('error')) this.emit('error', openError)
    } else if (error && this.listenerCount('error')) this.emit('error', error)
    this.openReject = null
    this.openResolve = null
    this.buffer = Buffer.alloc(0)
    this.fragments = null
    const info = this.closeInfo(error)
    this.emit('close', info)
    this.closeResolve?.(info)
    this.closeResolve = null
  }
}

export function connectWebSocket(url, options = {}) {
  return WebSocketClient.connect(url, options)
}

function positive(value, fallback) {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback
}

function sameSecret(actual, expected) {
  const left = Buffer.from(actual)
  const right = Buffer.from(expected)
  return left.length === right.length && timingSafeEqual(left, right)
}

function validCloseCode(code) {
  return Number.isInteger(code) && ((code >= 1000 && code <= 1003)
    || (code >= 1007 && code <= 1013) || (code >= 3000 && code <= 4999))
}
