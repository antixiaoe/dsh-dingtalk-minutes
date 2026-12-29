[English](README.md) | 中文

# 钉钉听记（DingTalk Minutes）

![录音、转写与总结归档到本机的工作流程示意图](docs/preview.png)

> 非官方社区插件，与钉钉、阿里巴巴或 DeepSeek 无隶属或背书关系。图片为工作流程示意，不是实际会议数据截图。

一个 DeepSeek Harness 本地插件：按设备 SN 轮询钉钉 A1 录音，把能够读取的录音元数据、原始音频、听记概要、完整 ASR 和 AI 小助理总结保存到本机，并在 Harness 左侧提供可搜索、可分类的仪表盘。

## 已实现

- 企业内部应用 AppKey/AppSecret 鉴权，凭证写入 DSH 本机凭据存储，不写入插件配置或源码。
- `POST /v1.0/dvi/device/list` 检测设备对企业应用的可见性，只返回脱敏 SN、设备名和绑定时间，不返回 userId。
- 设备型号支持自动识别、A1 和 A1 Pro；A1 Pro 可通过 `POST /v1.0/dvi/a1/devices/info/query` 读取真实 `deviceModel`，不返回 unionId。
- 设置页回显已保存的 AppKey、SN、UnionId 和型号，AppSecret 永不回显；后台刷新不会覆盖尚未保存的编辑。
- 右侧日期气泡支持月份切换、自定义起止日期和范围高亮，并提供今天、近 7 天、近 30 天（默认）快捷选项；仅在 npm 存在更高版本时显示新版本气泡。
- `POST /v1.0/dvi/device/audio/list` 分页发现录音，按 `fileId` 去重，周期性滚动对账。
- `GET /v1.0/dvi/transcripts/summary` 保存听记概要 Markdown。
- `GET /v1.0/minutes/flashMinutes/{taskUuid}/textInfos` 在提供操作者 UnionId 且接口获授权时，分页保存完整 ASR、发言人和原始时间字段。
- `POST /v1.0/minutes/smartdevice/aisummary` 按原始顺序保存多条 AI 总结及标题。
- `POST /v1.0/dvi/device/audio/download` 获取签名下载地址并流式保存音频；权限不足时明确标为组织白名单限制。
- 本地全文搜索、月份/分类筛选、自定义分类和标签、详情查看和音频播放。
- Agent 工具 `dingtalk_minutes`：`status`、`check-device`、`sync`、`search`、`get`、`organize`。凭据配置只允许在仪表盘中由用户操作。
- 原子写入索引、内容分文件保存、重复同步不覆盖本地分类、全量重试可重新检测音频白名单。

## 重要限制

1. **完整 ASR 与听记概要不是一回事。** 公开 A1 文件接口只提供听记概要。插件另接官方生成 SDK 中的完整听记接口，需配置操作者 UnionId，并受操作者可见范围、接口开放资格和 `minutesId` 是否已生成限制；该接口的公开权限文档不完整，必须真机验收。失败时不会用概要冒充逐字稿。
2. **原始音频下载需要白名单。** 钉钉官方 FAQ 说明 A1 音频下载接口需要业务为组织加白。未开通时，其他可读取内容仍会同步，音频状态显示为“需要白名单”。开通后点击“立即同步”或执行全量重试。
3. **A1 Pro 兼容性需实测。** 当前公开目录的设备枚举为 `A1`/`B1`，插件按官方要求发送 `deviceType=A1`。A1 Pro 是否复用同一接口需要用真实 SN 验证。
4. 自动同步只在 DeepSeek Harness Host 运行时执行，不是系统级后台服务。
5. 小助理查询参数名为 `openFileId`，录音列表参数名为 `fileId`。插件会尝试用列表 ID 查询，但钉钉未公开保证两个 ID 域完全等价；若返回 `query.file.error`，记录保持待关联状态，需要总结完成事件提供准确映射。

## 钉钉侧准备

在钉钉开放平台创建或选择**企业内部应用**，并申请以下权限：

| 权限 | 用途 |
| --- | --- |
| `Dvi.A1Device.Read` | A1 系列企业设备详情与真实型号识别 |
| `Dvi.AudioDevice.Read` | 检测设备 SN 对企业应用是否可见 |
| `Dvi.Device.Audio.Read` | 分页读取设备录音列表 |
| `Dvi.Audio.Analysis.Read` | 读取听记概要 |
| `Minutes.Content.Read` | 读取 AI 小助理总结 |

