import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { normalizePersonalMinute } from '../lib/personal.js'
import { LocalStore } from '../lib/store.js'
import { SyncEngine } from '../lib/sync.js'

const AUDIO_URL = 'https://mozi-conf-tingwu.oss-cn-beijing.aliyuncs.com/minutes/test.mp3?signature=secret'

function remote() {
  return normalizePersonalMinute({ uuid: 'u1', taskId: 't1', bizType: 2, title: '访谈', startTime: 1760000000000, durationMicros: 5000000 })
}

async function fixture(t, behavior = {}) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'dingtalk-minutes-personal-sync-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const store = new LocalStore(directory)
  await store.init()
  const calls = { audio: 0, transcript: 0, detail: 0, dispose: 0 }
  const client = {
    async listMinutes() { return { records: [remote()], truncated: false } },
    async detail() {
      calls.detail++
      if (behavior.detailError) throw new Error('detail unavailable')
      return {
        title: '访谈', summary: behavior.summary ?? '目标明确。', keywords: ['目标'],
        summaryItems: behavior.summaryItems,
        summaryComplete: behavior.summaryComplete ?? false,
        summaryError: behavior.summaryError,
        summaryFingerprint: behavior.summaryFingerprint ?? 'summary-v1',
        audioFingerprint: 'audio-v1', audioUrl: AUDIO_URL,
      }
    },
    async transcript() {
      calls.transcript++
      if (behavior.transcriptError) throw behavior.transcriptError
      return {
        segments: behavior.segments ?? [{ uuid: 'p1', paragraph: '完整转写内容', speaker: '发言人甲', startTime: 10, timeUnit: 'unknown' }],
        truncated: behavior.transcriptTruncated ?? false,
        error: behavior.transcriptPageError,
      }
    },
    async downloadAudio() {
      calls.audio++
      if (behavior.audioError) throw behavior.audioError === true ? new Error('audio unavailable') : behavior.audioError
      return {
        response: new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'audio/mpeg' } }),
        fingerprint: 'audio-v1',
      }
    },
    async dispose() { calls.dispose++ },
  }
  const engine = new SyncEngine(store, async () => ({ oauthToken: 'secret-token' }), { createClient: () => client })
  return { store, engine, calls, directory }
}

test('synchronizes personal MP3, transcript and AI summary without leaking signed URLs', async t => {
  const { store, engine, calls, directory } = await fixture(t)
  const first = await engine.run({})
  assert.equal(first.discovered, 1)
  assert.equal(first.added, 1)
  assert.equal(first.audioDownloaded, 1)
  assert.equal(first.transcripts, 1)
  assert.equal(first.summaries, 1)
  assert.equal(first.errors, 0)
  const record = Object.values(store.index.records)[0]
  assert.match(record.id, /^personal-/)
  assert.equal(record.audio.extension, 'mp3')
  assert.equal(record.audio.fingerprint, 'audio-v1')
  assert.deepEqual(record.speakers, ['发言人甲'])
  const detail = await store.detail(record.id)
  assert.match(detail.transcriptText, /完整转写内容/)
  assert.match(detail.summaryText, /目标明确/)

  const serialized = JSON.stringify(store.index) + await readFile(path.join(directory, 'records', record.id, 'metadata.json'), 'utf8')
  assert.doesNotMatch(serialized, /secret-token|signature=secret/)

  const second = await engine.run({})
  assert.equal(second.added, 0)
  assert.equal(second.audioDownloaded, 0)
  assert.equal(second.transcripts, 0)
  assert.equal(second.summaries, 0)
  assert.equal(calls.audio, 1)
  assert.equal(calls.dispose, 2)
})

test('retries pending transcript and audio independently on the next run', async t => {
  const state = { segments: [], audioError: true }
  const { store, engine } = await fixture(t, state)
  const first = await engine.run({})
  assert.equal(first.transcripts, 0)
  assert.equal(first.audioDownloaded, 0)
  assert.equal(first.summaries, 1)
  const record = Object.values(store.index.records)[0]
  assert.equal(record.transcript.state, 'pending')
  assert.equal(record.audio.state, 'error')

  state.segments = [{ uuid: 'p1', paragraph: '稍后的转写', speaker: '甲' }]
  state.audioError = false
  const second = await engine.run({})
  assert.equal(second.transcripts, 1)
  assert.equal(second.audioDownloaded, 1)
  const refreshed = store.raw(record.id)
  assert.equal(refreshed.transcript.state, 'ready')
  assert.equal(refreshed.audio.state, 'ready')
})

