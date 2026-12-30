const HANDLED_ROOT_KEYS = new Set(['metainfo', 'overview', 'menu', 'copyright'])
const TITLE_KEYS = ['title', 'topic', 'name']
const SUMMARY_KEYS = ['summary', 'description', 'overview']
const CONTENT_KEYS = new Set(['content', 'text', 'value', 'paragraph', 'paragraphs', 'details', 'children', 'items', 'sections', 'slices', 'slicelist', 'minutes'])
const ACTION_KEYS = new Set(['actions', 'actionitems', 'todos', 'todolist', 'tingwuactions', 'tasks'])
const TIME_KEYS = new Set(['starttime', 'begintime', 'endtime', 'startat', 'endat', 'minutesstarttime'])
const TECHNICAL_KEYS = new Set([
  'id', 'uuid', 'sliceid', 'skillid', 'taskid', 'minutesid', 'biztype', 'language',
  'type', 'schema', 'version', 'status', 'order', 'index', 'offset', 'cursor',
])
const LABELS = {
  assignee: '负责人', owner: '负责人', deadline: '截止时间', decision: '决策',
  conclusion: '结论', question: '待确认问题', questions: '待确认问题',
}

function normalizedKey(value) {
  return String(value || '').toLowerCase().replace(/[_-]/g, '')
}

function inlineText(value) {
  return typeof value === 'string' || typeof value === 'number'
    ? String(value).replace(/\s+/g, ' ').trim()
    : ''
}

function bodyText(value) {
  return typeof value === 'string' || typeof value === 'number'
    ? String(value).replace(/\r\n?/g, '\n').trim()
    : ''
}

function directText(object, keys) {
  for (const key of keys) {
    const value = bodyText(object?.[key])
    if (value) return value
  }
  return ''
}

function parseDocument(value) {
  if (typeof value !== 'string') return null
  const source = value.trim()
  if (!source.startsWith('{')) return null
  let depth = 0
  let inString = false
  let escaped = false
  let end = -1
  for (let index = 0; index < source.length; index += 1) {
    const character = source[index]
    if (inString) {
      if (escaped) escaped = false
      else if (character === '\\') escaped = true
      else if (character === '"') inString = false
      continue
    }
    if (character === '"') inString = true
    else if (character === '{' || character === '[') depth += 1
    else if (character === '}' || character === ']') {
      depth -= 1
      if (depth === 0) {
        end = index
        break
      }
      if (depth < 0) return null
    }
  }
  if (end < 0) return null
  try {
    const parsed = JSON.parse(source.slice(0, end + 1))
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    const recognized = parsed.metainfo && typeof parsed.metainfo === 'object'
      || Array.isArray(parsed.menu) && (parsed.overview || parsed.metainfo)
    if (!recognized) return null
    return { document: parsed, trailing: source.slice(end + 1).trim() }
  } catch {
    return null
  }
}

