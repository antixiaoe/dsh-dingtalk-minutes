import assert from 'node:assert/strict'
import test from 'node:test'
import { buildSummaryPrompt, SUMMARY_SOURCE_CHUNK_SIZE, summarySourceChunk } from '../lib/summary-prompt.js'
import { launchSummarySession } from '../lib/summary-session.js'

test('reads every source chunk with explicit offsets and completion', () => {
  const source = { kind: '完整 ASR', text: '甲乙丙丁'.repeat(13000) }
  const chunks = []
  let offset = 0
  while (offset !== null) {
    const chunk = summarySourceChunk(source, offset)
    chunks.push(chunk)
    offset = chunk.nextOffset
  }
  assert.equal(chunks[0].text.length, SUMMARY_SOURCE_CHUNK_SIZE)
  assert.equal(chunks.at(-1).nextOffset, null)
  assert.equal(chunks.map(chunk => chunk.text).join(''), source.text)
  assert.equal(chunks.at(-1).totalCharacters, source.text.length)
  assert.throws(() => summarySourceChunk(source, -1), /无效总结读取位置/)
  assert.throws(() => summarySourceChunk(source, source.text.length + 1), /无效总结读取位置/)
})

test('does not split a UTF-16 surrogate pair between chunks', () => {
  const source = { kind: '完整 ASR', text: `${'甲'.repeat(SUMMARY_SOURCE_CHUNK_SIZE - 1)}😀尾部` }
  const first = summarySourceChunk(source)
  assert.equal(first.text.endsWith('甲'), true)
  assert.equal(first.nextOffset, SUMMARY_SOURCE_CHUNK_SIZE - 1)
  const second = summarySourceChunk(source, first.nextOffset)
  assert.equal(second.text, '😀尾部')
  assert.equal(second.nextOffset, null)
})

test('prompt identifies the job and requires tool-based source reading and saving', () => {
  const prompt = buildSummaryPrompt({ id: 'record-1', jobId: 'job-1', title: '合成会议' })
  assert.match(prompt, /recordId: "record-1"/)
  assert.match(prompt, /jobId: "job-1"/)
  assert.match(prompt, /read-summary-source/)
  assert.match(prompt, /save-summary/)
  assert.match(prompt, /不要使用 Web 搜索/)
  assert.doesNotMatch(prompt, /完整 ASR 正文/)
})

test('creates a new session without sessionId and submits the prompt', async () => {
  const calls = []
  const controller = {
    async create(request) { calls.push(['create', request]); return { sessionId: 'session-new' } },
    async prompt(request, signal) { calls.push(['prompt', request, signal]); return { accepted: true } },
  }
  const result = await launchSummarySession(controller, {
    workspaceId: 'workspace-dingtalk', prompt: '合成提示词', clientTimeZone: 'Asia/Shanghai',
  })
  assert.deepEqual(result, { sessionId: 'session-new', accepted: true })
  assert.deepEqual(calls[0], ['create', { workspaceId: 'workspace-dingtalk' }])
  assert.equal(calls[1][1].sessionId, 'session-new')
  assert.equal(calls[1][1].mode, 'queue')
  assert.deepEqual(calls[1][1].content, [{ type: 'text', text: '合成提示词' }])
  assert.equal(calls[1][1].clientTimeZone, 'Asia/Shanghai')
  assert.equal(calls[1][2] instanceof AbortSignal, true)
  assert.equal(calls[1][2].aborted, false)
  assert.equal(typeof calls[1][1].requestId, 'string')
})

test('supports string create results and rejects an unaccepted prompt', async () => {
  const accepted = await launchSummarySession({
    async create() { return 'session-string' },
    async prompt() { return { accepted: true } },
  }, { workspaceId: 'workspace-dingtalk', prompt: '提示词' })
  assert.equal(accepted.sessionId, 'session-string')

  await assert.rejects(launchSummarySession({
    async create() { return { sessionId: 'session-new' } },
    async prompt() { return { accepted: false } },
  }, { workspaceId: 'workspace-dingtalk', prompt: '提示词' }), /未被会话接受/)
  await assert.rejects(launchSummarySession({}, { workspaceId: 'workspace-dingtalk', prompt: '提示词' }), /不支持/)
  await assert.rejects(launchSummarySession({
    async create() { return {} }, async prompt() { throw new Error('不应提交') },
  }, { workspaceId: 'workspace-dingtalk', prompt: '提示词' }), /sessionId/)
})
