import assert from 'node:assert/strict'
import test from 'node:test'
import { DingTalkClient, normalizeRecording } from '../lib/dingtalk.js'

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

function connection() {
  return { appKey: 'key', appSecret: 'secret', sn: 'SN-1' }
}

test('paginates A1 audio and normalizes official fields', async () => {
  const calls = []
  const responses = [
    json({ accessToken: 'token', expireIn: 7200 }),
    json({ result: [{ fileId: 'f1', fileName: '录音 1', createTime: 1760000000000, duration: 5000, fileSize: 100 }], nextToken: 'next', totalCount: 2 }),
    json({ result: [{ fileId: 'f2', fileName: '录音 2', createTime: 1760000010000, duration: 6000, fileSize: 200, attributes: { minutesId: 'm2' } }], totalCount: 2 }),
  ]
  const client = new DingTalkClient(connection(), { fetch: async (url, init) => {
    calls.push({ url: String(url), init })
    return responses.shift()
  } })
  const listed = await client.listAudio({ sn: 'SN-1', startTimestamp: 1, endTimestamp: 2 })
  assert.equal(listed.records.length, 2)
  assert.equal(listed.totalCount, 2)
  assert.equal(listed.records[0].durationMs, 5000)
  assert.equal(listed.records[1].minutesId, 'm2')
  assert.equal(calls.length, 3)
  assert.equal(JSON.parse(calls[1].init.body).nextToken, undefined)
  assert.equal(JSON.parse(calls[2].init.body).nextToken, 'next')
  assert.equal(calls[1].init.headers['x-acs-dingtalk-access-token'], 'token')
})

test('reads transcript summary and ordered AI summaries separately', async () => {
  const client = new DingTalkClient(connection(), { fetch: async (url, init) => {
    if (String(url).endsWith('/v1.0/oauth2/accessToken')) return json({ accessToken: 'token', expireIn: 7200 })
    if (String(url).startsWith('https://api.dingtalk.com/v1.0/dvi/transcripts/summary')) return json({ result: { content: '## 听记概要' } })
    if (String(url).endsWith('/v1.0/minutes/smartdevice/aisummary')) return json({
      state: 2,
      aiSummaryList: [{ order: 2, title: '待办', summary: '完成评审' }, { order: 1, title: '结论', summary: '通过' }],
    })
    throw new Error(`Unexpected ${url} ${init}`)
  } })
  assert.equal(await client.transcriptSummary('f1'), '## 听记概要')
  const summary = await client.aiSummary('f1')
  assert.equal(summary.state, 2)
  assert.match(summary.text, /## 结论[\s\S]*## 待办/)
})

test('checks organization-visible device details without returning user ids', async () => {
  const client = new DingTalkClient(connection(), { fetch: async (url, init) => {
    if (String(url).endsWith('/v1.0/oauth2/accessToken')) return json({ accessToken: 'token', expireIn: 7200 })
    if (String(url).endsWith('/v1.0/dvi/device/list')) {
      assert.deepEqual(JSON.parse(init.body), { deviceType: 'A1', snList: ['SN-1'] })
      return json({ result: [{ sn: 'SN-1', deviceName: 'DingTalk A1', userId: 'private-user', bindTimestamp: '1757907965000' }] })
    }
    throw new Error(`Unexpected ${url}`)
  } })
  const devices = await client.deviceDetails('SN-1')
  assert.equal(devices.length, 1)
  assert.equal(devices[0].deviceName, 'DingTalk A1')
  assert.equal(devices[0].userId, undefined)
})

test('reads A1-series device models without exposing union ids', async () => {
  const client = new DingTalkClient(connection(), { fetch: async (url, init) => {
    if (String(url).endsWith('/v1.0/oauth2/accessToken')) return json({ accessToken: 'token', expireIn: 7200 })
    if (String(url).endsWith('/v1.0/dvi/a1/devices/info/query')) {
      assert.deepEqual(JSON.parse(init.body), { sn: 'SN-1' })
      return json({ result: { device: {
        sn: 'SN-1', deviceName: 'DingTalk A1 Pro', deviceModel: 'A1 Pro', bindingStatus: 'bound',
        bindTimestamp: 1757907965000, unionId: 'private-union',
      } } })
    }
    throw new Error(`Unexpected ${url}`)
  } })
  const devices = await client.a1DeviceDetails('SN-1')
  assert.equal(devices[0].deviceModel, 'A1 Pro')
  assert.equal(devices[0].bindingStatus, 'bound')
  assert.equal(devices[0].unionId, undefined)
})

test('uses the official whitelisted download-info endpoint', async () => {
  const calls = []
  const client = new DingTalkClient(connection(), { fetch: async (url, init) => {
    calls.push(String(url))
    if (String(url).endsWith('/v1.0/oauth2/accessToken')) return json({ accessToken: 'token', expireIn: 7200 })
    if (String(url).endsWith('/v1.0/dvi/device/audio/download')) {
      assert.deepEqual(JSON.parse(init.body), { deviceType: 'A1', fileId: 'f1' })
      return json({ result: { url: 'https://example.com/signed-audio' } })
    }
    if (String(url) === 'https://example.com/signed-audio') return new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'audio/mp4' } })
    throw new Error(`Unexpected ${url}`)
  } })
  const file = normalizeRecording({ fileId: 'f1', fileName: 'a.m4a', createTime: 1, duration: 1, fileSize: 3 }, 'SN-1')
  const response = await client.downloadAudio(file)
  assert.equal(response.headers.get('content-type'), 'audio/mp4')
  assert.deepEqual([...new Uint8Array(await response.arrayBuffer())], [1, 2, 3])
  assert.equal(calls.length, 3)
})

