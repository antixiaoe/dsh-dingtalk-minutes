[English](README.md) | 中文

# 钉钉听记（DingTalk Minutes）

![录音、转写与总结归档到本机的工作流程示意图](docs/preview.png)

> 非官方社区插件，与钉钉、阿里巴巴或 DeepSeek 无隶属或背书关系。图片为工作流程示意，不是实际会议数据截图。
>
> **验收状态：**真实个人账号已完成 3 条听记的列表、详情、音频、逐字稿和 AI 摘要同步，档案状态均为 ready；真实桌面 MP3 播放和重新登录仍待验收。真实 DSH 新会话已分别使用合成“钉钉 AI 摘要”回退来源和真实 5,702 字符完整 ASR 完成总结及三种产物落盘；长文多分块的真实模型会话仍未验证。

一个 DeepSeek Harness 本地插件：把个人钉钉 AI 听记中的云端音频、可读取的逐字稿和 AI 摘要归档到本机，并在 Harness 左侧提供可搜索、可分类的仪表盘。

## 功能

- 在专用 Chrome 窗口中扫码连接个人钉钉账号，不再使用企业 AppKey/AppSecret、设备 SN、操作者 UnionId、OpenAPI 权限或音频白名单。
- 通过闪记网页账号的 WebSocket/LWP 接口同步个人听记列表、详情、可读取的完整 ASR、发言人和 AI 摘要。钉钉返回的结构化 JSON 全文纪要会转换为“AI 总结原文”排版，展示标题、标签、议题概览、章节详情和待办，而不是直接显示技术字段；既有档案在读取时同样转换。
- 将可用的云端 MP3 下载到本机。Chrome 仅用于扫码登录，以及详情未返回 MP3 地址时的可选回退取址；日常同步使用 WS/LWP。
- 将不透明的 `oauth_k1` 会话和必需 Cookie 保存在 DSH 凭据存储中，不进入本地档案、状态响应或 Agent 输出。
- 本地全文搜索，按月份、分类或日历日期范围筛选；日历支持月份切换、自定义起止日期、范围高亮及今天、近 7 天、近 30 天快捷选项。
- 卡片上直接选择固定分类：未分类、会议、访谈、课程、灵感、其他；旧自定义分类继续显示和筛选，主动修改该记录时切换为固定分类。
- 卡片展示并可点击编辑逗号分隔标签；标题右侧可添加或编辑最长 120 字符的单行备注。有备注时卡片显示备注，详情始终保留钉钉原标题；备注可清空并参与本地全文搜索。
- 分类、标签和备注都是本地整理数据，后续同步不会覆盖，也不会上传钉钉。
- 响应式仪表盘采用“上方统计洞察 + 左侧搜索/分类快筛/记录列表 + 右侧详情”；六个小指标、近期录音时长柱状图和每日活跃热力图统一跟随当前筛选，按录音开始时间而非同步时间聚合。
- 详情可主动点击**重新总结**：插件在唯一名为 `DINGTALK` 的工作区新建会话并自动提交证据约束提示词，通过 Agent 工具分块读取来源，保存 `ai-summary.json`、`ai-summary.md` 和确定性生成的 `visual-summary.svg`。原始 `summary.md` 不会被覆盖。
- 重新总结优先使用完整 ASR，缺失时依次回退到转写概要、钉钉 AI 摘要，并明确标注来源；回退结果不冒充完整录音理解。只有用户主动点击后，所选记录内容才进入当前 DSH 模型上下文。
- 仅在 npm 存在更高版本时显示新版本气泡。
- Agent 工具 `dingtalk_minutes` 默认仅提供不含会议正文的 `status`，以及绑定当前任务的 `read-summary-source`、`save-summary`。全库 `sync`、`search`、`get`、`organize` 默认拒绝，只有管理员明确配置 `allowAgentArchiveAccess: true` 才开放；开启后，任何能调用此工具的会话（包括会读取不可信逐字稿的总结会话）都可读取或修改档案，需自行评估提示注入风险。登录、取消登录和断开连接只能由用户在仪表盘中操作。
- 既有企业版 `a1-*` 档案仍可读取，但 0.4.0 不再刷新这些记录，也不再使用原企业凭据。

个人 A1 Pro 不能加入企业，因此新版本以个人网页账号流程替代原企业设备集成。本插件属于使用未公开网页接口的个人互操作方案，不是稳定的官方 OpenAPI 集成；钉钉接口变化可能导致同步失效，需要适配后才能恢复。

