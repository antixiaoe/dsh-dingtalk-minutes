import assert from 'node:assert/strict'
import { access, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

test('bundle metadata and exported display resources are present', async () => {
  const manifest = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'))
  assert.equal(manifest.name, 'dsh-dingtalk-minutes')
  assert.equal(manifest.private, undefined)
  assert.equal(manifest.license, 'MIT')
  assert.equal(manifest.author, 'antixiaoe')
  assert.equal(manifest.repository.url, 'git+https://github.com/antixiaoe/dsh-dingtalk-minutes.git')
  const client = await readFile(path.join(root, 'client.js'), 'utf8')
  const host = await readFile(path.join(root, 'index.js'), 'utf8')
  assert.match(client, new RegExp(`const CURRENT_VERSION = '${manifest.version.replaceAll('.', '\\.')}'`))
  assert.match(host, new RegExp(`version: '${manifest.version.replaceAll('.', '\\.')}'`))
  assert.match(host, /generatedSummaryText: generatedSummary\.slice\(0, limit\)/)
  assert.match(host, /assertAgentArchiveAccess\(this\.config, args\.action\)/)
  assert.equal(manifest.engines.dsh, '^0.4.0-rc.1')
  assert.equal(manifest.peerDependencies['@deepseek-ai/cordis'], '^4.2.1')
  assert.equal(manifest.peerDependencies['@deepseek-ai/schemastery'], '^3.20.1')
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
  for (const field of ['preinstall', 'install', 'postinstall', 'prepare']) assert.equal(manifest.scripts[field], undefined)
  await access(path.join(root, 'cordis.patch.yml'))
  await access(path.join(root, 'index.js'))
  await access(path.join(root, 'client.js'))
  for (const language of ['zh', 'en']) {
    const locale = JSON.parse(await readFile(path.join(root, 'locale', `${language}.json`), 'utf8'))
    assert.equal(typeof locale.meta.title, 'string')
    assert.equal(typeof locale.meta.description, 'string')
    assert.equal(locale.meta.description.length > 80, true)
    assert.equal(typeof locale.meta.detail, 'string')
    await access(path.join(root, locale.meta.detail))
  }
  for (const file of ['LICENSE', 'SECURITY.md', 'PRIVACY.md', 'COMPATIBILITY.md', 'CHANGELOG.md', 'PUBLISHING.md', 'docs/preview.png']) {
    await access(path.join(root, file))
  }
  const screenshots = JSON.parse(await readFile(path.join(root, 'screenshots.json'), 'utf8'))
  assert.equal(Array.isArray(screenshots), true)
  assert.equal(screenshots.length >= 1 && screenshots.length <= 8, true)
  for (const screenshot of screenshots) await access(path.join(root, screenshot))
  const catalog = await readFile(path.join(root, 'market', 'antixiaoe__dsh-dingtalk-minutes.yml'), 'utf8')
  assert.match(catalog, /url: https:\/\/github\.com\/antixiaoe\/dsh-dingtalk-minutes/)
  assert.match(catalog, /category: voice/)
  assert.doesNotMatch(catalog, /OWNER\/REPO/)
  const marketGuide = await readFile(path.join(root, 'market', 'README.md'), 'utf8')
  assert.match(marketGuide, new RegExp(`v${manifest.version.replaceAll('.', '\\.')}`))
  const icon = await readFile(path.join(root, 'icon.svg'), 'utf8')
  assert.match(icon, /width="36" height="36" viewBox="0 0 36 36"/)
  assert.doesNotMatch(icon, /<(?:script|image|foreignObject|style)\b/)
  assert.equal((await stat(path.join(root, 'icon.svg'))).size < 256 * 1024, true)
})

test('client stays inside the host component model', async () => {
  const source = await readFile(path.join(root, 'client.js'), 'utf8')
  assert.match(source, /window\.__ModuleLoader__\.load/)
  assert.match(source, /name:\s*'main'/)
  assert.match(source, /name:\s*'sidebar\.panellist'/)
  assert.doesNotMatch(source, /@deepseek-ai\/dsh-client-ui-primitives/)
  assert.doesNotMatch(source, /document\.body|createPortal|<iframe|['"]iframe['"]/)
})

test('long duration formatting retains remaining seconds', async () => {
  const source = await readFile(path.join(root, 'client.js'), 'utf8')
  const start = source.indexOf('function formatLongDuration')
  const end = source.indexOf('function formatNumber', start)
  assert.ok(start >= 0 && end > start)
  const format = new Function('t', `${source.slice(start, end)}; return (value) => formatLongDuration(value, t);`)((key) => ({
    hoursShort: '小时', minutesUnit: '分钟', secondsShort: '秒',
  })[key])
  assert.equal(format(557000), '9 分钟 17 秒')
  assert.equal(format(3661000), '1 小时 1 分钟 1 秒')
  assert.equal(format(60000), '1 分钟')
  assert.equal(format(0), '0 秒')
})

test('markdown details render safe document elements instead of raw source', async () => {
  const source = await readFile(path.join(root, 'client.js'), 'utf8')
  const start = source.indexOf('function markdownInline')
  const end = source.indexOf('function formatLongDuration', start)
  const preview = new Function(`${source.slice(source.indexOf('function plainTextPreview'), start)}; return plainTextPreview;`)()
  const previewText = preview('# 合成标题\n\n**加粗** 文本\n- 第一项\n| --- | --- |')
  assert.equal(previewText.includes('#'), false)
  assert.equal(previewText.includes('**'), false)
  assert.equal(previewText.includes('|'), false)
  assert.ok(start >= 0 && end > start)
  const h = (type, props, ...children) => ({ type, props: props || {}, children })
  const MarkdownView = new Function('h', `${source.slice(start, end)}; return MarkdownView;`)(h)
  const tree = MarkdownView({ text: [
    '# 合成标题', '', '## 章节', '', '普通 **加粗** 文本', '', '- 第一项', '- 第二项', '',
    '> 合成引用', '', '| 事项 | 负责人 |', '| --- | --- |', '| 完成 | 甲 |', '',
    '![外部图片](https://example.com/private.png)', '', '[不安全链接](javascript:alert)',
  ].join('\n') })
  const nodes = []
  const visit = value => {
    if (Array.isArray(value)) return value.forEach(visit)
    if (!value || typeof value !== 'object') return
    nodes.push(value)
    visit(value.children)
  }
  visit(tree)
  for (const type of ['h1', 'h2', 'strong', 'ul', 'blockquote', 'table']) {
    assert.ok(nodes.some(node => node.type === type), `missing ${type}`)
  }
  assert.equal(nodes.some(node => node.type === 'img'), false)
  assert.equal(nodes.some(node => node.type === 'a' && /javascript:/i.test(node.props.href || '')), false)
  const inlineEnd = source.indexOf('function markdownTableCells', start)
  const markdownInline = new Function('h', `${source.slice(start, inlineEnd)}; return markdownInline;`)(h)
  const started = performance.now()
  const malformed = markdownInline('['.repeat(128000))
  assert.ok(performance.now() - started < 1000, 'malformed links must parse in linear time')
  assert.equal(malformed.join('').length, 128000)
  assert.doesNotMatch(source, /dangerouslySetInnerHTML/)
})

test('malformed Markdown link targets parse in linear time', async () => {
  const source = await readFile(path.join(root, 'client.js'), 'utf8')
  const inlineStart = source.indexOf('function markdownInline')
  const inlineEnd = source.indexOf('function markdownTableCells', inlineStart)
  const preview = new Function(`${source.slice(source.indexOf('function plainTextPreview'), inlineStart)}; return plainTextPreview;`)()
  const h = (type, props, ...children) => ({ type, props: props || {}, children })
  const markdownInline = new Function('h', `${source.slice(inlineStart, inlineEnd)}; return markdownInline;`)(h)
  const malformed = '[a](x'.repeat(32000)
  for (const [name, parse] of [['markdownInline', markdownInline], ['plainTextPreview', preview]]) {
    const started = performance.now()
    const rendered = parse(malformed)
    assert.ok(performance.now() - started < 1000, `${name} must not rescan every incomplete link suffix`)
    if (name === 'markdownInline') assert.equal(rendered.join('').length, malformed.length)
  }
})

test('overview duration uses compact clock text and local audio has an explicit duration', async () => {
  const source = await readFile(path.join(root, 'client.js'), 'utf8')
  assert.match(source, /\['statsDuration', props\.ready \? formatClockDuration\(analytics\.totalDurationMs\)/)
  assert.match(source, /\.dtm-stat-duration \{ font-size: 16px/)
  assert.match(source, /durationLabel\}: \$\{formatClockDuration\(props\.durationMs\)\}/)
  assert.match(source, /props\.sizeBytes <= 32 \* 1024 \* 1024/)
  assert.match(source, /className: 'dtm-version-badge'/)
  assert.match(source, /\{ id: 'chapters', label: t\('tabChapters'\), text: record\.chaptersText \}/)
  assert.match(source, /\['fileSummaryJson', files\.summaryJson\]/)
  assert.match(source, /`v\$\{CURRENT_VERSION\}`/)
  assert.match(source, /fetch\(props\.src, \{ credentials: 'same-origin', cache: 'no-store', signal: controller\.signal \}\)/)
})

test('reopening a record reveals its saved generated summary after session navigation', async () => {
  const source = await readFile(path.join(root, 'client.js'), 'utf8')
  const start = source.indexOf('function initialDetailTab')
  const end = source.indexOf('function DetailContent', start)
  assert.ok(start >= 0 && end > start)
  const initialDetailTab = new Function(`${source.slice(start, end)}; return initialDetailTab;`)()
  assert.equal(initialDetailTab({ hasGeneratedSummary: true, summaryJob: { state: 'ready' } }), 'generatedSummary')
  assert.equal(initialDetailTab({ hasGeneratedSummary: true, summaryJob: { state: 'error' } }), 'generatedSummary')
  assert.equal(initialDetailTab({ hasGeneratedSummary: true, summaryJob: { state: 'pending' } }), 'summary')
  assert.equal(initialDetailTab({ hasGeneratedSummary: false, summaryJob: { state: 'ready' } }), 'summary')
  assert.equal(initialDetailTab(null), 'summary')
  assert.match(source, /setActiveTab\(initialDetailTab\(record\)\)/)
})
