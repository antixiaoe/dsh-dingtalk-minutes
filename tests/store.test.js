import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { FIXED_CATEGORIES, idForFile, idForPersonalUuid, LocalStore } from '../lib/store.js'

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
  await store.updateMetadata({ id, category: '会议', tags: ['发布', '评审'] })
  await store.setSync({ running: false })

  assert.equal(store.list({ query: '下周' }).total, 1)
  assert.equal(store.list({ category: '会议' }).total, 1)
  assert.equal(store.list({ month: '2026-12' }).total, 1)
  assert.equal(store.list({ query: '不存在' }).total, 0)

  await store.upsertRemote({ ...remote, title: '产品评审（更新）' })
  await store.setSync({ running: false })
  assert.equal(store.get(id).category, '会议')
  assert.deepEqual(store.get(id).tags, ['发布', '评审'])

  const detail = await store.detail(id)
  assert.match(detail.summaryText, /下周发布/)
  assert.match(detail.transcriptText, /发言人1/)
  assert.equal(detail.audioUrl, null)
  assert.equal(detail.localFiles.metadata.includes(id), true)
})

test('renders legacy archived JSON summaries as readable minutes without rewriting the original file', async t => {
  const { directory, store, id } = await fixture(t)
  const original = `${JSON.stringify({
    metainfo: { title: '旧档案合成纪要', tags: ['旧档案'] },
    overview: '旧档案合成总览。',
    menu: [{ sliceid: 'legacy-id', title: '旧议题', summary: '旧议题简述。' }],
    sections: [{ title: '旧议题', summary: '旧议题正文。' }],
  })}\n\n## 待办事项\n- 旧同步追加待办`
  await store.writeTextKind(id, 'summary', { text: original })
  const detail = await store.detail(id)
  assert.match(detail.summaryText, /# 旧档案合成纪要/)
  assert.match(detail.summaryText, /旧议题正文/)
  assert.match(detail.summaryText, /旧同步追加待办/)
  assert.doesNotMatch(detail.summaryText, /metainfo|legacy-id/)
  assert.match(store.list().records[0].preview, /旧档案合成纪要/)
  assert.doesNotMatch(store.list().records[0].preview, /metainfo/)
  assert.equal(await readFile(path.join(directory, 'records', id, 'summary.md'), 'utf8'), original)
})

test('exposes archived chapter titles, times, keywords and actions in the detail view', async t => {
  const { store, id } = await fixture(t)
  await store.writeTextKind(id, 'summary', {
    text: '# 合成纪要',
    items: [
      { order: 1, uuid: 'private-chapter-id', title: '合成章节', summary: '合成章节摘要。', beginTime: 0, endTime: 557000, keywords: ['合成', '章节'] },
      { order: 2, title: '待办事项', summary: '不应重复显示这段聚合摘要', actions: [{ value: '完成合成行动', assignee: '负责人甲' }] },
    ],
  })
  const detail = await store.detail(id)
  assert.match(detail.chaptersText, /## 合成章节/)
  assert.match(detail.chaptersText, /🕒 0:00 – 9:17/)
  assert.match(detail.chaptersText, /关键词：合成、章节/)
  assert.match(detail.chaptersText, /## 待办事项\n\n- 完成合成行动（负责人：负责人甲）/)
  assert.doesNotMatch(detail.chaptersText, /private-chapter-id|不应重复显示/)
  assert.equal(detail.localFiles.summaryJson.endsWith('summary.json'), true)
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
    store.updateMetadata({ id, category: '访谈', tags: ['保留'] }),
  ])
  const after = await store.detail(id)
  assert.equal(after.category, '访谈')
  assert.deepEqual(after.tags, ['保留'])
  assert.equal(after.localFiles.audio, before.localFiles.audio)
  assert.equal(after.summaryText, '保留内容')
  assert.deepEqual([...await readFile(after.localFiles.audio)], [1, 2, 3])
})

test('stores searchable local notes while preserving the remote title and sync metadata', async t => {
  const { directory, store, remote, id } = await fixture(t)
  const updated = await store.updateMetadata({ id, note: '  产品   复盘\n  下周  ', tags: ['发布'] })
  assert.equal(updated.note, '产品 复盘 下周')
  assert.equal(updated.title, '产品评审')
  assert.equal(store.list({ query: '复盘' }).total, 1)

  const bounded = await store.updateMetadata({ id, note: 'x'.repeat(150) })
  assert.equal(bounded.note.length, 120)
  await store.updateMetadata({ id, note: '持久备注' })
  await store.upsertRemote({ ...remote, title: '产品评审（远端更新）' })
  assert.equal(store.get(id).note, '持久备注')
  assert.equal(store.get(id).title, '产品评审（远端更新）')
  assert.deepEqual(store.get(id).tags, ['发布'])

  const reopened = new LocalStore(directory)
  await reopened.init()
  const detail = await reopened.detail(id)
  assert.equal(detail.note, '持久备注')
  assert.equal(detail.title, '产品评审（远端更新）')
  assert.equal(reopened.list({ query: '持久备注' }).total, 1)
  await reopened.updateMetadata({ id, note: '   ' })
  assert.equal(reopened.get(id).note, '')
  assert.equal(reopened.list({ query: '持久备注' }).total, 0)
  assert.equal((await reopened.detail(id)).title, '产品评审（远端更新）')
})

test('enforces fixed categories while retaining legacy values until explicitly changed', async t => {
  const { store, id } = await fixture(t)
  assert.deepEqual(store.list().facets.fixedCategories, [...FIXED_CATEGORIES])
  await assert.rejects(store.updateMetadata({ id, category: '新自定义分类' }), /无效分类/)
  assert.equal(store.get(id).category, '未分类')

  store.raw(id).category = '旧自定义分类'
  await store.setSync({ running: false })
  assert.deepEqual(store.list().facets.categories, [...FIXED_CATEGORIES, '旧自定义分类'])
  assert.equal(store.list({ category: '旧自定义分类' }).total, 1)
  await store.updateMetadata({ id, category: '旧自定义分类', tags: ['保留'], note: '只改本地内容' })
  assert.equal(store.get(id).category, '旧自定义分类')
  await store.updateMetadata({ id, tags: ['部分更新'] })
  assert.equal(store.get(id).category, '旧自定义分类')
  await assert.rejects(store.updateMetadata({ id, category: '另一个自定义分类' }), /无效分类/)
  assert.equal(store.get(id).category, '旧自定义分类')
  await assert.rejects(store.updateMetadata({ id, category: '会议', note: 42 }), /无效备注/)
  assert.equal(store.get(id).category, '旧自定义分类')

  await store.updateMetadata({ id, category: '其他' })
  assert.equal(store.get(id).category, '其他')
  assert.deepEqual(store.list().facets.categories, [...FIXED_CATEGORIES])
})

test('rejects special record ids and empty audio without changing object prototypes', async t => {
  const { store, id } = await fixture(t)
  assert.equal(store.get('__proto__'), null)
  await assert.rejects(store.updateMetadata({ id: '__proto__', category: '污染' }))
  assert.equal({}.category, undefined)
  await assert.rejects(store.saveAudio(id, new Response(new Uint8Array()), { extension: 'mp3' }))
  assert.equal(store.get(id).hasAudio, false)
})

test('rejects an empty replacement without deleting existing audio or ready metadata', async t => {
  const { store, id } = await fixture(t)
  await store.saveAudio(id, new Response(new Uint8Array([1, 2, 3])), { extension: 'mp3', mime: 'audio/mpeg' })
  await assert.rejects(store.saveAudio(id, new Response(new Uint8Array()), { extension: 'mp3' }), /空文件/)
  const detail = await store.detail(id)
  assert.equal(detail.audioState, 'ready')
  assert.equal(detail.hasAudio, true)
  assert.deepEqual([...await readFile(detail.localFiles.audio)], [1, 2, 3])
})

test('rejects oversized and unterminated audio streams without replacing existing audio', async t => {
  const { store, id } = await fixture(t)
  await store.saveAudio(id, new Response(new Uint8Array([1, 2, 3])), { extension: 'mp3', mime: 'audio/mpeg' })
  const responses = [
    () => new Response(new Uint8Array(6), { headers: { 'content-length': '6' } }),
    () => new Response(new Uint8Array(6)),
    () => new Response(new ReadableStream({
      pull(controller) { controller.enqueue(new Uint8Array(3)) },
    })),
  ]
  for (const response of responses) {
    await assert.rejects(store.saveAudio(id, response(), { extension: 'mp3', maxBytes: 5 }), /大小上限/)
    const detail = await store.detail(id)
    assert.deepEqual([...await readFile(detail.localFiles.audio)], [1, 2, 3])
  }
})

test('keeps legacy ids stable and namespaces personal UUID identities', () => {
  assert.equal(idForFile('file-001'), idForFile('file-001'))
  assert.notEqual(idForPersonalUuid('u1'), idForFile('u1'))
  assert.match(idForPersonalUuid('u1'), /^personal-[a-f0-9]{24}$/)
  assert.notEqual(idForPersonalUuid('u1'), idForPersonalUuid('u2'))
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

function generatedInput(source, point = '下周三发布合成版本。') {
  return {
    coverage: { complete: true, charactersRead: source.length, notes: '' },
    executiveSummary: [{ point, evidenceIds: ['E1'] }],
    topics: [], decisions: [], actionItems: [], openQuestions: [], uncertainties: [],
    evidence: [{ id: 'E1', speaker: '主持人', timeRange: '未注明', quote: '下周三发布 1.2 版。' }],
  }
}

test('saves generated summary artifacts without overwriting the remote summary', async t => {
  const { directory, store, remote, id } = await fixture(t)
  await store.writeTextKind(id, 'summary', { text: '钉钉原始摘要：不要覆盖。' })
  await store.writeTextKind(id, 'transcriptSummary', { text: '转写概要：下周三发布 1.2 版。' })
  await store.writeTextKind(id, 'transcript', { text: '主持人：下周三发布 1.2 版。', segments: [] })
  assert.equal((await store.summarySource(id)).kind, '完整 ASR')
  await store.beginSummaryJob(id, 'job-one')
  const source = await store.summarySource(id, 'job-one')
  await store.saveGeneratedSummary(id, 'job-one', generatedInput(source.text))

  const detail = await store.detail(id)
  assert.equal(detail.hasGeneratedSummary, true)
  assert.equal(detail.summaryJob.state, 'ready')
  assert.equal(detail.summaryText, '钉钉原始摘要：不要覆盖。')
  assert.match(detail.generatedSummaryText, /AI 重新总结/)
  assert.equal(detail.visualSummaryUrl, `/dingtalk-minutes/visual-summary/${encodeURIComponent(id)}`)
  assert.match(await readFile(store.visualSummaryFile(id), 'utf8'), /^<svg/)
  assert.equal(JSON.parse(await readFile(detail.localFiles.aiSummaryJson, 'utf8')).source.kind, '完整 ASR')
  assert.equal(store.list({ query: '合成版本' }).total, 1)
  assert.equal(store.list().analytics.withGeneratedSummary, 1)
  await store.upsertRemote({ ...remote, title: '远端标题更新' })
  assert.equal(store.get(id).hasGeneratedSummary, true)

  const reopened = new LocalStore(directory)
  await reopened.init()
  assert.equal(reopened.list({ query: '合成版本' }).total, 1)
  assert.match((await reopened.detail(id)).generatedSummaryText, /AI 重新总结/)
  assert.equal(reopened.visualSummaryFile(id), store.visualSummaryFile(id))
})

test('rejects stale summary jobs and keeps the previous successful artifacts after failure', async t => {
  const { store, id } = await fixture(t)
  await store.writeTextKind(id, 'transcript', { text: '主持人：下周三发布 1.2 版。', segments: [] })
  await store.beginSummaryJob(id, 'job-one')
  const source = await store.summarySource(id, 'job-one')
  await store.saveGeneratedSummary(id, 'job-one', generatedInput(source.text))
  const before = await readFile(store.relativePaths(store.raw(id)).aiSummary, 'utf8')
  await assert.rejects(store.saveGeneratedSummary(id, 'job-one', generatedInput(source.text, '旧任务重复回存')), /已失效/)
  await assert.rejects(store.summarySource(id, 'job-one'), /已失效/)

  await store.beginSummaryJob(id, 'job-two')
  await store.cancelSummaryJob(id, 'job-two', '合成会话失败')
  assert.equal(store.get(id).summaryJob.state, 'error')
  assert.equal(store.get(id).hasGeneratedSummary, true)
  await assert.rejects(store.saveGeneratedSummary(id, 'job-two', generatedInput(source.text, '失败任务覆盖')), /已失效/)
  assert.equal(await readFile(store.relativePaths(store.raw(id)).aiSummary, 'utf8'), before)

  await store.beginSummaryJob(id, 'job-three')
  assert.equal(await store.cancelSummaryJob(id, 'job-two', '旧错误'), false)
  assert.equal(store.get(id).summaryJob.state, 'pending')
  await assert.rejects(store.saveGeneratedSummary(id, 'job-two', generatedInput(source.text, '旧任务覆盖')), /已失效/)
  assert.equal(store.get(id).summaryJob.state, 'pending')
})

test('validates evidence against the current source before changing job state', async t => {
  const { store, id } = await fixture(t)
  await store.writeTextKind(id, 'transcript', { text: '主持人：下周三发布 1.2 版。', segments: [] })
  await store.beginSummaryJob(id, 'job-invalid')
  const source = await store.summarySource(id, 'job-invalid')
  const invalid = generatedInput(source.text)
  invalid.evidence[0].quote = '不存在的引文'
  await assert.rejects(store.saveGeneratedSummary(id, 'job-invalid', invalid), /引文不在原始来源/)
  assert.equal(store.get(id).summaryJob.state, 'pending')
  assert.equal(store.get(id).hasGeneratedSummary, false)
})

test('computes analytics before pagination and keeps category counts independent of current category', async t => {
  const { store, remote, id } = await fixture(t)
  await store.writeTextKind(id, 'summary', { text: '发布摘要' })
  await store.updateMetadata({ id, category: '会议', tags: ['发布'] })
  await store.upsertRemote({
    ...remote, fileId: 'file-002', title: '客户访谈', startedAt: '2026-12-28T12:00:00.000Z', durationMs: 120000,
  })
  const secondId = idForFile('file-002')
  await store.updateMetadata({ id: secondId, category: '访谈', tags: ['客户'] })
  await store.upsertRemote({ ...remote, fileId: 'file-003', title: '十一月记录', startedAt: '2026-11-01T12:00:00.000Z' })

  const all = store.list({ limit: 1, month: '2026-12' })
  assert.equal(all.records.length, 1)
  assert.equal(all.total, 2)
  assert.equal(all.analytics.total, 2)
  assert.equal(all.analytics.withSummary, 1)
  assert.equal(all.analytics.totalDurationMs, 185000)
  assert.deepEqual(all.analytics.categoryCounts, { 会议: 1, 访谈: 1 })
  assert.equal(all.analytics.daily.reduce((sum, day) => sum + day.count, 0), 2)
  const filtered = store.list({ month: '2026-12', category: '会议' })
  assert.equal(filtered.analytics.total, 1)
  assert.deepEqual(filtered.analytics.categoryCounts, { 会议: 1, 访谈: 1 })
  assert.equal(store.list({ query: '发布', month: '2026-12' }).analytics.total, 1)
  const start = Date.parse('2026-12-28T00:00:00.000Z')
  const end = Date.parse('2026-12-29T00:00:00.000Z')
  assert.equal(store.list({ fromTimestamp: start, toTimestamp: end }).analytics.total, 2)
})
