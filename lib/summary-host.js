import { randomUUID } from 'node:crypto'
import { buildSummaryPrompt, summarySourceChunk } from './summary-prompt.js'
import { launchSummarySession } from './summary-session.js'

const AGENT_ARCHIVE_ACTIONS = new Set(['sync', 'search', 'get', 'organize'])

export function assertAgentArchiveAccess(config, action) {
  if (AGENT_ARCHIVE_ACTIONS.has(action) && config?.allowAgentArchiveAccess !== true) {
    throw new Error('全库 Agent 访问未启用；如需使用，请在插件配置中明确开启 allowAgentArchiveAccess')
  }
}

export async function startRecordSummary({ controller, store, request, loadDetail }) {
  if (!request || typeof request.id !== 'string' || !request.id) throw new Error('请提供记录 id')
  if (typeof request.workspaceId !== 'string' || !request.workspaceId) throw new Error('请选择 DINGTALK 工作区')
  if (!controller) throw new Error('当前 DSH 版本不支持重新总结，请升级后再试')
  const detail = await loadDetail(request.id)
  await store.summarySource(request.id)
  const jobId = randomUUID()
  await store.beginSummaryJob(request.id, jobId)
  try {
    const launched = await launchSummarySession(controller, {
      workspaceId: request.workspaceId,
      prompt: buildSummaryPrompt({ id: request.id, jobId, title: detail.title }),
      clientTimeZone: typeof request.clientTimeZone === 'string' ? request.clientTimeZone : undefined,
    })
    return { ...launched, jobId, record: store.get(request.id) }
  } catch (error) {
    await store.cancelSummaryJob(request.id, jobId, error.message)
    throw error
  }
}

export async function readSummarySource(store, args) {
  if (!args.jobId) throw new Error('read-summary-source requires the current jobId')
  const source = await store.summarySource(args.id, args.jobId)
  return summarySourceChunk(source, args.offset ?? 0)
}

export async function saveSummaryResult(store, args) {
  if (!args.jobId) throw new Error('save-summary requires the current jobId')
  return store.saveGeneratedSummary(args.id, args.jobId, args.result)
}
