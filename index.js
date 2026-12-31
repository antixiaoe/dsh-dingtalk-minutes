import { Service } from '@deepseek-ai/cordis'
import Schema from '@deepseek-ai/schemastery'
import { defineTool } from '@deepseek-ai/dsh-tools'
import { Remote, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import { readFile, stat } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { audioResponse } from './lib/audio.js'
import { PersonalMinutesClient } from './lib/personal.js'
import { PersonalLoginManager } from './lib/personal-auth.js'
import { LocalStore } from './lib/store.js'
import { assertAgentArchiveAccess, readSummarySource, saveSummaryResult, startRecordSummary } from './lib/summary-host.js'
import { SyncEngine } from './lib/sync.js'
import { TYPERT } from './typert.js'

function resolveDataDir(configured) {
  if (configured?.trim()) {
    const value = configured.trim()
    if (value === '~' || value.startsWith('~/')) return path.join(os.homedir(), value.slice(2))
    return path.resolve(value)
  }
  return path.join(os.homedir(), '.dsh', 'dingtalk-minutes')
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
  const chapters = record.chaptersText || ''
  const transcriptSummary = record.transcriptSummaryText || ''
  const generatedSummary = record.generatedSummaryText || ''
  return {
    ...record,
    transcriptText: transcript.slice(0, limit),
    transcriptSummaryText: transcriptSummary.slice(0, limit),
    summaryText: summary.slice(0, limit),
    chaptersText: chapters.slice(0, limit),
    generatedSummaryText: generatedSummary.slice(0, limit),
    truncated: transcript.length > limit || summary.length > limit || chapters.length > limit || transcriptSummary.length > limit || generatedSummary.length > limit,
  }
}

export default class DingTalkMinutesService extends TypertRemoteService {
  static inject = ['credentials', 'tools', 'webServer', 'typert']

  static Config = Schema.object({
    dataDir: Schema.string().default('').description('Local directory for audio, Markdown, JSON, and the search index.'),
    autoSync: Schema.boolean().default(true).description('Synchronize periodically while Harness is running.'),
    allowAgentArchiveAccess: Schema.boolean().default(false).description('Explicitly allow Agent search/get/sync/organize access to the entire archive. Keep off to isolate summary sessions from other records.'),
    pollIntervalMinutes: Schema.number().min(1).max(1440).default(5),
    requestTimeoutMs: Schema.number().min(1000).max(120000).default(20000),
    audioDownloadTimeoutMinutes: Schema.number().min(1).max(60).default(10).description('Maximum time for each MP3 download, including response-body streaming.'),
  })

  constructor(ctx, config) {
    super(ctx, 'dingtalkMinutes')
    this.config = config
    this.dataDir = resolveDataDir(config.dataDir)
    this.store = new LocalStore(this.dataDir)
    this.login = new PersonalLoginManager({
      dataDir: this.dataDir,
      credentials: ctx.credentials,
      validateSession: async session => {
        const client = new PersonalMinutesClient(session, { timeoutMs: config.requestTimeoutMs })
        try { return await client.checkConnection() } finally { await client.dispose() }
      },
    })
    this.syncEngine = new SyncEngine(this.store, () => this.login.session(), {
      timeoutMs: config.requestTimeoutMs,
      audioTimeoutMs: (config.audioDownloadTimeoutMinutes ?? 10) * 60 * 1000,
      audioUrlProvider: (record, options) => this.login.getAudioUrl(record, options),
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
    this.ctx.effect(() => this.ctx.webServer.register({
      kind: 'prefix', path: '/dingtalk-minutes/visual-summary', auth: 'required',
      resource: async request => {
        const url = new URL(request.url)
        const prefix = '/dingtalk-minutes/visual-summary/'
        if (!url.pathname.startsWith(prefix)) return new Response('Not found', { status: 404 })
        let id
        try { id = decodeURIComponent(url.pathname.slice(prefix.length)) } catch { return new Response('Bad request', { status: 400 }) }
        const file = this.store.visualSummaryFile(id)
        if (!file) return new Response('Not found', { status: 404 })
        try {
          return new Response(await readFile(file), {
            headers: {
              'Content-Type': 'image/svg+xml; charset=utf-8',
              'Cache-Control': 'no-store',
              'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
              'X-Content-Type-Options': 'nosniff',
            },
          })
        } catch { return new Response('Not found', { status: 404 }) }
      },
    }), 'dingtalk-minutes: generated visual summary route')
    this.registerTool()
    this.ctx.effect(() => async () => {
      const pending = this.syncEngine.current
      this.syncEngine.stop()
      if (pending) await pending.catch(() => {})
      await this.login.dispose()
    }, 'dingtalk-minutes: stop synchronization and login')
    if (this.config.autoSync) {
      this.ctx.effect(() => {
        const timer = setInterval(() => {
          void this.automaticSync().catch(error => {
            this.login.noteError?.(error)
            this.ctx.logger.warn('DingTalk automatic sync failed: %s', error.message)
          })
        }, this.config.pollIntervalMinutes * 60000)
        return () => clearInterval(timer)
      }, 'dingtalk-minutes: automatic sync')
      void this.automaticSync().catch(error => {
        this.login.noteError?.(error)
        this.ctx.logger.warn('DingTalk initial sync failed: %s', error.message)
      })
    }
  }

  async automaticSync() {
    const session = await this.login.session()
    if (!session) return null
    const result = await this.syncEngine.run({})
    if (!result.errors && !result.truncated) this.login.noteSuccess?.()
    return result
  }

  async status() {
    const connection = await this.login.status()
    const remote = this.ctx.get('typert')?.local.get('dingtalkMinutes/status')
    return {
      ...connection,
      dataDir: this.dataDir,
      autoSync: this.config.autoSync,
      pollIntervalMinutes: this.config.pollIntervalMinutes,
      sync: { ...this.store.index.sync, running: this.syncEngine.current !== null },
      capabilities: {
        ...this.syncEngine.capabilities,
        summarySession: Boolean(this.ctx.get('sessionController')),
        agentArchiveAccess: this.config.allowAgentArchiveAccess === true,
      },
      counts: this.store.counts(),
      remoteReady: remote?.result?.mode === 'strict',
      version: '0.4.4',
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

  async sync() {
    try {
      const result = await this.syncEngine.run({})
      if (!result.errors && !result.truncated) this.login.noteSuccess?.()
      return result
    } catch (error) {
      this.login.noteError?.(error)
      throw error
    }
  }

  async startLogin() {
    this.login.startLogin()
    return this.login.status()
  }

  async loginStatus() {
    return this.login.status()
  }

  async cancelLogin() {
    await this.login.cancelLogin()
    return this.login.status()
  }

  async disconnect() {
    const pending = this.syncEngine.current
    this.syncEngine.stop()
    if (pending) await pending.catch(() => {})
    await this.login.disconnect()
    return this.status()
  }

  async update(request) {
    if (!request || typeof request.id !== 'string') throw new Error('请提供记录 id')
    return this.store.updateMetadata(request)
  }

  async startSummary(request) {
    return startRecordSummary({
      controller: this.ctx.get('sessionController'),
      store: this.store,
      request,
      loadDetail: id => this.get(id),
    })
  }

  async cancelSummary(request) {
    if (!request || typeof request.id !== 'string' || !request.id || typeof request.jobId !== 'string' || !request.jobId) {
      throw new Error('请提供有效的总结任务')
    }
    await this.store.cancelSummaryJob(request.id, request.jobId, request.message || '用户取消等待；已创建的会话仍可能继续运行')
    return this.store.get(request.id)
  }

  registerTool() {
    this.ctx.effect(() => this.ctx.tools.register(defineTool({
      name: 'dingtalk_minutes',
      description: 'Read status or process an explicitly requested summary of one local DingTalk record. Full-archive search/get/sync/organize actions require the explicit allowAgentArchiveAccess configuration.',
      parameters: {
        action: { type: 'string', required: true, description: 'One of: status, read-summary-source, save-summary. Full-archive sync/search/get/organize additionally require allowAgentArchiveAccess.' },
        id: { type: 'string', description: 'Record id for get, organize, or summary actions.' },
        jobId: { type: 'string', description: 'Current summary job id for read-summary-source or save-summary.' },
        offset: { type: 'number', description: 'Zero-based UTF-16 source offset for read-summary-source; starts at 0.' },
        result: { type: 'string', description: 'Structured JSON summary for save-summary; never Markdown, HTML, or SVG.' },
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
        assertAgentArchiveAccess(this.config, args.action)
        let result
        if (args.action === 'status') result = await this.status()
        else if (args.action === 'sync') result = await this.sync()
        else if (args.action === 'search') result = this.list({ query: args.query, category: args.category, limit: Math.min(args.limit || 20, 50) })
        else if (args.action === 'get') result = boundedDetail(await this.get(args.id))
        else if (args.action === 'read-summary-source') result = await readSummarySource(this.store, args)
        else if (args.action === 'save-summary') result = await saveSummaryResult(this.store, args)
        else if (args.action === 'organize') {
          if (!args.id || (args.category === undefined && args.tags === undefined)) throw new Error('organize requires id and category or tags')
          result = await this.update({ id: args.id, category: args.category, tags: args.tags?.split(',').map(tag => tag.trim()).filter(Boolean) })
        } else throw new Error(`Unknown action: ${args.action}`)
        return JSON.stringify(result)
      },
    })), 'dingtalk-minutes: agent tool')
  }
}

for (const method of ['status', 'list', 'get', 'sync', 'startLogin', 'loginStatus', 'cancelLogin', 'disconnect', 'update', 'startSummary', 'cancelSummary']) {
  exposeRemote(DingTalkMinutesService, method)
}
