const MAX_INPUT_CHARACTERS = 200000
const MAX_TEXT_CHARACTERS = 4000
const MAX_QUOTE_CHARACTERS = 1200
const STATUS_VALUES = new Set(['confirmed', 'conditional', 'rejected'])

function fail(message) {
  throw new Error(`无效总结结果：${message}`)
}

function text(value, name, { required = true, limit = MAX_TEXT_CHARACTERS } = {}) {
  if (typeof value !== 'string') {
    if (!required && value === undefined) return ''
    fail(`${name}必须是字符串`)
  }
  const normalized = value.replace(/\s+/g, ' ').trim()
  if (required && !normalized) fail(`${name}不能为空`)
  if (normalized.length > limit) fail(`${name}超过 ${limit} 字符`)
  return normalized
}

function array(value, name, maximum) {
  if (!Array.isArray(value)) fail(`${name}必须是数组`)
  if (value.length > maximum) fail(`${name}最多 ${maximum} 项`)
  return value
}

function evidenceIds(value, name) {
  return array(value, name, 20).map((id, index) => text(id, `${name}[${index}]`, { limit: 40 }))
}

function normalizeWhitespace(value) {
  return value.replace(/\s+/g, ' ').trim()
}

function validateEvidenceLinks(document) {
  const known = new Set(document.evidence.map(item => item.id))
  if (known.size !== document.evidence.length) fail('证据 ID 不能重复')
  const sections = [
    ...document.executiveSummary.map(item => item.evidenceIds),
    ...document.topics.map(item => item.evidenceIds),
    ...document.decisions.map(item => item.evidenceIds),
    ...document.actionItems.map(item => item.evidenceIds),
    ...document.openQuestions.map(item => item.evidenceIds),
  ]
  for (const ids of sections) {
    if (!ids.length) fail('核心结论、主题、决策、行动项和开放问题必须引用证据')
    for (const id of ids) if (!known.has(id)) fail(`引用了不存在的证据 ${id}`)
  }
}

export function parseSummaryInput(input) {
  if (typeof input !== 'string') {
    if (!input || typeof input !== 'object' || Array.isArray(input)) fail('必须是 JSON 字符串或对象')
    return input
  }
  if (input.length > MAX_INPUT_CHARACTERS) fail(`JSON 超过 ${MAX_INPUT_CHARACTERS} 字符`)
  try { return JSON.parse(input) } catch { fail('JSON 无法解析') }
}

export function normalizeSummaryDocument(input, { sourceText, sourceKind, title, generatedAt }) {
  const value = parseSummaryInput(input)
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('顶层必须是对象')
  if (typeof sourceText !== 'string' || !sourceText.trim()) throw new Error('该记录没有可用于总结的文本')
  const normalizedSource = normalizeWhitespace(sourceText)
  const evidence = array(value.evidence, 'evidence', 60).map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) fail(`evidence[${index}]必须是对象`)
    const quote = text(item.quote, `evidence[${index}].quote`, { limit: MAX_QUOTE_CHARACTERS })
    if (!normalizedSource.includes(normalizeWhitespace(quote))) fail(`evidence[${index}] 的引文不在原始来源中`)
    return {
      id: text(item.id, `evidence[${index}].id`, { limit: 40 }),
      speaker: text(item.speaker, `evidence[${index}].speaker`, { required: false, limit: 120 }) || '未注明',
      timeRange: text(item.timeRange, `evidence[${index}].timeRange`, { required: false, limit: 120 }) || '未注明',
      quote,
    }
  })
  if (!evidence.length) fail('至少需要一条证据')

  const document = {
    title: text(title, 'title', { limit: 300 }),
    generatedAt,
    source: { kind: sourceKind, characters: sourceText.length },
    coverage: {
      complete: value.coverage?.complete === true,
      charactersRead: Number.isSafeInteger(value.coverage?.charactersRead) ? value.coverage.charactersRead : 0,
      notes: text(value.coverage?.notes, 'coverage.notes', { required: false, limit: 1000 }),
    },
    executiveSummary: array(value.executiveSummary, 'executiveSummary', 5).map((item, index) => ({
      point: text(item?.point, `executiveSummary[${index}].point`),
      evidenceIds: evidenceIds(item?.evidenceIds, `executiveSummary[${index}].evidenceIds`),
    })),
    topics: array(value.topics, 'topics', 8).map((item, index) => ({
      title: text(item?.title, `topics[${index}].title`, { limit: 200 }),
      summary: text(item?.summary, `topics[${index}].summary`),
      evidenceIds: evidenceIds(item?.evidenceIds, `topics[${index}].evidenceIds`),
    })),
    decisions: array(value.decisions, 'decisions', 12).map((item, index) => {
      const status = text(item?.status, `decisions[${index}].status`, { limit: 30 })
      if (!STATUS_VALUES.has(status)) fail(`decisions[${index}].status 无效`)
      return {
        statement: text(item?.statement, `decisions[${index}].statement`),
        status,
        conditions: text(item?.conditions, `decisions[${index}].conditions`, { required: false }) || '未说明',
        evidenceIds: evidenceIds(item?.evidenceIds, `decisions[${index}].evidenceIds`),
      }
    }),
    actionItems: array(value.actionItems, 'actionItems', 20).map((item, index) => ({
      task: text(item?.task, `actionItems[${index}].task`),
      owner: text(item?.owner, `actionItems[${index}].owner`, { required: false, limit: 200 }) || '未说明',
      deadline: text(item?.deadline, `actionItems[${index}].deadline`, { required: false, limit: 200 }) || '未说明',
      dependencies: text(item?.dependencies, `actionItems[${index}].dependencies`, { required: false }) || '无明确依赖',
      evidenceIds: evidenceIds(item?.evidenceIds, `actionItems[${index}].evidenceIds`),
    })),
    openQuestions: array(value.openQuestions, 'openQuestions', 12).map((item, index) => ({
      question: text(item?.question, `openQuestions[${index}].question`),
      blocker: text(item?.blocker, `openQuestions[${index}].blocker`, { required: false }) || '未说明',
      evidenceIds: evidenceIds(item?.evidenceIds, `openQuestions[${index}].evidenceIds`),
    })),
    uncertainties: array(value.uncertainties, 'uncertainties', 12).map((item, index) => text(item, `uncertainties[${index}]`)),
    evidence,
  }
  if (document.coverage.complete && document.coverage.charactersRead !== sourceText.length) {
    fail('完整覆盖声明的 charactersRead 必须等于实际来源长度')
  }
  if (document.coverage.charactersRead < 0 || document.coverage.charactersRead > sourceText.length) {
    fail('charactersRead 超出来源范围')
  }
  if (!document.executiveSummary.length) fail('至少需要一条核心结论')
  validateEvidenceLinks(document)
  return document
}

