[English](README.md) | 中文

# 钉钉听记 · DingTalk Minutes

**让 DingTalk A1 Pro 录音自动回到你的本地资料库。**

不再手动逐条导出。录音上传到个人钉钉 AI 听记后，这款 DeepSeek Harness 插件可以把云端 MP3、完整逐字稿、章节和 AI 摘要同步到本机，变成一座可搜索、可分类、可持续整理的私人录音资料库。

**个人版即可使用：无需加入企业组织，无需 AppKey/AppSecret，也无需申请企业 OpenAPI 权限。**

![DingTalk A1 Pro 录音、逐字稿与 AI 总结自动归档到本机的工作流程](docs/preview.png)

*工作流程示意图，不包含真实会议数据。本插件是非官方社区项目，与钉钉、阿里巴巴或 DeepSeek 无隶属或背书关系。*

## 为什么选择 DingTalk Minutes

- **告别手动导出**：录音上传到钉钉后，在 DSH 运行期间自动同步，默认每 5 分钟检查一次。
- **一次同步，完整归档**：同时保存原始 MP3、逐字稿、发言人、章节、待办和钉钉 AI 摘要，不再只剩一段文字。
- **本地也能快速找到**：全文搜索，按月份、日期、分类筛选；分类、标签和备注都能直接在卡片上编辑。
- **你的资料由你保管**：档案保存在自己的电脑，个人会话凭据进入 DSH 凭据存储，插件没有遥测服务。
- **不止收藏，还能再利用**：需要时主动发起重新总结，生成新的文字总结和图文总结，原始内容始终保留。
- **旧记录不会白同步**：远端没有变化的文本和音频会按指纹跳过，避免每次重复下载整个资料库。

## 三步开始使用

### 1. 安装插件

在 DSH 的 **插件 → 添加插件** 中输入：

```text
https://github.com/antixiaoe/dsh-dingtalk-minutes
```

也可以使用命令行：

```bash
dsh plugin --profile desktop add git+https://github.com/antixiaoe/dsh-dingtalk-minutes.git
```

启用后，点击左侧导航的**钉钉听记**。

### 2. 连接个人钉钉

在插件设置中点击**连接钉钉**，用个人钉钉扫码。插件使用自己启动的专用 Chrome 窗口完成登录，不接管你的日常浏览器，也不需要企业管理员授权。

### 3. 同步录音

点击**立即同步**。之后只要插件保持启用且 DSH 正在运行，就会按设定间隔自动检查个人听记列表；DSH 退出后不会作为系统后台服务继续同步。

打开任意记录，即可查看本地音频、AI 总结原文、章节、完整逐字稿、发言人和归档文件。

## 把录音变成可管理的资料

### 搜索与整理

- 全文搜索标题、逐字稿、摘要、重新总结、标签和备注。
- 使用未分类、会议、访谈、课程、灵感、其他六个固定分类；旧自定义分类保留到主动修改该记录时。
- 在卡片上直接编辑标签和备注。卡片优先展示备注，详情始终保留钉钉原标题。
- 按月份或日历日期范围筛选，并查看与当前筛选联动的录音指标、时长柱状图和活跃热力图。

### 原始内容完整保留

```text
index.json
browser-profile/          # 含敏感登录状态的专用 Chrome 配置目录
records/
  personal-<hashed-uuid>/
    metadata.json
    audio.mp3             # 云端 MP3
    summary.md            # 可读的钉钉 AI 摘要
    summary.json          # 结构化章节、关键词和待办
    transcript.md         # 完整逐字稿
    transcript.json       # 分段、发言人和时间字段
    transcript-summary.md # 转写概要
    ai-summary.json       # 主动重新总结的结构化结果
    ai-summary.md         # 主动重新总结的文字版
    visual-summary.svg    # 本地图文总结
  a1-<legacy-id>/         # 旧企业档案：可读，不再刷新
```

默认保存到 `~/.dsh/dingtalk-minutes`，可通过 `dataDir` 修改。个人记录 ID 使用钉钉 UUID 的稳定哈希，不把原始 UUID 用作目录名。

### 需要不同视角时，重新总结

在详情点击**重新总结**，插件会在唯一名为 `DINGTALK` 的工作区新建会话，优先读取完整 ASR，生成：

