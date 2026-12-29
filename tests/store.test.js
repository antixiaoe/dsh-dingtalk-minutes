import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { idForFile, LocalStore } from '../lib/store.js'

async function fixture(t) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'dingtalk-minutes-store-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const store = new LocalStore(directory)
  await store.init()
  const remote = {
    fileId: 'file-001', title: '产品评审', startedAt: '2026-12-28T01:00:00.000Z',
    durationMs: 65000, sizeBytes: 1234, minutesId: 'minutes-1', sn: 'SN-1', raw: { fileId: 'file-001' },
  }
  await store.upsertRemote(remote)
  await store.setSync({ running: false })
  return { directory, store, remote, id: idForFile(remote.fileId) }
}

test('stores content, searches full text, and preserves local organization', async t => {
  const { store, remote, id } = await fixture(t)
  await store.writeTextKind(id, 'transcriptSummary', { text: '讨论了发布节奏与风险。' })
  await store.writeTextKind(id, 'summary', { text: '## 结论\n\n下周发布。', items: [{ title: '结论' }] })
  await store.writeTextKind(id, 'transcript', {
    text: '发言人1：下周发布。', segments: [{ speakerId: '发言人1', paragraph: '下周发布。', startTime: 1000 }],
  })
  await store.updateMetadata({ id, category: '产品会议', tags: ['发布', '评审'] })
  await store.setSync({ running: false })

  assert.equal(store.list({ query: '下周' }).total, 1)
  assert.equal(store.list({ category: '产品会议' }).total, 1)
  assert.equal(store.list({ month: '2026-12' }).total, 1)
  assert.equal(store.list({ query: '不存在' }).total, 0)

  await store.upsertRemote({ ...remote, title: '产品评审（更新）' })
  await store.setSync({ running: false })
  assert.equal(store.get(id).category, '产品会议')
  assert.deepEqual(store.get(id).tags, ['发布', '评审'])

  const detail = await store.detail(id)
  assert.match(detail.summaryText, /下周发布/)
  assert.match(detail.transcriptText, /发言人1/)
  assert.equal(detail.audioUrl, null)
  assert.equal(detail.localFiles.metadata.includes(id), true)
})

test('streams audio to disk and reloads a durable index', async t => {
  const { directory, store, id } = await fixture(t)
  await store.saveAudio(id, new Response(new Uint8Array([1, 2, 3, 4])), { extension: 'm4a', mime: 'audio/mp4' })
  await store.setSync({ running: false })
  assert.equal(store.counts().withAudio, 1)
  assert.deepEqual([...await readFile(store.audioFile(id).file)], [1, 2, 3, 4])

  const reopened = new LocalStore(directory)
  await reopened.init()
  assert.equal(reopened.get(id).title, '产品评审')
  assert.equal(reopened.get(id).hasAudio, true)
  assert.equal(await reopened.detail(id).then(record => record.audioUrl), `/dingtalk-minutes/audio/${encodeURIComponent(id)}`)
})

test('keeps stable content paths and serializes remote upserts with local edits', async t => {
  const { store, remote, id } = await fixture(t)
  await store.saveAudio(id, new Response(new Uint8Array([1, 2, 3])), { extension: 'mp3', mime: 'audio/mpeg' })
  await store.writeTextKind(id, 'summary', { text: '保留内容' })
  await store.setSync({ running: false })
  const before = await store.detail(id)

  await Promise.all([
    store.upsertRemote({ ...remote, startedAt: '2027-01-01T00:00:00.000Z', title: '跨月更新' }),
    store.updateMetadata({ id, category: '并发分类', tags: ['保留'] }),
  ])
  const after = await store.detail(id)
  assert.equal(after.category, '并发分类')
  assert.deepEqual(after.tags, ['保留'])
  assert.equal(after.localFiles.audio, before.localFiles.audio)
  assert.equal(after.summaryText, '保留内容')
  assert.deepEqual([...await readFile(after.localFiles.audio)], [1, 2, 3])
})

test('rejects special record ids and empty audio without changing object prototypes', async t => {
  const { store, id } = await fixture(t)
  assert.equal(store.get('__proto__'), null)
  await assert.rejects(store.updateMetadata({ id: '__proto__', category: '污染' }))
  assert.equal({}.category, undefined)
  await assert.rejects(store.saveAudio(id, new Response(new Uint8Array()), { extension: 'mp3' }))
  assert.equal(store.get(id).hasAudio, false)
})

test('filters local records by inclusive start and exclusive end timestamps', async t => {
  const { store, remote } = await fixture(t)
  await store.upsertRemote({ ...remote, fileId: 'file-old', startedAt: '2026-11-01T00:00:00.000Z' })
  await store.setSync({ running: false })
  const boundary = Date.parse('2026-12-20T00:00:00.000Z')
  assert.equal(store.list({ fromTimestamp: boundary }).total, 1)
  assert.equal(store.list({ toTimestamp: boundary }).total, 1)
  assert.equal(store.list({ fromTimestamp: boundary, toTimestamp: Date.parse('2026-12-29T00:00:00.000Z') }).total, 1)
})
