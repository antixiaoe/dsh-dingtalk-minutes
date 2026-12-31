import assert from 'node:assert/strict'
import test from 'node:test'
import { PersonalMinutesClient, extractPersonalAudio, normalizePersonalMinute } from '../lib/personal.js'

const AUDIO_URL = 'https://mozi-conf-tingwu.oss-cn-beijing.aliyuncs.com/minutes/test.mp3?signature=secret'

function listItem(uuid = 'u1') {
  return { uuid, taskId: 't1', bizType: 2, title: '测试听记', startTime: 1760000000000, durationMicros: 5000000 }
}

function clientWith(calls, options = {}) {
  const lwp = {
    calls: [],
    async call(path, body) { this.calls.push({ path, body }); return calls(path, body) },
    async dispose() { this.disposed = true },
  }
  return { client: new PersonalMinutesClient({ oauthToken: 'secret' }, { lwp, ...options }), lwp }
}

test('normalizes personal metadata without retaining remote payloads', () => {
  const record = normalizePersonalMinute({ ...listItem(), fullTextSummary: 'secret summary', unionId: 'private' })
  assert.equal(record.startedAt, '2025-10-09T08:53:20.000Z')
  assert.equal(record.durationMs, 5000)
  assert.equal(record.raw.unionId, undefined)
  assert.equal(record.raw.fullTextSummary, undefined)
  assert.equal(record.summary, 'secret summary')
  assert.equal(record.raw.uuid, 'u1')
})

test('paginates and deduplicates the personal minutes list', async () => {
  const offsets = []
  const { client } = clientWith((_path, body) => {
    const offset = body[0].offset
    offsets.push(offset)
    if (offset === '0') return { itemList: [listItem('u1'), listItem('u1')], offset: 'next', hasMore: true }
    return { itemList: [listItem('u2')], offset: 'done', hasMore: false }
  })
  const result = await client.listMinutes()
  assert.deepEqual(result.records.map(record => record.uuid), ['u1', 'u2'])
  assert.deepEqual(offsets, ['0', 'next'])
  assert.equal(result.truncated, false)
})

test('uses the list summary when detail has not duplicated it and fingerprints keywords', async () => {
  let keywords = ['初版']
  const { client } = clientWith(() => ({ data: { keywordsInfo: keywords } }))
  const record = normalizePersonalMinute({ ...listItem(), fullTextSummary: '列表摘要' })
  const first = await client.detail(record)
  assert.equal(first.summary, '列表摘要')
  keywords = ['修订']
  client.detailCache.clear()
  const second = await client.detail(record)
  assert.notEqual(second.summaryFingerprint, first.summaryFingerprint)
})

