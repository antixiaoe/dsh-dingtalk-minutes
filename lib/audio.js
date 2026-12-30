import { createReadStream } from 'node:fs'
import { Readable } from 'node:stream'

export const MAX_AUDIO_BYTES = 512 * 1024 * 1024

export function audioResponse(request, audio) {
  const headers = {
    'accept-ranges': 'bytes',
    'content-type': audio.mime,
    'cache-control': 'private, no-store',
    'x-content-type-options': 'nosniff',
  }
  const size = audio.sizeBytes
  const range = request.headers.get('range')
  if (!range) {
    return new Response(request.method === 'HEAD' ? null : Readable.toWeb(createReadStream(audio.file)), {
      status: 200, headers: { ...headers, 'content-length': String(size) },
    })
  }
  const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim())
  if (!match || (!match[1] && !match[2])) {
    return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } })
  }
  let start
  let end
  if (!match[1]) {
    const suffix = Number(match[2])
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } })
    start = Math.max(0, size - suffix)
    end = size - 1
  } else {
    start = Number(match[1])
    end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1
  }
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= size || end < start) {
    return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } })
  }
  return new Response(request.method === 'HEAD' ? null : Readable.toWeb(createReadStream(audio.file, { start, end })), {
    status: 206,
    headers: {
      ...headers, 'content-length': String(end - start + 1),
      'content-range': `bytes ${start}-${end}/${size}`,
    },
  })
}