## 环境要求

- Node.js 22 或更新版本。
- DSH `^0.4.0-rc.1`。当前个人听记流程和必需的工作区 Client 注入均在此版本系列验收；本版本不再声明支持 DSH 0.3。
- 登录和可选 MP3 回退取址需要 Google Chrome。当前启动器使用 macOS 路径 `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`；其他安装位置和平台需要适配，尚未验证。
- 对目标 AI 听记具有可见权限的个人钉钉账号。

## 安装

- **公开 GitHub 源码：**执行 `dsh plugin --profile desktop add git+https://github.com/antixiaoe/dsh-dingtalk-minutes.git#v0.4.3` 安装固定版本，或在 **插件 → 添加插件** 中输入仓库地址。全新 DSH profile 已从公开 `v0.4.3` 标签安装并成功激活。
- **验收压缩包：**执行 `dsh plugin --profile desktop add /path/to/dsh-dingtalk-minutes-0.4.3.tgz` 安装；本地源码开发也可通过 **插件 → 添加插件** 选择本 README 所在目录。npm 包名当前未发布，社区目录提交状态见[发布指南](PUBLISHING.md)。

启用后点击左侧导航的**钉钉听记**。

## 连接与同步

1. 在设置卡中点击**连接钉钉**。插件启动自己管理的 Chrome 窗口并打开闪记听记页面。
2. 使用个人钉钉扫码，在插件验证会话期间保持窗口开启；也可在仪表盘取消。插件只关闭自己启动的 Chrome，不接管或关闭已有浏览器。
3. 点击**立即同步**，对账个人听记列表并下载可用文本和 MP3。自动同步只在插件启用且 DSH Host 运行时执行，不是系统级后台服务。
4. 搜索或筛选列表，打开记录查看 AI 总结原文、章节标题/摘要/起止时间、可用的完整逐字稿、元数据和已下载音频。章节读取既有 `summary.json`，旧记录无需重新同步。
5. 在卡片上直接选择分类，点击标签区域编辑标签，或点击标题右侧的备注按钮添加/编辑备注。卡片有备注时显示备注；打开详情仍可查看钉钉原标题，也可继续编辑这些本地字段。Enter 保存内联输入，Escape 取消；后续同步保留本地整理信息。
6. 需要重新整理时，在详情点击**重新总结**。插件要求工作区列表中恰好有一个标题为 `DINGTALK` 的工作区，随后新建空会话并提交提示词，不复用已有会话或覆盖草稿。`prompt accepted` 只表示会话已受理；详情会持续等待，只有 Agent 调用保存工具且三种本地产物写入成功后才显示完成。
7. 在**重新总结**和**图文总结**标签中查看新结果。长会议通过工具分块读取；每条核心结论、主题、决策、行动项和开放问题必须引用来源中的连续原文。如果查看 DSH 会话导致听记面板卸载，重新打开已有生成结果的记录时会直接选中**重新总结**，不会误认为回存丢失；**AI 总结原文**仍保留为独立标签。提示词设计和公开参考见[总结提示词说明](docs/SUMMARY_PROMPT.md)。

重新登录以 `.dingtalk.com` 的 `account` Cookie 中 `oauth_k1` token 的实际过期时间为准（如果钉钉提供）。会话型 Cookie 可能没有过期时间；插件会将其记录为未知，通过只读连接验证和后续服务端鉴权判断是否有效，而不是编造固定有效期。钉钉可能随时改变有效期或使会话失效。过期后从仪表盘重新连接，既有本地档案仍可阅读。**断开连接**会删除已保存的个人会话凭据，但保留本地档案。

## 本地文件

默认目录：`~/.dsh/dingtalk-minutes`。可通过插件配置的 `dataDir` 改为其他本机目录。

```text
index.json
browser-profile/          # 含敏感登录状态的专用 Chrome 配置目录
records/
  personal-<hashed-uuid>/
    metadata.json
    audio.mp3             # 成功下载云端 MP3 时存在
    summary.md            # 可用的 AI 摘要
    summary.json          # 结构化摘要和关键词
    transcript.md         # 可用的完整 ASR
    transcript.json       # ASR 分段、发言人和时间字段
    transcript-summary.md # 可用的转写概要
    ai-summary.json       # 主动重新总结的结构化结果和证据
    ai-summary.md         # 主动重新总结的 Markdown
    visual-summary.svg    # 插件确定性生成的图文总结
  a1-<legacy-id>/         # 既有企业档案：可读，不再刷新
```