test('extracts full AI minutes, chapter ranges and actions from queryMeetingBrief', async () => {
  const { client, lwp } = clientWith(path => {
    if (path.endsWith('minutesDetailV2')) return { data: { summary: '列表简述', keywordsInfo: ['合成关键词'] } }
    if (path.endsWith('queryMeetingBrief')) return {
      fullTextSummary: { value: '# 完整 AI 纪要\n\n完整章节正文。' },
      keypoints: [{ uuid: 101, topic: '第一章', summary: '章节内容', content: ['章节内容'], beginTime: 0, endTime: 557000 }],
      tingwuActions: [{ uuid: 201, value: '完成后续事项', assignee: '负责人甲', beginTime: 1000 }],
    }
    throw new Error('unexpected call')
  })
  const detail = await client.detail(normalizePersonalMinute(listItem()))
  assert.equal(detail.summaryComplete, true)
  assert.match(detail.summary, /完整 AI 纪要/)
  assert.match(detail.summary, /## 待办事项\n- 完成后续事项（负责人：负责人甲）/)
  assert.equal(detail.summaryItems.length, 2)
  assert.deepEqual(detail.summaryItems[0], {
    order: 1, uuid: '101', title: '第一章', summary: '章节内容', beginTime: 0, endTime: 557000, keywords: ['合成关键词'],
  })
  assert.equal(detail.summaryItems[1].actions[0].uuid, '201')
  assert.deepEqual(lwp.calls.map(call => call.body), [[{
    taskId: 't1', uuid: 'u1', bizType: 2, enableScreen: true, enableCloudMeeting: true,
    enableMinutesDetailTab: true, skipLowClientVersionCheck: false,
  }], ['u1']])
})

test('formats JSON fullTextSummary values before archiving them', async () => {
  const document = {
    metainfo: { title: '合成纪要', tags: ['合成'], copyright: ['合成声明'] },
    overview: '合成总览。',
    menu: [{ sliceid: 'private-id', title: '合成议题', summary: '合成简述。' }],
    sections: [{ title: '合成议题', summary: '合成章节正文。', startTime: 0, endTime: 5000 }],
  }
  const { client } = clientWith(path => {
    if (path.endsWith('minutesDetailV2')) return { data: { summary: '列表简述' } }
    if (path.endsWith('queryMeetingBrief')) return { fullTextSummary: { value: `${JSON.stringify(document)}\n\n## 待办事项\n- 旧同步追加待办` } }
    throw new Error('unexpected call')
  })
  const detail = await client.detail(normalizePersonalMinute(listItem()))
  assert.equal(detail.summaryComplete, true)
  assert.match(detail.summary, /# 合成纪要/)
  assert.match(detail.summary, /## 议题概览/)
  assert.match(detail.summary, /## 🔍 合成议题/)
  assert.match(detail.summary, /旧同步追加待办/)
  assert.doesNotMatch(detail.summary, /metainfo|sliceid|private-id/)
})

test('rejects a non-advancing list cursor', async () => {
  const { client } = clientWith(() => ({ itemList: [listItem()], offset: '0', hasMore: true }))
  await assert.rejects(client.listMinutes(), error => error.code === 'PAGINATION_LOOP')
})

test('retains repeated spoken paragraphs and paginates by remote paragraph uuid', async () => {
  let page = 0
  const { client } = clientWith(() => {
    page++
    if (page === 1) return { itemList: [{ uuid: 'p1', paragraph: '同一句话', originalStartTime: 0 }], hasMore: true }
    if (page === 2) return { itemList: [{ uuid: 'p2', paragraph: '同一句话', originalStartTime: 1000 }], hasMore: true }
    return { itemList: [], hasMore: false }
  })
  const result = await client.transcript(normalizePersonalMinute(listItem()))
  assert.equal(result.segments.length, 2)
  assert.equal(result.segments[0].paragraph, result.segments[1].paragraph)
  assert.equal(page, 3)
})

test('accepts a non-empty final page without requiring a next cursor', async () => {
  let calls = 0
  const { client } = clientWith(() => {
    calls++
    return { itemList: [{ paragraph: '末页内容' }], hasMore: false }
  })
  const result = await client.transcript(normalizePersonalMinute(listItem()))
  assert.equal(calls, 1)
  assert.equal(result.segments.length, 1)
  assert.equal(result.truncated, false)
  assert.equal(result.error, undefined)
})

test('honors hasNext false and numeric paragraph uuids on a full final page', async () => {
  let calls = 0
  const { client } = clientWith(() => {
    calls++
    return {
      itemList: Array.from({ length: 50 }, (_, index) => ({ uuid: index + 1, paragraph: '真实结构合成段落', originalStartTime: index * 1000 })),
      hasNext: false,
    }
  })
  const result = await client.transcript(normalizePersonalMinute(listItem()))
  assert.equal(calls, 1)
  assert.equal(result.segments.length, 50)
  assert.equal(result.segments[0].uuid, '1')
  assert.equal(result.truncated, false)
})

test('treats a short legacy page as final and normalizes paragraph aliases', async () => {
  let calls = 0
  const { client } = clientWith(() => {
    calls++
    return { itemList: [{ paragraphUuid: 42, text: '短页内容', startTime: 0, endTime: 900, speakerId: 7 }] }
  })
  const result = await client.transcript(normalizePersonalMinute(listItem()))
  assert.equal(calls, 1)
  assert.deepEqual(result.segments[0], {
    uuid: '42', paragraph: '短页内容', speaker: '', speakerId: '7', startTime: 0, endTime: 900, timeUnit: 'unknown',
  })
})

test('returns already read paragraphs with an explicit error when a later page fails', async () => {
  let page = 0
  const { client } = clientWith(() => {
    page++
    if (page > 1) throw new Error('synthetic network failure')
    return {
      itemList: Array.from({ length: 50 }, (_, index) => ({ uuid: `p${index}`, paragraph: `段落 ${index}`, originalStartTime: index * 1000 })),
      hasMore: true,
    }
  })
  const result = await client.transcript(normalizePersonalMinute(listItem()))
  assert.equal(result.segments.length, 50)
  assert.equal(result.truncated, true)
  assert.match(result.error.message, /synthetic network failure/)
  assert.equal(page, 2)
})

test('reports a non-advancing later cursor without discarding earlier paragraphs', async () => {
  const page = {
    itemList: Array.from({ length: 50 }, (_, index) => ({ uuid: `p${index}`, paragraph: '重复段落', originalStartTime: index * 1000 })),
    hasMore: true,
  }
  const { client } = clientWith(() => page)
  const result = await client.transcript(normalizePersonalMinute(listItem()))
  assert.equal(result.segments.length, 50)
  assert.equal(result.truncated, true)
  assert.equal(result.error.code, 'PAGINATION_LOOP')
})

test('extracts only the observed DingTalk MP3 host and ignores signed query fingerprints', () => {
  const audio = extractPersonalAudio({ nested: { playback: AUDIO_URL } })
  assert.equal(audio.url, AUDIO_URL)
  assert.equal(audio.fingerprint.length, 64)
  assert.equal(extractPersonalAudio({ playback: 'https://example.com/test.mp3?signature=secret' }), null)
  assert.equal(extractPersonalAudio({ playback: 'https://mozi-conf-tingwu.oss-cn-beijing.aliyuncs.com/test.m4a' }), null)
})

test('downloads MP3 without forwarding account credentials', async () => {
  const calls = [listItem()]
  const { client } = clientWith(path => {
    if (path.endsWith('minutesDetailV2')) return { data: { title: '测试', summary: '摘要', media: { url: AUDIO_URL } } }
    throw new Error('unexpected call')
  }, {
    fetch: async (url, init) => {
      calls.push({ url, init })
      return new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'audio/mpeg' } })
    },
  })
  const record = normalizePersonalMinute(listItem())
  const downloaded = await client.downloadAudio(record)
  assert.equal(downloaded.fingerprint.length, 64)
  assert.equal(downloaded.response.headers.get('content-type'), 'audio/mpeg')
  assert.equal(calls[1].init.headers, undefined)
  assert.equal(calls[1].url, AUDIO_URL)
})

test('keeps audio streaming alive beyond the ordinary API timeout', async () => {
  let downloadSignal
  const controller = new AbortController()
  const { client } = clientWith(() => ({ data: { media: { url: AUDIO_URL } } }), {
    timeoutMs: 5,
    audioTimeoutMs: 1000,
    fetch: async (_url, init) => {
      downloadSignal = init.signal
      const body = new ReadableStream({
        start(stream) {
          const onAbort = () => {
            clearTimeout(timer)
            stream.error(downloadSignal.reason)
          }
          const timer = setTimeout(() => {
            downloadSignal.removeEventListener('abort', onAbort)
            stream.enqueue(new Uint8Array([1, 2, 3]))
            stream.close()
          }, 20)
          downloadSignal.addEventListener('abort', onAbort, { once: true })
        },
      })
      return new Response(body, { headers: { 'content-type': 'audio/mpeg' } })
    },
  })
  const downloaded = await client.downloadAudio(normalizePersonalMinute(listItem()), { signal: controller.signal })
  assert.deepEqual([...new Uint8Array(await downloaded.response.arrayBuffer())], [1, 2, 3])
  assert.equal(downloadSignal.aborted, false)
  controller.abort()
  assert.equal(downloadSignal.aborted, true)
})

test('reports an audio-specific timeout as a retryable sanitized error', async () => {
  const { client } = clientWith(() => ({ data: { media: { url: AUDIO_URL } } }), {
    audioTimeoutMs: 5,
    fetch: async (_url, { signal }) => new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true })
    }),
  })
  await assert.rejects(
    client.downloadAudio(normalizePersonalMinute(listItem())),
    error => error.code === 'AUDIO_DOWNLOAD_TIMEOUT'
      && error.retryable === true
      && error.message === '音频下载超时，请检查网络后重试'
  )
})

test('uses the audio-only browser fallback when detail has no media URL', async () => {
  const { client } = clientWith(() => ({ data: { summary: '摘要' } }), {
    audioUrlProvider: async () => AUDIO_URL,
    fetch: async () => new Response(new Uint8Array([1]), { headers: { 'content-type': 'audio/mpeg' } }),
  })
  const downloaded = await client.downloadAudio(normalizePersonalMinute(listItem()))
  assert.equal(downloaded.fingerprint.length, 64)
})
