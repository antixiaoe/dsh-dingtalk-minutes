const PACKAGE = 'dsh-dingtalk-minutes'
const SERVICE = 'dingtalkMinutes'

function schema(type) {
  return {
    parse(value) {
      if (type === 'id' && (typeof value !== 'string' || value.length === 0)) {
        throw new TypeError('Expected a non-empty record id')
      }
      if (type === 'record' && (typeof value !== 'object' || value === null || Array.isArray(value))) {
        throw new TypeError('Expected a named request object')
      }
      return value
    },
  }
}

function resultCodec(method) {
  return {
    mode: 'strict',
    typeSymbol: `${PACKAGE}#${method}Result`,
    create: () => schema('json'),
    jsonSchema: {},
  }
}

function requestCodec(method, type = 'record') {
  return {
    mode: 'strict',
    typeSymbol: `${PACKAGE}#${method}Request`,
    create: () => schema(type),
    jsonSchema: type === 'id'
      ? { type: 'string', minLength: 1 }
      : { type: 'object', properties: {}, required: [], additionalProperties: true },
  }
}

function parameter(method, name, type) {
  return {
    name,
    wire: name,
    source: 'json',
    codec: requestCodec(`${method}Parameter`, type),
    strictCodec: requestCodec(`${method}StrictParameter`, type),
  }
}

function remoteMethod(method, parameters = []) {
  return {
    id: `${PACKAGE}#${SERVICE}/${method}`,
    service: SERVICE,
    namespace: SERVICE,
    method,
    implementation: method,
    description: `DingTalk minutes ${method} operation.`,
    invocation: { kind: 'direct' },
    parameters,
    result: resultCodec(method),
  }
}

const methods = ['status', 'list', 'get', 'sync', 'startLogin', 'loginStatus', 'cancelLogin', 'disconnect', 'update', 'startSummary', 'cancelSummary']

const invocations = [
  remoteMethod('status', [parameter('status', 'request')]),
  remoteMethod('list', [parameter('list', 'request')]),
  remoteMethod('get', [parameter('get', 'id', 'id')]),
  remoteMethod('sync', [parameter('sync', 'request')]),
  remoteMethod('startLogin'),
  remoteMethod('loginStatus'),
  remoteMethod('cancelLogin'),
  remoteMethod('disconnect'),
  remoteMethod('update', [parameter('update', 'request')]),
  remoteMethod('startSummary', [parameter('startSummary', 'request')]),
  remoteMethod('cancelSummary', [parameter('cancelSummary', 'request')]),
]

const members = methods.map(name => ({
  kind: 'method',
  name,
  signature: `${name}(...args: unknown[]): Promise<unknown> | unknown`,
  summary: `DingTalk minutes ${name}.`,
  jsDoc: '',
}))

/** Hand-written strict Host contribution; registered directly by index.js. */
export const TYPERT = {
  package: PACKAGE,
  face: 'host',
  schemas: [],
  invocations,
  model: {
    services: [{
      description: 'Local DingTalk recording archive and synchronization.',
      summary: 'Local DingTalk recording archive and synchronization.',
      tags: [],
      jsDoc: '',
      key: SERVICE,
      exportName: 'DingTalkMinutesService',
      members,
      types: [],
    }],
    events: [],
    objects: [],
  },
}