function markdownText(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function tableText(value) {
  return markdownText(value).replaceAll('|', '\\|')
}

function ids(value) {
  return value.length ? `[${value.join(', ')}]` : ''
}

export function renderSummaryMarkdown(document) {
  const lines = [
    `# ${markdownText(document.title)} · AI 重新总结`, '',
    `> 来源：${document.source.kind}；来源长度：${document.source.characters} 字符；覆盖：${document.coverage.complete ? '完整' : '部分'}。`,
    `> 生成时间：${document.generatedAt}${document.coverage.notes ? `；${markdownText(document.coverage.notes)}` : ''}`, '',
    '## 核心结论', '',
  ]
  document.executiveSummary.forEach((item, index) => lines.push(`${index + 1}. ${markdownText(item.point)} ${ids(item.evidenceIds)}`))
  lines.push('', '## 讨论主题', '')
  for (const item of document.topics) lines.push(`### ${markdownText(item.title)}`, '', `${markdownText(item.summary)} ${ids(item.evidenceIds)}`, '')
  lines.push('## 决策', '')
  if (!document.decisions.length) lines.push('未识别到明确决策。')
  for (const item of document.decisions) lines.push(`- **${item.status}**：${markdownText(item.statement)}；条件/理由：${markdownText(item.conditions)} ${ids(item.evidenceIds)}`)
  lines.push('', '## 行动项', '', '| 事项 | 负责人 | 截止时间 | 依赖 | 证据 |', '| --- | --- | --- | --- | --- |')
  if (!document.actionItems.length) lines.push('| 未识别到明确行动项 | 未说明 | 未说明 | 未说明 | — |')
  for (const item of document.actionItems) lines.push(`| ${tableText(item.task)} | ${tableText(item.owner)} | ${tableText(item.deadline)} | ${tableText(item.dependencies)} | ${tableText(ids(item.evidenceIds))} |`)
  lines.push('', '## 待确认问题', '')
  if (!document.openQuestions.length) lines.push('无。')
  for (const item of document.openQuestions) lines.push(`- ${markdownText(item.question)}；阻碍：${markdownText(item.blocker)} ${ids(item.evidenceIds)}`)
  lines.push('', '## 不确定性', '')
  if (!document.uncertainties.length) lines.push('无。')
  for (const item of document.uncertainties) lines.push(`- ${markdownText(item)}`)
  lines.push('', '## 证据索引', '')
  for (const item of document.evidence) lines.push(`- **${markdownText(item.id)}** · ${markdownText(item.speaker)} · ${markdownText(item.timeRange)}：“${markdownText(item.quote)}”`)
  return `${lines.join('\n').trim()}\n`
}

function xml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;')
}

function wrapped(value, maximum) {
  const characters = Array.from(String(value))
  if (!characters.length) return ['']
  const lines = []
  for (let index = 0; index < characters.length; index += maximum) lines.push(characters.slice(index, index + maximum).join(''))
  return lines
}

