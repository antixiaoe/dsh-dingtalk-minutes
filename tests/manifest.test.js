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
  assert.equal(manifest.engines.dsh, '^0.3.0-rc.5 || ^0.4.0-rc.1')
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
