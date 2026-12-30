import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createSummaryArtifacts,
  normalizeSummaryDocument,
  renderSummaryMarkdown,
  renderSummarySvg,
} from '../lib/summary-document.js'

const sourceText = '主持人：下周三发布 1.2 版。\n产品经理：李明负责更新文档，截止下周二。\n主持人：<预算> & 风险仍需确认。'

function input(overrides = {}) {
  return {
    coverage: { complete: true, charactersRead: sourceText.length, notes: '' },
    executiveSummary: [{ point: '确定下周三发布 1.2 版。', evidenceIds: ['E1'] }],
    topics: [{ title: '发布准备', summary: '文档需要在发布前更新。', evidenceIds: ['E1', 'E2'] }],
    decisions: [{ statement: '下周三发布 1.2 版', status: 'confirmed', conditions: '未说明', evidenceIds: ['E1'] }],
    actionItems: [{ task: '更新文档', owner: '李明', deadline: '下周二', dependencies: '无明确依赖', evidenceIds: ['E2'] }],
    openQuestions: [{ question: '预算与风险如何处理？', blocker: '未说明', evidenceIds: ['E3'] }],
    uncertainties: ['预算细节未说明。'],
    evidence: [
      { id: 'E1', speaker: '主持人', timeRange: '00:01', quote: '下周三发布 1.2 版。' },
      { id: 'E2', speaker: '产品经理', timeRange: '00:02', quote: '李明负责更新文档，截止下周二。' },
      { id: 'E3', speaker: '主持人', timeRange: '00:03', quote: '<预算> & 风险仍需确认。' },
    ],
    ...overrides,
  }
}

function context(overrides = {}) {
  return {
    sourceText,
    sourceKind: '完整 ASR',
    title: '合成发布评审',
    generatedAt: '2026-12-30T01:02:03.000Z',
    ...overrides,
  }
}

test('normalizes evidence-linked summaries and renders Markdown and self-contained SVG', () => {
  const artifacts = createSummaryArtifacts(JSON.stringify(input()), context())
  assert.equal(artifacts.document.source.kind, '完整 ASR')
  assert.equal(artifacts.document.source.characters, sourceText.length)
  assert.equal(artifacts.document.actionItems[0].owner, '李明')
  assert.match(artifacts.markdown, /AI 重新总结/)
  assert.match(artifacts.markdown, /&lt;预算&gt; &amp; 风险仍需确认/)
  assert.match(artifacts.svg, /&lt;预算&gt; &amp; 风险仍需确认/)
  assert.doesNotMatch(artifacts.svg, /<script|<foreignObject|https?:\/\/(?!www\.w3\.org)/i)
  assert.match(artifacts.svg, /<title id="title">/)
  assert.match(artifacts.svg, /<desc id="description">/)
  assert.equal(JSON.parse(artifacts.json).coverage.complete, true)
})

test('allows whitespace differences but rejects fabricated or non-contiguous quotes', () => {
  const value = input()
  value.evidence[0].quote = '下周三发布   1.2 版。'
  assert.equal(normalizeSummaryDocument(value, context()).evidence[0].quote, '下周三发布 1.2 版。')
  value.evidence[0].quote = '下周四发布 1.2 版。'
  assert.throws(() => normalizeSummaryDocument(value, context()), /引文不在原始来源/)
  value.evidence[0].quote = '下周三发布.*'
  assert.throws(() => normalizeSummaryDocument(value, context()), /引文不在原始来源/)
})

test('rejects broken references, duplicate evidence, missing conclusions and invalid decisions', () => {
  for (const [mutate, expected] of [
    [value => { value.executiveSummary[0].evidenceIds = ['missing'] }, /不存在的证据/],
    [value => { value.evidence[1].id = 'E1' }, /证据 ID 不能重复/],
    [value => { value.executiveSummary = [] }, /至少需要一条核心结论/],
    [value => { value.decisions[0].status = 'maybe' }, /status 无效/],
    [value => { value.topics[0].evidenceIds = [] }, /必须引用证据/],
  ]) {
    const value = input()
    mutate(value)
    assert.throws(() => normalizeSummaryDocument(value, context()), expected)
  }
})

test('uses actual source length and requires truthful complete coverage', () => {
  const mismatch = input()
  mismatch.coverage.charactersRead = sourceText.length - 1
  assert.throws(() => normalizeSummaryDocument(mismatch, context()), /完整覆盖声明/)
  const partial = input()
  partial.coverage = { complete: false, charactersRead: 10, notes: '只读取首段' }
  const document = normalizeSummaryDocument(partial, context())
  assert.equal(document.coverage.complete, false)
  assert.match(renderSummaryMarkdown(document), /覆盖：部分/)
  const excessive = input()
  excessive.coverage.charactersRead = sourceText.length + 1
  assert.throws(() => normalizeSummaryDocument(excessive, context()), /完整覆盖声明|超出来源范围/)
})

test('bounds model input and defaults unspecified owners and deadlines', () => {
  const value = input()
  value.actionItems[0].owner = ''
  value.actionItems[0].deadline = ''
  assert.equal(normalizeSummaryDocument(value, context()).actionItems[0].owner, '未说明')
  assert.equal(normalizeSummaryDocument(value, context()).actionItems[0].deadline, '未说明')
  assert.throws(() => normalizeSummaryDocument('{'.repeat(200001), context()), /JSON 超过/)
  const long = input()
  long.executiveSummary[0].point = 'x'.repeat(4001)
  assert.throws(() => normalizeSummaryDocument(long, context()), /超过 4000 字符/)
})

test('escapes all model text and wraps long titles inside the SVG header', () => {
  const value = input()
  value.executiveSummary[0].point = '<img src=x onerror=alert(1)> & 结论'
  const longTitle = '超长合成标题'.repeat(20)
  const svg = renderSummarySvg(normalizeSummaryDocument(value, context({ title: longTitle })))
  assert.doesNotMatch(svg, /<img src=x/)
  assert.match(svg, /&lt;img src=x onerror=alert\(1\)&gt; &amp; 结论/)
  assert.match(svg, /height="230"|y="230"/)
  assert.match(svg, /…<\/text>/)
})