- `ai-summary.md`：新的文字总结；
- `ai-summary.json`：结论、主题、决策、行动项、开放问题和证据；
- `visual-summary.svg`：由插件本地生成的图文总结。

只有主动点击后，所选记录才会进入当前 DSH 模型上下文。长文通过分块读取，核心结论必须引用连续原文；原始 `summary.md` 不会被覆盖，失败也不会清空上一份成功结果。

## 隐私与安全

- `oauth_k1` 会话和必需 Cookie 只写入 DSH 凭据存储，不进入档案、日志、状态响应或 Agent 输出。
- 本地档案和 `browser-profile/` 包含敏感内容，请保护整个 `dataDir`。
- 音频和图文总结路由要求已认证的 Harness Peer，不开放匿名公共媒体服务。
- 音频仅从限定域名通过 HTTPS 下载，不向媒体服务器转发 OAuth 或 Cookie；每个文件限制 512 MiB，同时检查声明长度和实际流入字节。
- Agent 默认只能查看非正文状态和处理当前总结任务。全库 `sync`、`search`、`get`、`organize` 仅在管理员明确设置 `allowAgentArchiveAccess: true` 后开放；开启前应评估不可信逐字稿带来的提示注入风险。
- 普通登录和同步不会把会议内容发送给 DeepSeek。重新总结使用哪个模型提供方，取决于你的 DSH 配置。

详见[安全说明](SECURITY.md)和[隐私说明](PRIVACY.md)。

## 环境要求

- Node.js 22 或更新版本。
- DSH `^0.4.0-rc.1`。
- 对目标 AI 听记具有可见权限的个人钉钉账号。
- 登录和可选 MP3 回退取址需要 Google Chrome。当前启动器使用 macOS 路径 `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`；其他安装位置和平台需要适配，尚未验证。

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
        audioDownloadTimeoutMinutes: 10
```

`audioDownloadTimeoutMinutes` 独立于普通接口超时，覆盖 MP3 响应头和完整响应体下载，默认 10 分钟；网络较慢时可调整为最长 60 分钟。

重新登录以钉钉实际会话有效期为准。会话型 Cookie 可能没有过期时间，插件会如实记录为未知，而不是编造固定期限。过期后重新连接即可，既有本地档案仍可阅读；**断开连接**会删除已保存的个人会话凭据，但保留档案。

## 网络访问

| 目标 | 用途 |
| --- | --- |
| `shanji.dingtalk.com` | 个人网页登录、听记页面及可选的浏览器 MP3 回退取址。 |
| `webalfa-cm3.dingtalk.com` | 已认证的 WS/LWP 列表、详情和逐字稿请求。 |
| `mozi-conf-tingwu.oss-cn-beijing.aliyuncs.com` | 通过 HTTPS 下载云端 MP3。 |
| `registry.npmjs.org` | 仅读取公开最新版本元数据。 |
| `127.0.0.1` 临时端口 | 仅连接插件自己启动的 Chrome DevTools Protocol。 |
| 当前 DSH 模型提供方 | 仅在主动点击“重新总结”后处理所选记录；普通登录和同步不调用模型。 |

## 重要限制

- 本插件使用个人网页的未公开接口，不是稳定的官方 OpenAPI 集成；钉钉接口变化可能导致同步暂时失效，需要适配后恢复。
- 摘要、完整逐字稿或 MP3 是否可同步，取决于钉钉是否已经生成并向当前账号提供。AI 摘要不会被冒充为逐字稿。
- 当前个人流程以 **DingTalk A1 Pro 与个人 AI 听记**为实际使用场景；其他设备、账号类型和平台不应默认视为已经验证。
- 自动化测试使用合成数据。真实账号验收记录、已知限制和未完成项目集中保存在[兼容性证据](COMPATIBILITY.md)，不占用产品首页。

## 开发与贡献

```bash
npm run check
npm test
npm pack --dry-run
```

欢迎通过 [Issues](https://github.com/antixiaoe/dsh-dingtalk-minutes/issues) 反馈兼容性问题或提出改进建议。请不要在 Issue 中提交 Cookie、令牌、签名媒体地址或真实会议内容。

更多资料：[兼容性证据](COMPATIBILITY.md) · [更新记录](CHANGELOG.md) · [公开发布指南](PUBLISHING.md)。

**如果这款插件帮你省下了手动整理录音的时间，欢迎给仓库一个 Star，让更多人发现它。**
