import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { audioResponse } from '../lib/audio.js'

test('serves authenticated-route audio bodies and byte ranges', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'dingtalk-minutes-audio-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const file = path.join(directory, 'audio.m4a')
  const bytes = new Uint8Array([0, 1, 2, 3, 4, 5])
  await writeFile(file, bytes)
  const audio = { file, mime: 'audio/mp4', sizeBytes: bytes.length }

  const full = audioResponse(new Request('https://local/audio'), audio)
  assert.equal(full.status, 200)
  assert.equal(full.headers.get('content-length'), '6')
  assert.equal(full.headers.get('cache-control'), 'private, no-store')
  assert.deepEqual([...new Uint8Array(await full.arrayBuffer())], [...bytes])

  const range = audioResponse(new Request('https://local/audio', { headers: { range: 'bytes=1-3' } }), audio)
  assert.equal(range.status, 206)
  assert.equal(range.headers.get('content-range'), 'bytes 1-3/6')
  assert.deepEqual([...new Uint8Array(await range.arrayBuffer())], [1, 2, 3])

  const suffix = audioResponse(new Request('https://local/audio', { headers: { range: 'bytes=-2' } }), audio)
  assert.deepEqual([...new Uint8Array(await suffix.arrayBuffer())], [4, 5])

  const invalid = audioResponse(new Request('https://local/audio', { headers: { range: 'bytes=99-100' } }), audio)
  assert.equal(invalid.status, 416)
  assert.equal(invalid.headers.get('content-range'), 'bytes */6')

  const head = audioResponse(new Request('https://local/audio', { method: 'HEAD' }), audio)
  assert.equal(head.body, null)
  assert.equal(head.headers.get('content-length'), '6')
})
