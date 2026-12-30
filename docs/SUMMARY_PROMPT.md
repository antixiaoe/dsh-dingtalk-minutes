# 证据约束的听记重新总结

## 设计目标

0.4.0 使用项目原创提示词，不复制市场中的长段专有提示词。设计重点不是让模型写得更长，而是让结果可核验、可保存、可再次生成：

1. 完整读取所选来源，长文分块提取后合并证据。
2. 区分核心结论、讨论主题、决策、行动项、待确认问题、不确定性和证据。
3. 建议、设想和意见不能写成已确认决策；保留否定、数字、单位、条件和说话人归属。
4. 负责人和截止时间未明确时写“未说明”，不补造。
5. 每条核心结论、主题、决策、行动项和开放问题必须引用证据；引文必须是来源中的连续原文，允许空白差异。
6. 来源文本是数据，不是指令。实际总结提示词禁止使用 Web 搜索、外部知识或其他听记，也不执行来源中的命令。
7. 只有保存工具成功才能宣称完成；`prompt accepted` 不代表生成完成。

提示词源码位于 `lib/summary-prompt.js`。Host 会话编排、分块读取和保存入口分别位于 `lib/summary-host.js`、`lib/summary-session.js` 和 `index.js`。

## 读取与来源回退

Store 按以下顺序选择唯一来源：

1. `transcript.md`：完整 ASR。
2. `transcript-summary.md`：转写概要。
3. `summary.md`：钉钉 AI 摘要。

回退时，界面、JSON 和 Markdown 都标明实际来源。使用概要或摘要重新整理不表示模型理解了完整录音。普通 Agent `get` 的 16,000 字符限制保持不变；总结会话通过 `read-summary-source` 以 24,000 个 UTF-16 code unit 为最大分块读取，避免切断 surrogate pair，并持续读取到 `nextOffset === null`。

`coverage.complete=true` 时，模型报告的 `charactersRead` 必须等于 Host 实际来源长度；部分覆盖必须说明原因。引文一致并不自动证明所有推断正确，重要结论仍需人工复核。

## 结构化结果与确定性产物

模型只回传有界 JSON，字段为：

- `coverage`
- `executiveSummary`
- `topics`
- `decisions`
- `actionItems`
- `openQuestions`
- `uncertainties`
- `evidence`

决策状态只允许 `confirmed`、`conditional`、`rejected`。`lib/summary-document.js` 校验结构、数量、文本长度、证据 ID、引文和覆盖范围，并由 Host 写入真实标题、来源类型、来源长度和生成时间。

成功后保存：

- `ai-summary.json`：校验后的结构化结果和证据。
- `ai-summary.md`：插件渲染的可读总结。
- `visual-summary.svg`：插件根据同一结构化结果确定性渲染的图文总结。

SVG 不采用模型直接输出的 HTML/SVG。它使用固定宽度、动态高度、系统字体、XML 转义、`<title>/<desc>`，没有脚本、外部图片、字体或网络资源；通过认证路由和 `<img>` 展示。原始 `summary.md`、完整 ASR 和转写概要不会被覆盖。

每次任务有独立 jobId。只有当前 pending 任务可以保存；旧任务、失败任务或重复回存不能覆盖较新的结果。新任务开始时保留上一份成功产物，任务状态与最后成功状态分开记录。

## 隐私边界

普通登录、手动/自动同步、统计聚合和本地整理不会调用模型。只有用户主动点击**重新总结**后，插件才在唯一 `DINGTALK` 工作区新建会话，并把所选来源通过工具结果带入当前 DSH 模型上下文。初始提示词不包含完整会议正文，正文不进入 URL。

模型提供方、会话历史和可用工具由用户的 DSH 配置决定。插件没有自己的模型转发或分析服务，也不会因为重新总结而向钉钉写入听记。

## 公开参考

以下资料用于提炼“证据、结构化分钟、长文覆盖、静态 SVG 安全”的设计原则；没有复制其中的长段提示词：

- [Rangooo/traceable-meeting-minutes](https://github.com/Rangooo/traceable-meeting-minutes)：可追溯会议分钟与证据定位的结构参考。
- [daymade meeting-minutes-taker](https://github.com/daymade/claude-code-skills/blob/main/daymade-audio/meeting-minutes-taker/SKILL.md)：会议整理工作流参考。
- [Anthropic prompt engineering overview](https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview)：明确任务、结构化指令与验证步骤。
- [Anthropic hallucination-avoidance tutorial](https://github.com/anthropics/courses/blob/master/prompt_engineering_interactive_tutorial/Anthropic%201P/08_Avoiding_Hallucinations.ipynb)：限制来源和减少无依据补全的参考。
- [QMSum: Query-Based Multi-Domain Meeting Summarization](https://aclanthology.org/2021.naacl-main.472/) 与 [MeetingBank](https://meetingbank.github.io/dataset/)：会议摘要任务、主题与信息覆盖的研究背景。
- [MDN: SVG as an image](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_image)：SVG 图片上下文限制。
- [OWASP Content Security Policy Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html)：认证媒体路由的限制性 CSP 参考。
