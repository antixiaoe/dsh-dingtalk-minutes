import assert from 'node:assert/strict'
import test from 'node:test'
import { formatDingTalkSummary } from '../lib/dingtalk-summary.js'

function syntheticDocument() {
  return {
    metainfo: {
      title: '合成需求复盘', subtitle: '验证结构化纪要排版', kicker: '合成会议',
      tags: ['合成', '测试'], minutesstarttime: 1798622960000,
      copyright: ['合成提示'], overview: [{ label: '议题数', value: '1' }, { label: '听记时长', value: '2 分钟' }],
      language: 'zh',
    },
    overview: '整体合成摘要。',
    menu: [{ sliceid: 'internal-menu-id', title: '议题一', summary: '议题一简述。', skillid: 'topicmeeting' }],
    sections: [{
      sliceid: 'internal-section-id', title: '议题一', startTime: 60000, endTime: 120000,
      summary: '这一章节只包含合成内容。',
      details: [
        { title: '业务目标', content: ['第一段合成正文。', '第二段合成正文。'] },
        { title: '技术方式', content: '合成技术说明。' },
      ],
    }],
    actions: [{ value: '完成合成待办', assignee: '负责人甲' }],
  }
}

test('formats structured DingTalk JSON as original-style minutes without technical fields', () => {
  const result = formatDingTalkSummary(JSON.stringify(syntheticDocument()))
  for (const expected of [
    '**合成会议**', '# 合成需求复盘', '验证结构化纪要排版', '【合成】 【测试】',
    '**议题数：** 1', '整体合成摘要。', '## 议题概览', '### 议题一',
    '## 🔍 议题一', '🕒 1:00 – 2:00', '### 业务目标', '第一段合成正文。',
    '### 技术方式', '## 待办事项', '- 完成合成待办（负责人：负责人甲）', '> 合成提示',
  ]) assert.ok(result.includes(expected), `missing ${expected}`)
  for (const excluded of ['metainfo', 'sliceid', 'skillid', 'minutesstarttime', 'internal-menu-id', 'internal-section-id', '"title"']) {
    assert.equal(result.includes(excluded), false, `retained ${excluded}`)
  }
})

test('parses a structured JSON prefix followed by legacy Markdown actions', () => {
  const document = syntheticDocument()
  document.metainfo.subtitle = '包含 } ] 和 \\" 符号的合成副标题'
  const input = `${JSON.stringify(document)}\n\n## 待办事项\n- 旧同步追加的合成待办`
  const result = formatDingTalkSummary(input)
  assert.match(result, /# 合成需求复盘/)
  assert.match(result, /包含 \} \] 和 \\" 符号的合成副标题/)
  assert.match(result, /## 待办事项\n- 旧同步追加的合成待办/)
  assert.doesNotMatch(result, /metainfo|sliceid|"title"/)
})

test('leaves ordinary Markdown, malformed JSON and unrecognized JSON unchanged', () => {
  for (const value of ['# 普通纪要\n\n正文。', '{ malformed', '{"foo":"bar"}', '']) {
    assert.equal(formatDingTalkSummary(value), value)
  }
})
