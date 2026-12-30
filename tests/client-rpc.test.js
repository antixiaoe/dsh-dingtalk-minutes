import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

test('dashboard Remote calls wrap named parameters in exactly one args field', async () => {
  let definition
  const window = { __ModuleLoader__: { load(value) { definition = value } } }
  const source = await readFile(path.join(root, 'client.js'), 'utf8')
  vm.runInNewContext(source, { window })

  const React = {
    createElement(type, props, ...children) { return { type, props: { ...props, children } } },
  }
  const plugin = definition.factory(name => {
    if (name === 'react') return React
    throw new Error(`Unexpected module ${name}`)
  })
  const registrations = []
  const calls = []
  const ctx = {
    effect(callback) { return callback() },
    locale: {
      register() { return () => {} },
      bind() { return key => key },
    },
    slots: {
      inject(_name, callback) { return callback() },
      register(definition, component) {
        registrations.push({ definition, component })
        return () => {}
      },
    },
    connection: {
      rpc: {
        async call(channel, endpoint, payload) {
          calls.push({ channel, endpoint, payload })
          return { ok: true, value: { accepted: true } }
        },
      },
    },
  }
  plugin.apply(ctx)
  const main = registrations.find(entry => entry.definition.name === 'main')
  assert.ok(main)
  const dashboard = main.component({})
  await dashboard.props.rpc('status', { request: {} })
  await dashboard.props.rpc('list', { request: { query: 'weekly', limit: 25 } })
  await dashboard.props.rpc('startLogin', {})
  await dashboard.props.rpc('loginStatus', {})
  await dashboard.props.rpc('cancelLogin', {})
  await dashboard.props.rpc('update', { request: { id: 'personal-test', category: '会议', tags: ['本地'], note: '卡片备注' } })
  await dashboard.props.rpc('startSummary', { request: { id: 'personal-test', workspaceId: 'workspace-dingtalk', clientTimeZone: 'Asia/Shanghai' } })
  await dashboard.props.rpc('cancelSummary', { request: { id: 'personal-test', jobId: 'job-test' } })

  assert.equal(calls.length, 8)
  assert.equal(calls[0].channel, '/api')
  assert.equal(calls[0].endpoint, 'dingtalkMinutes/status')
  assert.deepEqual(Object.keys(calls[0].payload), ['args'])
  assert.deepEqual(calls[0].payload.args.request, {})
  assert.equal(calls[1].endpoint, 'dingtalkMinutes/list')
  assert.deepEqual(Object.keys(calls[1].payload), ['args'])
  assert.equal(calls[1].payload.args.request.query, 'weekly')
  assert.equal(calls[1].payload.args.request.limit, 25)
  assert.equal(calls[2].endpoint, 'dingtalkMinutes/startLogin')
  assert.deepEqual(calls[2].payload.args, {})
  assert.equal(calls[3].endpoint, 'dingtalkMinutes/loginStatus')
  assert.equal(calls[4].endpoint, 'dingtalkMinutes/cancelLogin')
  assert.equal(calls[5].endpoint, 'dingtalkMinutes/update')
  assert.equal(JSON.stringify(calls[5].payload), JSON.stringify({
    args: { request: { id: 'personal-test', category: '会议', tags: ['本地'], note: '卡片备注' } },
  }))
  assert.equal(calls[6].endpoint, 'dingtalkMinutes/startSummary')
  assert.equal(JSON.stringify(calls[6].payload), JSON.stringify({
    args: { request: { id: 'personal-test', workspaceId: 'workspace-dingtalk', clientTimeZone: 'Asia/Shanghai' } },
  }))
  assert.equal(calls[7].endpoint, 'dingtalkMinutes/cancelSummary')
  assert.equal(JSON.stringify(calls[7].payload), JSON.stringify({
    args: { request: { id: 'personal-test', jobId: 'job-test' } },
  }))
})
