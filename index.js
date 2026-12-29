import { Service } from '@deepseek-ai/cordis'
import Schema from '@deepseek-ai/schemastery'
import { defineTool } from '@deepseek-ai/dsh-tools'
import { Remote, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import { stat } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { audioResponse } from './lib/audio.js'
import { DingTalkClient } from './lib/dingtalk.js'
import { LocalStore } from './lib/store.js'
import { SyncEngine } from './lib/sync.js'
import { TYPERT } from './typert.js'

const CONNECTION_REFS = {
  appKey: 'DINGTALK_APP_KEY',
  appSecret: 'DINGTALK_APP_SECRET',
  sn: 'DINGTALK_A1_SN',
  unionId: 'DINGTALK_UNION_ID',
}

function resolveDataDir(configured) {
  if (configured?.trim()) {
    const value = configured.trim()
    if (value === '~' || value.startsWith('~/')) return path.join(os.homedir(), value.slice(2))
    return path.resolve(value)
  }
  return path.join(os.homedir(), '.dsh', 'dingtalk-minutes')
}

function maskSn(value) {
  const text = String(value || '')
  if (!text) return ''
  if (text.length <= 4) return '••••'
  return `${text.slice(0, 4)}…${text.slice(-2)}`
}

function exposeRemote(serviceClass, method) {
  let initializer
  Remote(serviceClass.prototype[method], {
    private: false, static: false, name: method,
    addInitializer(callback) { initializer = callback },
  })
  if (!initializer) throw new Error(`无法注册 Remote 方法 ${method}`)
  initializer.call(Object.create(serviceClass.prototype))
}

function boundedDetail(record) {
  if (!record) return null
  const limit = 16000
  const transcript = record.transcriptText || ''
  const summary = record.summaryText || ''
  const transcriptSummary = record.transcriptSummaryText || ''
  return {
    ...record,
    transcriptText: transcript.slice(0, limit),
    transcriptSummaryText: transcriptSummary.slice(0, limit),
    summaryText: summary.slice(0, limit),
    truncated: transcript.length > limit || summary.length > limit || transcriptSummary.length > limit,
  }
}

export default class DingTalkMinutesService extends TypertRemoteService {
  static inject = ['credentials', 'tools', 'webServer', 'typert']

  static Config = Schema.object({
    dataDir: Schema.string().default('').description('Local directory for audio, Markdown, JSON, and the search index.'),
    autoSync: Schema.boolean().default(true).description('Synchronize periodically while Harness is running.'),
    pollIntervalMinutes: Schema.number().min(1).max(1440).default(5),
    initialLookbackDays: Schema.number().min(1).max(3650).default(90),
    requestTimeoutMs: Schema.number().min(1000).max(120000).default(20000),
    audioUrlTemplate: Schema.string().default('').description('Optional authorized HTTPS URL template containing {fileId}; normally leave blank.'),
  })

  constructor(ctx, config) {
    super(ctx, 'dingtalkMinutes')
    this.config = config
    this.dataDir = resolveDataDir(config.dataDir)
    this.store = new LocalStore(this.dataDir)
    this.syncEngine = new SyncEngine(this.store, () => this.connection(), {
      initialLookbackDays: config.initialLookbackDays,
      timeoutMs: config.requestTimeoutMs,
      audioUrlTemplate: config.audioUrlTemplate,
    })
  }

  async [Service.init]() {
    await this.store.init()
    this.ctx.effect(() => this.ctx.typert.register(TYPERT), 'dingtalk-minutes: strict Remote descriptors')
    this.ctx.effect(() => this.ctx.webServer.register({
      kind: 'prefix', path: '/dingtalk-minutes/audio', auth: 'required',
      resource: async request => {
        const url = new URL(request.url)
        const prefix = '/dingtalk-minutes/audio/'
        if (!url.pathname.startsWith(prefix)) return new Response('Not found', { status: 404 })
        let id
        try { id = decodeURIComponent(url.pathname.slice(prefix.length)) } catch { return new Response('Bad request', { status: 400 }) }
        const audio = this.store.audioFile(id)
        if (!audio) return new Response('Not found', { status: 404 })
        try {
          const info = await stat(audio.file)
          return audioResponse(request, { ...audio, sizeBytes: info.size })
        } catch { return new Response('Not found', { status: 404 }) }
      },
    }), 'dingtalk-minutes: local audio route')
    this.registerTool()
    this.ctx.effect(() => async () => {
      const pending = this.syncEngine.current
      this.syncEngine.stop()
      if (pending) await pending.catch(() => {})
    }, 'dingtalk-minutes: stop synchronization')
    if (this.config.autoSync) {
      this.ctx.effect(() => {
        const timer = setInterval(() => {
          void this.syncEngine.run({}).catch(error => this.ctx.logger.warn('DingTalk automatic sync failed: %s', error.message))
        }, this.config.pollIntervalMinutes * 60000)
        return () => clearInterval(timer)
      }, 'dingtalk-minutes: automatic sync')
      const connection = await this.connection()
      if (connection.appKey && connection.appSecret && connection.sn) {
        void this.syncEngine.run({}).catch(error => this.ctx.logger.warn('DingTalk initial sync failed: %s', error.message))
      }
    }
  }

  async connection() {
    const values = await Promise.all(Object.values(CONNECTION_REFS).map(ref => this.ctx.credentials.resolve(ref)))
    return Object.fromEntries(Object.keys(CONNECTION_REFS).map((key, index) => [key, values[index]?.value?.trim() || '']))
  }

  async status() {
    const connection = await this.connection()
    const remote = this.ctx.get('typert')?.local.get('dingtalkMinutes/status')
    return {
      configured: Boolean(connection.appKey && connection.appSecret),
      snConfigured: Boolean(connection.sn),
      unionIdConfigured: Boolean(connection.unionId),
      dataDir: this.dataDir,
      autoSync: this.config.autoSync,
      pollIntervalMinutes: this.config.pollIntervalMinutes,
      sync: { ...this.store.index.sync, running: this.syncEngine.current !== null },
      capabilities: { ...this.syncEngine.capabilities },
      counts: this.store.counts(),
      remoteReady: remote?.result?.mode === 'strict',
    }
  }

  list(request) {
    return this.store.list(request || {})
  }

  async get(id) {
    if (typeof id !== 'string' || !id) throw new Error('请提供记录 id')
    const record = await this.store.detail(id)
    if (!record) throw new Error('记录不存在')
    return record
  }

  async sync(request) {
    if (this.syncEngine.capabilities.audioDownload === 'whitelist-required') {
      this.syncEngine.capabilities.audioDownload = 'unknown'
    }
    return this.syncEngine.run({ full: true, ...(request || {}) })
  }

  async checkDevice() {
    const connection = await this.connection()
    if (!connection.appKey || !connection.appSecret) throw new Error('请先保存 AppKey 和 AppSecret')
    if (!connection.sn) throw new Error('请先保存设备 SN')
    const client = new DingTalkClient(connection, { timeoutMs: this.config.requestTimeoutMs })
    const devices = await client.deviceDetails(connection.sn)
    return {
      visible: devices.length > 0,
      checkedAt: new Date().toISOString(),
      devices: devices.map(device => ({
        sn: maskSn(device.sn), deviceName: device.deviceName, bindTimestamp: device.bindTimestamp,
      })),
    }
  }

  async configure(request) {
    if (!request || typeof request !== 'object') throw new Error('配置请求无效')
    const updates = []
    for (const [key, ref] of Object.entries(CONNECTION_REFS)) {
      const value = request[key]
      if (value === undefined || value === null || value === '') continue
      if (typeof value !== 'string' || value.length > 1000 || /[\r\n\0]/.test(value)) throw new Error(`${key} 格式无效`)
      if (value.trim()) updates.push([ref, value.trim()])
    }
    if (updates.length === 0) throw new Error('没有可保存的配置变更')
    for (const [ref, value] of updates) await this.ctx.credentials.set(ref, value)
    return this.status()
  }

  async update(request) {
    if (!request || typeof request.id !== 'string') throw new Error('请提供记录 id')
    return this.store.updateMetadata(request)
  }

  registerTool() {
    this.ctx.effect(() => this.ctx.tools.register(defineTool({
      name: 'dingtalk_minutes',
      description: 'Read, synchronize, search, or organize the local DingTalk A1 recording archive. Credential setup is available only in the dashboard.',
      parameters: {
        action: { type: 'string', required: true, description: 'One of: status, check-device, sync, search, get, organize.' },
        id: { type: 'string', description: 'Record id for get or organize.' },
        query: { type: 'string', description: 'Optional full-text search query.' },
        category: { type: 'string', description: 'Category filter for search or new category for organize.' },
        tags: { type: 'string', description: 'Comma-separated local tags for organize.' },
        limit: { type: 'number', description: 'Maximum search rows, from 1 to 50; defaults to 20.' },
      },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: value }],
      },
      host: 'independent',
      execute: async args => {
        let result
        if (args.action === 'status') result = await this.status()
        else if (args.action === 'check-device') result = await this.checkDevice()
        else if (args.action === 'sync') result = await this.sync({})
        else if (args.action === 'search') result = this.list({ query: args.query, category: args.category, limit: Math.min(args.limit || 20, 50) })
        else if (args.action === 'get') result = boundedDetail(await this.get(args.id))
        else if (args.action === 'organize') {
          if (!args.id || (args.category === undefined && args.tags === undefined)) throw new Error('organize requires id and category or tags')
          result = await this.update({ id: args.id, category: args.category, tags: args.tags?.split(',').map(tag => tag.trim()).filter(Boolean) })
        } else throw new Error(`Unknown action: ${args.action}`)
        return JSON.stringify(result)
      },
    })), 'dingtalk-minutes: agent tool')
  }
}

for (const method of ['status', 'list', 'get', 'sync', 'checkDevice', 'configure', 'update']) exposeRemote(DingTalkMinutesService, method)
