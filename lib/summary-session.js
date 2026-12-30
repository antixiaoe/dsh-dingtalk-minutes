import { randomUUID } from 'node:crypto'

export async function launchSummarySession(controller, { workspaceId, prompt, clientTimeZone }) {
  if (!controller || typeof controller.create !== 'function' || typeof controller.prompt !== 'function') {
    throw new Error('当前 DSH 版本不支持自动新建总结会话')
  }
  if (typeof workspaceId !== 'string' || !workspaceId) throw new Error('请选择有效的 DINGTALK 工作区')
  const created = await controller.create({ workspaceId })
  const sessionId = typeof created === 'string' ? created : created?.sessionId
  if (typeof sessionId !== 'string' || !sessionId) throw new Error('新建总结会话未返回 sessionId')
  const receipt = await controller.prompt({
    requestId: randomUUID(),
    sessionId,
    mode: 'queue',
    content: [{ type: 'text', text: prompt }],
    ...(clientTimeZone ? { clientTimeZone } : {}),
  }, new AbortController().signal)
  if (receipt?.accepted !== true) throw new Error('总结提示词未被会话接受')
  return { sessionId, accepted: true }
}