export function renderSummarySvg(document) {
  const width = 1200
  const margin = 48
  const contentWidth = width - margin * 2
  const sections = []
  const addSection = (title, items, { fontSize = 18, lineHeight = 27, accent = '#2f6fed' } = {}) => {
    const rendered = items.map(item => ({ ...item, lines: wrapped(item.text, fontSize <= 15 ? 76 : 58) }))
    const height = 66 + rendered.reduce((total, item) => total + item.lines.length * lineHeight + (item.gap ?? 18), 0) + 20
    sections.push({ title, items: rendered, height, fontSize, lineHeight, accent })
  }
  addSection('核心结论', document.executiveSummary.map((item, index) => ({ text: `${index + 1}. ${item.point} ${ids(item.evidenceIds)}` })))
  if (document.topics.length) addSection('讨论主题', document.topics.map(item => ({ text: `${item.title}｜${item.summary} ${ids(item.evidenceIds)}` })))
  addSection('明确决策', document.decisions.length ? document.decisions.map(item => ({ text: `• ${item.statement}｜${item.status}｜${item.conditions} ${ids(item.evidenceIds)}` })) : [{ text: '未识别到明确决策。' }], { accent: '#18865b' })
  addSection('行动项', document.actionItems.length ? document.actionItems.map(item => ({ text: `• ${item.task}｜负责人：${item.owner}｜截止：${item.deadline}｜依赖：${item.dependencies} ${ids(item.evidenceIds)}` })) : [{ text: '未识别到明确行动项。' }], { accent: '#b06b13' })
  if (document.openQuestions.length) addSection('待确认问题', document.openQuestions.map(item => ({ text: `• ${item.question}｜阻碍：${item.blocker} ${ids(item.evidenceIds)}` })), { accent: '#8457c8' })
  if (document.uncertainties.length) addSection('不确定性', document.uncertainties.map(item => ({ text: `• ${item}` })), { accent: '#9a5a64' })
  addSection('证据索引（节选）', document.evidence.slice(0, 10).map(item => ({ text: `${item.id} · ${item.speaker} · ${item.timeRange}：“${item.quote}”`, gap: 14 })), { fontSize: 14, lineHeight: 22, accent: '#6b7280' })

  const allTitleLines = wrapped(document.title, 30)
  const titleLines = allTitleLines.slice(0, 2)
  if (allTitleLines.length > titleLines.length) titleLines[1] = `${Array.from(titleLines[1]).slice(0, -1).join('')}…`
  const headerHeight = 190 + (titleLines.length - 1) * 40
  const footerHeight = 56
  const height = headerHeight + sections.reduce((total, section) => total + section.height + 20, 0) + footerHeight
  const output = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title description">`,
    `<title id="title">${xml(document.title)} · AI 图文总结</title>`,
    `<desc id="description">根据${xml(document.source.kind)}生成的会议结论、决策、行动项、待确认问题和证据索引。</desc>`,
    `<rect width="${width}" height="${height}" fill="#f4f5f2"/>`,
    `<rect x="0" y="0" width="${width}" height="10" fill="#2f6fed"/>`,
  ]
  titleLines.forEach((line, index) => output.push(
    `<text x="${margin}" y="${70 + index * 40}" fill="#111827" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,PingFang SC,Microsoft YaHei,sans-serif" font-size="34" font-weight="700">${xml(line)}</text>`
  ))
  const metadataY = 108 + (titleLines.length - 1) * 40
  output.push(
    `<text x="${margin}" y="${metadataY}" fill="#5d6470" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,PingFang SC,Microsoft YaHei,sans-serif" font-size="17">AI 图文总结 · ${xml(document.source.kind)} · ${document.coverage.complete ? '完整覆盖' : '部分覆盖'}</text>`,
    `<text x="${margin}" y="${metadataY + 32}" fill="#7a8190" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,PingFang SC,Microsoft YaHei,sans-serif" font-size="14">${xml(document.generatedAt)} · ${document.source.characters} 字符来源</text>`,
  )
  let y = headerHeight
  for (const section of sections) {
    output.push(`<rect x="${margin}" y="${y}" width="${contentWidth}" height="${section.height}" rx="18" fill="#ffffff" stroke="#e1e4e8"/>`)
    output.push(`<rect x="${margin}" y="${y}" width="6" height="${section.height}" rx="3" fill="${section.accent}"/>`)
    output.push(`<text x="${margin + 28}" y="${y + 38}" fill="#20242c" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,PingFang SC,Microsoft YaHei,sans-serif" font-size="22" font-weight="650">${xml(section.title)}</text>`)
    let lineY = y + 72
    for (const item of section.items) {
      for (const line of item.lines) {
        output.push(`<text x="${margin + 28}" y="${lineY}" fill="#414752" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,PingFang SC,Microsoft YaHei,sans-serif" font-size="${section.fontSize}">${xml(line)}</text>`)
        lineY += section.lineHeight
      }
      lineY += item.gap ?? 18
    }
    y += section.height + 20
  }
  output.push(`<text x="${margin}" y="${height - 24}" fill="#838894" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,PingFang SC,Microsoft YaHei,sans-serif" font-size="13">仅依据已读取来源生成；负责人、日期与结论未明确时保持“未说明”。</text>`)
  output.push('</svg>')
  return output.join('\n')
}

export function createSummaryArtifacts(input, context) {
  const document = normalizeSummaryDocument(input, context)
  return {
    document,
    json: `${JSON.stringify(document, null, 2)}\n`,
    markdown: renderSummaryMarkdown(document),
    svg: renderSummarySvg(document),
  }
}