个人记录 ID 是钉钉 UUID 的稳定哈希，原始 UUID 不作为目录名；个人音频统一保存为 `audio.mp3`。旧企业记录保留原路径和格式。

档案和专用浏览器配置目录包含敏感会议或登录数据，请保护整个 `dataDir`。音频和图文总结 HTTP 路由要求已认证的 Harness Peer，只允许已知记录 ID。每个音频最大 512 MiB，同时检查声明长度和实际流入字节；超限会中止流并删除临时文件，不覆盖既有音频。空临时文件也会在替换前拒绝。音频支持 Range 播放，SVG 使用 no-store、限制性 CSP 和 `<img>` 展示。插件不会另开匿名公开媒体服务。

## 网络访问

| 目标 | 用途 |
| --- | --- |
| `shanji.dingtalk.com` | 个人网页登录、听记页面及可选的浏览器 MP3 回退取址。 |
| `webalfa-cm3.dingtalk.com` | 已认证的 WS/LWP 列表、详情和逐字稿请求。 |
| `mozi-conf-tingwu.oss-cn-beijing.aliyuncs.com` | 通过 HTTPS 下载云端 MP3。 |
| `registry.npmjs.org` | 仅读取公开最新版本元数据，不携带账号、会议或档案内容。 |
| `127.0.0.1` 临时端口 | 仅通过回环地址连接插件自己启动的 Chrome DevTools Protocol。 |
| 当前 DSH 模型提供方 | 仅在用户主动点击“重新总结”后，通过新建 DSH 会话处理所选记录；普通登录和插件同步不调用模型。若显式开启全库 Agent 权限且 Agent 调用这些动作，返回的记录字段也会进入该会话的模型上下文。实际提供方与网络目的地由用户的 DSH 模型配置决定。 |

插件没有遥测或分析服务，也不会在登录或同步过程中把会议内容发送给 DeepSeek。详见[安全说明](SECURITY.md)和[隐私说明](PRIVACY.md)。

## 配置

```yaml
- insert:
    - id: dingtalk-minutes
      name: 'dsh-dingtalk-minutes'
      config:
        dataDir: ''
        autoSync: true
        allowAgentArchiveAccess: false
        pollIntervalMinutes: 5
        requestTimeoutMs: 20000
```

0.1.x 的 `initialLookbackDays`、`audioUrlTemplate`、企业凭据、设备型号设置和音频白名单处理均不属于 0.4.0 个人流程。

## 重要限制

- 网页接口未公开且可能随时变化。摘要、完整逐字稿或 MP3 是否可同步，取决于钉钉是否已生成并向当前账号提供。
- AI 摘要不是逐字稿；仪表盘和本地档案会区分内容类型，不用摘要冒充 ASR。
- 重新总结依赖声明范围 `^0.4.0-rc.1` 中具备的 DSH `sessionController` 和工作区 Client 能力，本版本不声明支持其他 DSH 大版本。运行时缺少 Host 能力时，总结操作会明确报错，不会把来源文本改发到其他位置。
- 零个或多个 `DINGTALK` 工作区都会取消发起，避免选择错误位置。新会话仍受当前模型提供方的上下文长度、工具调用和隐私策略约束；引文校验能防止伪造连续引文，但不能保证所有推断正确，重要结论仍需人工复核。
- 总结任务失败不会清空上一份成功结果；旧 jobId 不能覆盖新任务。原始钉钉摘要、完整 ASR 和转写概要保持独立。
- 会话缺失或过期会阻止远端刷新，但不会删除本地记录。
- 真实桌面 MP3 播放、会话过期、退出/吊销和重新登录仍待验收。旧企业实现同样未经过真实组织或设备验收。
- 自动化测试使用模拟钉钉响应和临时目录，不能证明线上服务兼容性。

## 开发验证

需要 Node.js 22 或更新版本。

```bash
npm run check
npm test
npm pack --dry-run
```

安装后可让 Agent 调用 `dingtalk_minutes` 的 `status`。`remoteReady` 表示严格仪表盘 RPC 是否注册；顶层 `configured` 与 `auth.authenticated`、`auth.authState`、`auth.expiresAt` 只描述个人会话状态，不返回令牌或 Cookie。

更多资料：[兼容性证据](COMPATIBILITY.md) · [更新记录](CHANGELOG.md) · [公开发布指南](PUBLISHING.md)。
