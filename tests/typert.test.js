import assert from 'node:assert/strict'
import test from 'node:test'
import { TYPERT } from '../typert.js'

test('self-contained strict Remote descriptors cover every dashboard operation', () => {
  assert.equal(TYPERT.package, 'dsh-dingtalk-minutes')
  assert.equal(TYPERT.face, 'host')
  assert.deepEqual(TYPERT.invocations.map(item => item.method), ['status', 'list', 'get', 'sync', 'startLogin', 'loginStatus', 'cancelLogin', 'disconnect', 'update', 'startSummary', 'cancelSummary'])
  for (const descriptor of TYPERT.invocations) {
    assert.equal(descriptor.namespace, 'dingtalkMinutes')
    assert.equal(descriptor.result.mode, 'strict')
    assert.equal(typeof descriptor.result.create, 'function')
    assert.equal(descriptor.invocation.kind, 'direct')
    for (const parameter of descriptor.parameters) {
      assert.equal(parameter.codec.mode, 'strict')
      assert.equal(parameter.strictCodec.mode, 'strict')
    }
  }
  const get = TYPERT.invocations.find(item => item.method === 'get')
  assert.equal(get.parameters[0].codec.create().parse('a1-123'), 'a1-123')
  assert.throws(() => get.parameters[0].codec.create().parse(''))
  const list = TYPERT.invocations.find(item => item.method === 'list')
  assert.throws(() => list.parameters[0].codec.create().parse([]))
})