完整听记 `textInfos` 和音频下载接口的公开权限目录不完整，请在钉钉开发者后台或 API Explorer 中确认实际权限。完整听记还需在面板填写有该听记可见权限的操作者 UnionId。

原始音频还需向钉钉申请 A1 音频下载业务白名单。请在插件面板填写 AppKey、AppSecret 和设备 SN；不要把 AppSecret 写进 `cordis.patch.yml` 或聊天消息。

官方资料：

- [分页查询指定设备的音频文件列表](https://open.dingtalk.com/document/development/api-queryaudiofile.md)
- [获取文件转写的概要信息](https://open.dingtalk.com/document/development/api-gettranscriptsummary.md)
- [查询 DingTalk A1 小助理分析](https://open.dingtalk.com/document/development/api-querysmartdeviceaisummary.md)
- [官方生成 SDK：完整听记与小助理接口](https://unpkg.com/@alicloud/dingtalk@2.2.60/src/minutes_1_0/client.ts)
- [A1 音频下载白名单说明](https://open.dingtalk.com/document/development/common-live.md)
- [官方生成 SDK 中的下载接口](https://raw.githubusercontent.com/alibabacloud-go/dingtalk/master/dvi_1_0/client.go)

## 安装与使用

### 从 npm 安装

- 在 DeepSeek Harness 中打开 **插件 → 添加插件**，输入 `dsh-dingtalk-minutes`，安装并启用。
- 普通 `dsh web` 也可执行：`dsh plugin --profile web add dsh-dingtalk-minutes`。
- 本地源码开发时，可通过 **Plugins → Add plugin** 选择本 README 所在目录。

启用后点击左侧导航的**钉钉听记**。

1. 在设置卡中填写 AppKey、AppSecret、设备 SN，选择自动识别、A1 或 A1 Pro 并保存；需要完整 ASR 时再填写操作者 UnionId。
2. 点击**检测设备**确认 SN 对企业应用可见；插件会自动处理 accessToken，无需手工生成。
3. 点击**立即同步**执行全量对账。后台自动同步滚动查询最近 90 天（可配置），因为钉钉按设备录音开始时间而非上传时间过滤；滚动对账可避免设备离线后晚上传的录音被短增量窗口漏掉。
4. 在列表中搜索或按月份、分类筛选；选择一条记录查看概要、AI 总结和可用音频。
5. 在详情中编辑分类和逗号分隔标签。后续同步不会覆盖这些本地整理信息。

## 本地文件

默认目录：`~/.dsh/dingtalk-minutes`。可通过插件配置的 `dataDir` 改为其他本机目录。

```text
index.json
records/
  a1-<stable-id>/
    metadata.json
    audio.m4a              # 成功下载时存在
    transcript-summary.md  # 钉钉听记概要
    summary.md             # AI 小助理总结
    summary.json           # 多条小助理总结的原始字段
    transcript.md          # 完整 ASR；接口获授权且听记已生成时存在
    transcript.json        # 有分段 ASR 时保存
```

索引与文本包含会议内容，请按敏感资料保护该目录。音频 HTTP 路由要求已认证的 Harness Peer，并支持 Range 播放；插件不会另开匿名 HTTP 服务。

## 配置

```yaml
- insert:
    - id: dingtalk-minutes
      name: 'dsh-dingtalk-minutes'
      config:
        dataDir: ''
        autoSync: true
        pollIntervalMinutes: 5
        initialLookbackDays: 90
        requestTimeoutMs: 20000
        audioUrlTemplate: ''
```

`audioUrlTemplate` 仅用于已经获得授权的特殊下载服务，可包含 `{fileId}`；通常留空，使用官方下载接口。

## 开发验证

需要 Node.js 22 或更新版本。

```bash
node --test tests/*.test.js
node --check index.js
node --check client.js
```

测试使用模拟钉钉响应，不会访问真实组织数据。真实验收需要企业应用权限、设备 SN，以及可选的音频下载白名单。

### 运行自检

安装后可让 Agent 调用 `dingtalk_minutes` 的 `status`。返回中的 `remoteReady` 应为 `true`，否则仪表盘 RPC 尚未注册成功；`configured`、`snConfigured`、`unionIdConfigured` 只表示凭据是否存在，不会返回密钥内容。

更多资料：[安全与隐私](SECURITY.md) · [兼容性证据](COMPATIBILITY.md) · [更新记录](CHANGELOG.md) · [公开发布指南](PUBLISHING.md)。