function clockText(value) {
  const supplied = inlineText(value)
  if (!supplied) return ''
  if (!/^-?\d+(?:\.\d+)?$/.test(supplied)) return supplied
  const number = Number(supplied)
  if (!Number.isFinite(number) || number < 0) return ''
  const seconds = Math.round(number / 1000)
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainder = String(seconds % 60).padStart(2, '0')
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${remainder}`
    : `${minutes}:${remainder}`
}

function timeRange(value) {
  const start = value?.startTime ?? value?.beginTime ?? value?.starttime ?? value?.startAt
  const end = value?.endTime ?? value?.endtime ?? value?.endAt
  const startText = clockText(start)
  const endText = clockText(end)
  if (startText && endText) return `${startText} – ${endText}`
  return startText || endText
}

function createWriter() {
  const lines = []
  let nodes = 0
  const paragraph = value => {
    const content = bodyText(value)
    if (content) lines.push(content, '')
  }
  const heading = (level, value, prefix = '') => {
    const content = inlineText(value)
    if (content) lines.push(`${'#'.repeat(Math.max(1, Math.min(6, level)))} ${prefix}${content}`, '')
  }
  const bullet = value => {
    const content = inlineText(value)
    if (content) lines.push(`- ${content}`)
  }
  const finishList = () => {
    if (lines.at(-1)?.startsWith('- ')) lines.push('')
  }
  const budget = () => {
    nodes += 1
    return nodes <= 5000
  }
  return { lines, paragraph, heading, bullet, finishList, budget }
}

function renderContent(value, level, writer, depth = 0) {
  if (depth > 12 || !writer.budget()) return
  const text = bodyText(value)
  if (text) {
    writer.paragraph(text)
    return
  }
  if (Array.isArray(value)) {
    for (const item of value) renderContent(item, level, writer, depth + 1)
    return
  }
  if (!value || typeof value !== 'object') return

  const label = inlineText(value.label)
  const labelledValue = bodyText(value.value)
  if (label && labelledValue) {
    writer.paragraph(`**${label}：** ${labelledValue}`)
    return
  }

  const title = directText(value, TITLE_KEYS)
  const summary = directText(value, SUMMARY_KEYS)
  if (title) writer.heading(level, title)
  const range = timeRange(value)
  if (range) writer.paragraph(`🕒 ${range}`)
  if (summary) writer.paragraph(summary)

  for (const [key, child] of Object.entries(value)) {
    const normalized = normalizedKey(key)
    if (TITLE_KEYS.includes(key) || SUMMARY_KEYS.includes(key) || TIME_KEYS.has(normalized) || TECHNICAL_KEYS.has(normalized)) continue
    if (ACTION_KEYS.has(normalized)) {
      renderActions(child, level, writer, depth + 1)
      continue
    }
    const childText = bodyText(child)
    if (childText) {
      if (CONTENT_KEYS.has(normalized)) writer.paragraph(childText)
      else {
        const childLabel = LABELS[normalized] || (/^[㐀-鿿]/.test(key) ? key : '')
        writer.paragraph(childLabel ? `**${childLabel}：** ${inlineText(childText)}` : childText)
      }
      continue
    }
    if (child && typeof child === 'object') {
      const titleLevel = title ? level + 1 : level
      renderContent(child, titleLevel, writer, depth + 1)
    }
  }
}

function renderActions(value, level, writer, depth = 0) {
  if (depth > 12 || !writer.budget()) return
  if (Array.isArray(value)) {
    for (const item of value) renderActions(item, level, writer, depth + 1)
    return
  }
  const text = inlineText(value)
  if (text) {
    writer.bullet(text)
    return
  }
  if (!value || typeof value !== 'object') return
  const action = directText(value, ['value', 'content', 'title', 'summary', 'text'])
  const assignee = directText(value, ['assignee', 'owner'])
  const deadline = directText(value, ['deadline', 'dueTime', 'dueDate'])
  if (action) {
    writer.bullet(`${action}${assignee ? `（负责人：${inlineText(assignee)}）` : ''}${deadline ? `（截止：${inlineText(deadline)}）` : ''}`)
  }
  for (const [key, child] of Object.entries(value)) {
    if (ACTION_KEYS.has(normalizedKey(key)) && child !== value) renderActions(child, level, writer, depth + 1)
  }
}

function renderRootSections(value, writer) {
  if (Array.isArray(value)) {
    for (const item of value) {
      if (item && typeof item === 'object' && directText(item, TITLE_KEYS)) {
        writer.heading(2, directText(item, TITLE_KEYS), '🔍 ')
        const range = timeRange(item)
        if (range) writer.paragraph(`🕒 ${range}`)
        const summary = directText(item, SUMMARY_KEYS)
        if (summary) writer.paragraph(summary)
        for (const [key, child] of Object.entries(item)) {
          const normalized = normalizedKey(key)
          if (TITLE_KEYS.includes(key) || SUMMARY_KEYS.includes(key) || TIME_KEYS.has(normalized) || TECHNICAL_KEYS.has(normalized)) continue
          if (ACTION_KEYS.has(normalized)) renderActions(child, 3, writer)
          else renderContent(child, 3, writer)
        }
      } else {
        renderContent(item, 2, writer)
      }
    }
    return
  }
  renderContent(value, 2, writer)
}

export function formatDingTalkSummary(value) {
  const parsed = parseDocument(value)
  if (!parsed) return typeof value === 'string' ? value : ''
  const { document, trailing } = parsed
  const writer = createWriter()
  const meta = document.metainfo && typeof document.metainfo === 'object' ? document.metainfo : {}
  const title = directText(meta, ['title']) || directText(document, ['title'])
  const subtitle = directText(meta, ['subtitle'])
  const kicker = directText(meta, ['kicker'])
  if (kicker) writer.paragraph(`**${inlineText(kicker)}**`)
  if (title) writer.heading(1, title)
  if (subtitle) writer.paragraph(subtitle)
  const tags = Array.isArray(meta.tags) ? meta.tags.map(inlineText).filter(Boolean) : []
  if (tags.length) writer.paragraph(tags.map(tag => `【${tag}】`).join(' '))
  if (Array.isArray(meta.overview)) {
    for (const item of meta.overview) {
      const label = inlineText(item?.label)
      const metric = inlineText(item?.value)
      if (label && metric) writer.paragraph(`**${label}：** ${metric}`)
    }
  }
  if (bodyText(document.overview)) writer.paragraph(document.overview)

  if (Array.isArray(document.menu) && document.menu.length) {
    writer.heading(2, '议题概览')
    for (const item of document.menu) {
      const itemTitle = directText(item, TITLE_KEYS)
      if (itemTitle) writer.heading(3, itemTitle)
      const summary = directText(item, SUMMARY_KEYS)
      if (summary) writer.paragraph(summary)
    }
  }

  for (const [key, child] of Object.entries(document)) {
    const normalized = normalizedKey(key)
    if (HANDLED_ROOT_KEYS.has(normalized) || TECHNICAL_KEYS.has(normalized)) continue
    if (ACTION_KEYS.has(normalized)) {
      writer.heading(2, '待办事项')
      renderActions(child, 2, writer)
      writer.finishList()
      continue
    }
    renderRootSections(child, writer)
  }

  if (trailing) writer.paragraph(trailing)

  const copyright = meta.copyright || document.copyright
  const notices = Array.isArray(copyright) ? copyright : [copyright]
  for (const notice of notices.map(inlineText).filter(Boolean)) writer.paragraph(`> ${notice}`)
  const result = writer.lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()
  return result || value
}
