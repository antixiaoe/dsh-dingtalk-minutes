import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { LocalStore } from '../lib/store.js'
import { SyncEngine } from '../lib/sync.js'

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

test('synchronizes available content and isolates audio whitelist failures', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'dingtalk-minutes-sync-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const store = new LocalStore(directory)
  await store.init()
  let summaryCalls = 0
  let audioCalls = 0
  const fetch = async url => {
    const value = String(url)
    if (value.endsWith('/v1.0/oauth2/accessToken')) return json({ accessToken: 'token', expireIn: 7200 })
    if (value.endsWith('/v1.0/dvi/device/audio/list')) return json({
      result: [{ fileId: 'f1', fileName: '周会', createTime: 1760000000000, duration: 1000, fileSize: 3 }], totalCount: 1,
    })
    if (value.startsWith('https://api.dingtalk.com/v1.0/dvi/transcripts/summary')) {
      summaryCalls++
      return json({ result: { content: '## 概要\n\n讨论了目标。' } })
    }
    if (value.endsWith('/v1.0/minutes/smartdevice/aisummary')) return json({ state: 2, aiSummaryList: [{ order: 1, title: '总结', summary: '目标明确。' }] })
    if (value.endsWith('/v1.0/dvi/device/audio/download')) {
      audioCalls++
      return json({ code: 'request.permission.denied', message: 'api permission denied' }, 403)
    }
    throw new Error(`Unexpected ${value}`)
  }
  const engine = new SyncEngine(store, async () => ({ appKey: 'key', appSecret: 'secret', sn: 'SN-1' }), { fetch, initialLookbackDays: 90 })
  const first = await engine.run({})
  assert.equal(first.discovered, 1)
  assert.equal(first.summaries, 1)
  assert.equal(first.transcriptSummaries, 1)
  assert.equal(engine.capabilities.audioDownload, 'whitelist-required')
  const record = Object.values(store.index.records)[0]
  assert.equal(record.audio.state, 'whitelist-required')
  assert.equal(record.summary.state, 'ready')
  assert.equal(record.transcript.state, 'pending')
  assert.equal(record.syncError, null)

  await engine.run({})
  assert.equal(summaryCalls, 1, 'ready content is not downloaded twice')
  assert.equal(audioCalls, 1, 'known whitelist restriction is not retried on every poll')

  await engine.run({ full: true })
  assert.equal(audioCalls, 2, 'full retry re-checks a newly granted whitelist')
})

test('synchronizes full ASR when minutesId and operator unionId are available', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'dingtalk-minutes-asr-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const store = new LocalStore(directory)
  await store.init()
  const fetch = async url => {
    const value = String(url)
    if (value.endsWith('/v1.0/oauth2/accessToken')) return json({ accessToken: 'token', expireIn: 7200 })
    if (value.endsWith('/v1.0/dvi/device/audio/list')) return json({
      result: [{ fileId: 'f1', fileName: '访谈', createTime: 1760000000000, duration: 1000, fileSize: 3, attributes: { minutesId: 'm1' } }],
    })
    if (value.includes('/v1.0/minutes/flashMinutes/m1/textInfos')) return json({
      paragraphList: [{ paragraph: '完整转写内容', startTime: 10, endTime: 20, nickName: '发言人甲' }], hasNext: false,
    })
    if (value.startsWith('https://api.dingtalk.com/v1.0/dvi/transcripts/summary')) return json({ result: { content: '' } })
    if (value.endsWith('/v1.0/minutes/smartdevice/aisummary')) return json({ state: 0, aiSummaryList: [] })
    if (value.endsWith('/v1.0/dvi/device/audio/download')) return json({ code: 'request.permission.denied', message: 'denied' }, 403)
    throw new Error(`Unexpected ${value}`)
  }
  const engine = new SyncEngine(store, async () => ({ appKey: 'key', appSecret: 'secret', sn: 'SN-1', unionId: 'u1' }), { fetch })
  const result = await engine.run({})
  assert.equal(result.transcripts, 1)
  assert.equal(engine.capabilities.fullTranscript, 'available')
  const record = Object.values(store.index.records)[0]
  assert.equal(record.transcript.state, 'ready')
  assert.deepEqual(record.speakers, ['发言人甲'])
  const detail = await store.detail(record.id)
  assert.match(detail.transcriptText, /完整转写内容/)
  assert.match(detail.transcriptText, /start=10/)
})

test('uses the actual audio MIME extension and does not treat media 403 as whitelist', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'dingtalk-minutes-media-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const store = new LocalStore(directory)
  await store.init()
  let mediaStatus = 200
  const fetch = async url => {
    const value = String(url)
    if (value.endsWith('/v1.0/oauth2/accessToken')) return json({ accessToken: 'token', expireIn: 7200 })
    if (value.endsWith('/v1.0/dvi/device/audio/list')) return json({ result: [{ fileId: 'f1', fileName: 'voice.mp3', createTime: 1760000000000 }] })
    if (value.startsWith('https://api.dingtalk.com/v1.0/dvi/transcripts/summary')) return json({ result: { content: '' } })
    if (value.endsWith('/v1.0/minutes/smartdevice/aisummary')) return json({ state: 0, aiSummaryList: [] })
    if (value.endsWith('/v1.0/dvi/device/audio/download')) return json({ result: { url: 'https://example.com/audio' } })
    if (value === 'https://example.com/audio') return new Response(mediaStatus === 200 ? new Uint8Array([1, 2, 3]) : 'expired', {
      status: mediaStatus, headers: { 'content-type': mediaStatus === 200 ? 'audio/mpeg' : 'text/plain' },
    })
    throw new Error(`Unexpected ${value}`)
  }
  const engine = new SyncEngine(store, async () => ({ appKey: 'key', appSecret: 'secret', sn: 'SN-1' }), { fetch })
  await engine.run({})
  const record = Object.values(store.index.records)[0]
  assert.equal(record.audio.extension, 'mp3')
  assert.equal(record.audio.mime, 'audio/mpeg')

  record.audio = { state: 'pending' }
  mediaStatus = 403
  await engine.run({ full: true })
  const current = store.raw(record.id)
  assert.equal(current.audio.state, 'error')
  assert.equal(engine.capabilities.audioDownload, 'unknown')
  assert.match(current.syncError, /原始音频/)
})