test('paginates full minutes text and retains speakers and timing fields', async () => {
  const requests = []
  const client = new DingTalkClient(connection(), { fetch: async url => {
    const value = String(url)
    if (value.endsWith('/v1.0/oauth2/accessToken')) return json({ accessToken: 'token', expireIn: 7200 })
    requests.push(value)
    const parsed = new URL(value)
    assert.equal(parsed.pathname, '/v1.0/minutes/flashMinutes/m1/textInfos')
    assert.equal(parsed.searchParams.get('unionId'), 'u1')
    if (!parsed.searchParams.has('nextToken')) return json({
      paragraphList: [{ paragraph: '第一段', startTime: 1, endTime: 2, speakerDisplay: { nickName: '小林' } }],
      hasNext: true, nextToken: 'next',
    })
    return json({ paragraphList: [{ paragraph: '第二段', sentenceList: [{ sentence: '第二段', startTime: 3, endTime: 4 }] }], hasNext: false })
  } })
  const transcript = await client.minutesText('m1', 'u1')
  assert.equal(transcript.segments.length, 2)
  assert.equal(transcript.segments[0].speaker, '小林')
  assert.equal(transcript.segments[1].sentenceList.length, 1)
  assert.equal(requests.length, 2)
})

test('rejects HTML and expired media responses instead of archiving them as audio', async () => {
  for (const fixture of [
    { response: new Response('<html>error</html>', { headers: { 'content-type': 'text/html' } }), code: 'AUDIO_CONTENT_TYPE_INVALID' },
    { response: new Response('expired', { status: 403, headers: { 'content-type': 'text/plain' } }), code: 'AUDIO_MEDIA_DOWNLOAD_FAILED' },
  ]) {
    const client = new DingTalkClient(connection(), { fetch: async url => {
      const value = String(url)
      if (value.endsWith('/v1.0/oauth2/accessToken')) return json({ accessToken: 'token', expireIn: 7200 })
      if (value.endsWith('/v1.0/dvi/device/audio/download')) return json({ result: { url: 'https://example.com/audio' } })
      return fixture.response
    } })
    await assert.rejects(
      client.downloadAudio(normalizeRecording({ fileId: 'f1', fileName: 'a.mp3', createTime: 1 }, 'SN-1')),
      error => error.code === fixture.code,
    )
  }
})
