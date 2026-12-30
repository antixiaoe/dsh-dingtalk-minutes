import assert from 'node:assert/strict'
import test from 'node:test'
import { assertAgentArchiveAccess, readSummarySource, saveSummaryResult, startRecordSummary } from '../lib/summary-host.js'

function serviceFixture(overrides = {}) {
  const calls = []
  const controller = {
    async create(request) { calls.push(['create', request]); return { sessionId: 'session-new' } },
    async prompt(request, signal) { assert.equal(signal instanceof AbortSignal, true); calls.push(['prompt', request]); return { accepted: true } },
  }
  const record = { id: 'record-one', title: '合成会议', summaryJob: { state: 'pending' } }
  const service = {}
  Object.assign(service, {
    async startSummary(request) {
      return startRecordSummary({
        controller: this.ctx.get('sessionController'), store: this.store, request, loadDetail: id => this.get(id),
      })
    },
    ctx: { get(name) { return name === 'sessionController' ? controller : null } },
    async get(id) { assert.equal(id, 'record-one'); return { ...record, summarySourceKind: '完整 ASR' } },
    store: {
      async summarySource(id, jobId) { calls.push(['source', id, jobId]); return { kind: '完整 ASR', text: '主持人：下周三发布 1.2 版。' } },
      async beginSummaryJob(id, jobId) { calls.push(['begin', id, jobId]); record.summaryJob.id = jobId; return record },
      async cancelSummaryJob(id, jobId, message) { calls.push(['cancel', id, jobId, message]); return record },
      get(id) { assert.equal(id, 'record-one'); return record },
      async saveGeneratedSummary(id, jobId, result) { calls.push(['save', id, jobId, result]); return { ...record, summaryJob: { state: 'ready' } } },
    },
  }, overrides)
  return { service, controller, calls, record }
}

test('Host starts a new DINGTALK session without placing meeting content in the initial prompt', async () => {
  const { service, calls } = serviceFixture()
  const result = await service.startSummary({ id: 'record-one', workspaceId: 'workspace-dingtalk', clientTimeZone: 'Asia/Shanghai' })
  assert.equal(result.sessionId, 'session-new')
  assert.equal(result.accepted, true)
  const begin = calls.find(call => call[0] === 'begin')
  const create = calls.find(call => call[0] === 'create')
  const prompt = calls.find(call => call[0] === 'prompt')
  assert.deepEqual(create[1], { workspaceId: 'workspace-dingtalk' })
  assert.equal(prompt[1].sessionId, 'session-new')
  assert.equal(prompt[1].content[0].text.includes('record-one'), true)
  assert.equal(prompt[1].content[0].text.includes(begin[2]), true)
  assert.equal(prompt[1].content[0].text.includes('下周三发布'), false)
  assert.equal(calls.some(call => call[0] === 'cancel'), false)
})

test('Host marks only the matching job as failed when session creation or prompt fails', async () => {
  const { service, calls } = serviceFixture()
  service.ctx.get = () => ({
    async create() { return { sessionId: 'session-created' } },
    async prompt() { throw new Error('合成提交失败') },
  })
  await assert.rejects(service.startSummary({ id: 'record-one', workspaceId: 'workspace-dingtalk' }), /合成提交失败/)
  const begin = calls.find(call => call[0] === 'begin')
  const cancel = calls.find(call => call[0] === 'cancel')
  assert.equal(cancel[1], 'record-one')
  assert.equal(cancel[2], begin[2])
  assert.equal(cancel[3], '合成提交失败')
})

test('Host disables only summary sessions when the DSH capability is absent', async () => {
  const { service, calls } = serviceFixture()
  service.ctx.get = () => null
  await assert.rejects(service.startSummary({ id: 'record-one', workspaceId: 'workspace-dingtalk' }), /不支持重新总结/)
  assert.equal(calls.some(call => call[0] === 'begin'), false)
  await assert.rejects(service.startSummary({ id: 'record-one', workspaceId: '' }), /请选择 DINGTALK 工作区/)
})

test('Agent full-archive reads and mutations require an explicit administrator opt-in', () => {
  for (const action of ['sync', 'search', 'get', 'organize']) {
    assert.throws(() => assertAgentArchiveAccess({}, action), /allowAgentArchiveAccess/)
    assert.throws(() => assertAgentArchiveAccess({ allowAgentArchiveAccess: false }, action), /allowAgentArchiveAccess/)
    assert.doesNotThrow(() => assertAgentArchiveAccess({ allowAgentArchiveAccess: true }, action))
  }
  for (const action of ['status', 'read-summary-source', 'save-summary']) {
    assert.doesNotThrow(() => assertAgentArchiveAccess({}, action))
  }
})

test('Agent summary actions require a current job and use bounded chunks and structured save input', async () => {
  const { service, calls } = serviceFixture()
  await assert.rejects(readSummarySource(service.store, { id: 'record-one', offset: 0 }), /jobId/)
  const chunk = await readSummarySource(service.store, { id: 'record-one', jobId: 'job-current', offset: 0 })
  assert.equal(chunk.nextOffset, null)
  assert.equal(chunk.text, '主持人：下周三发布 1.2 版。')
  const saved = await saveSummaryResult(service.store, { id: 'record-one', jobId: 'job-current', result: '{"synthetic":true}' })
  assert.equal(saved.summaryJob.state, 'ready')
  const save = calls.find(call => call[0] === 'save')
  assert.equal(save[2], 'job-current')
  assert.equal(save[3], '{"synthetic":true}')
})