test('sanitizes a response-body timeout and retries audio on the next run', async t => {
  const state = { audioError: new DOMException('The operation was aborted due to timeout', 'TimeoutError') }
  const { store, engine } = await fixture(t, state)
  const first = await engine.run({})
  assert.equal(first.errors, 1)
  const record = Object.values(store.index.records)[0]
  assert.equal(record.audio.state, 'error')
  assert.equal(record.audio.error, '音频下载超时，请检查网络后重试')
  assert.doesNotMatch(record.syncError, /The operation|timeout/)

  state.audioError = false
  const second = await engine.run({})
  assert.equal(second.audioDownloaded, 1)
  assert.equal(store.raw(record.id).audio.state, 'ready')
  assert.equal(store.raw(record.id).audio.error, undefined)
})

test('preserves good local text and audio when a later detail refresh fails', async t => {
  const state = {}
  const { store, engine } = await fixture(t, state)
  await engine.run({})
  const record = Object.values(store.index.records)[0]
  state.detailError = true
  const result = await engine.run({})
  assert.equal(result.transcripts, 0)
  assert.equal(result.audioDownloaded, 0)
  const refreshed = store.raw(record.id)
  assert.equal(refreshed.summary.state, 'ready')
  assert.equal(refreshed.audio.state, 'ready')
  assert.match(refreshed.syncError, /AI 摘要/)
  const detail = await store.detail(record.id)
  assert.match(detail.summaryText, /目标明确/)
  assert.ok(detail.audioUrl)
})

test('does not overwrite a complete AI summary with a list fallback when the chapter query fails', async t => {
  const state = {
    summary: '完整章节纪要正文',
    summaryComplete: true,
    summaryFingerprint: 'full-summary-v1',
    summaryItems: [{ order: 1, title: '合成章节', summary: '完整章节纪要正文', beginTime: 0, endTime: 5000, keywords: [] }],
  }
  const { store, engine } = await fixture(t, state)
  await engine.run({})
  const record = Object.values(store.index.records)[0]
  state.summary = '列表简述'
  state.summaryComplete = false
  state.summaryFingerprint = 'list-fallback-v1'
  state.summaryItems = undefined
  state.summaryError = new Error('chapter query unavailable')
  const result = await engine.run({})
  assert.equal(result.summaries, 0)
  assert.equal(result.errors, 1)
  const refreshed = store.raw(record.id)
  assert.equal(refreshed.summary.state, 'ready')
  assert.match(refreshed.summary.error, /完整 AI 纪要读取失败/)
  const detail = await store.detail(record.id)
  assert.match(detail.summaryText, /完整章节纪要正文/)
  assert.doesNotMatch(detail.summaryText, /列表简述/)
  const structured = JSON.parse(await readFile(path.join(store.recordDir(record.id), 'summary.json'), 'utf8'))
  assert.equal(structured[0].title, '合成章节')
})

test('saves partial transcript pages as incomplete and clears the warning after a complete retry', async t => {
  const state = { transcriptPageError: new Error('later page unavailable') }
  const { store, engine } = await fixture(t, state)
  const first = await engine.run({})
  assert.equal(first.transcripts, 1)
  assert.equal(first.errors, 1)
  const record = Object.values(store.index.records)[0]
  assert.equal(record.transcript.state, 'ready')
  assert.match(record.transcript.error, /当前逐字稿不完整/)
  assert.match(record.syncError, /已保存 1 段已读取内容/)
  const partial = await store.detail(record.id)
  assert.match(partial.transcriptText, /完整转写内容/)

  state.transcriptPageError = null
  const second = await engine.run({})
  assert.equal(second.transcripts, 0)
  assert.equal(second.errors, 0)
  assert.equal(store.raw(record.id).transcript.state, 'ready')
  assert.equal(store.raw(record.id).transcript.error, null)
})

test('requires a personal session before creating a client', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'dingtalk-minutes-personal-auth-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const store = new LocalStore(directory)
  await store.init()
  const engine = new SyncEngine(store, async () => null, { createClient: () => assert.fail('must not create client') })
  await assert.rejects(engine.run({}), error => error.code === 'AUTH_REQUIRED')
})

test('rejects an expired personal session before creating a client', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'dingtalk-minutes-personal-expired-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const store = new LocalStore(directory)
  await store.init()
  const engine = new SyncEngine(store, async () => ({ oauthToken: 'expired', oauthTokenExpiresAt: Date.now() - 1 }), {
    createClient: () => assert.fail('must not create client'),
  })
  await assert.rejects(engine.run({}), error => error.code === 'AUTH_EXPIRED')
})
