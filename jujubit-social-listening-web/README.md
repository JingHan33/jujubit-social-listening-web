# Jujubit 舆情监测与社媒监听工作台

这是一个本地浏览器运行的 Jujubit social listening 与 public opinion monitoring MVP。

它的目标不是自动抓取数据，而是先把人工社媒研究流程做清楚：手动收集公开视频案例，判断情绪和风险，整理关键词库与监听对象，观察竞品，并生成可复制的 Markdown 周报/舆情简报/内容测试计划。

## 1. 项目定位

Jujubit 是一个 AI-powered 产品，帮助用户从文字、图片或草图创建 custom figurines、art toys、tabletop miniatures、keycaps 和 personalized gifts，并转化为实体 3D printed products。

这个工具用于社媒运营和市场研究场景，帮助实习生或运营同学：

- 手动收集公开社媒样本
- 记录内容形式、主题、用户痛点和内容机会
- 判断舆情情绪、风险等级和回应优先级
- 跟踪竞品内容和用户反馈
- 管理关键词库和监听对象
- 生成周报、舆情简报和内容测试计划

## 2. 当前版本功能

当前版本是 v0.4，主要功能包括：

- 案例录入与案例库管理
- URL pattern 平台识别
- 重复 URL 提醒
- taxonomy 下拉分类
- engagement score 自动计算
- risk score 自动风险评分
- keyword match 自动关键词命中
- sample quality score 样本质量评分
- suggested priority 建议优先级
- 平台搜索入口生成器
- 每周采样计划建议
- localStorage 本地保存
- CSV 导入/导出
- 舆情字段：mention type、sentiment、risk level、risk type、urgency、brand relevance
- 舆情预警中心 Alert Center
- 关键词库 Keyword Library
- 监听对象库 Monitoring Targets
- 竞品监控字段 Competitor Watch
- 内容机会字段 Content Opportunity
- 数据统计与分布计数
- 三类 Markdown 报告生成

## 2.1 v0.4 半自动化能力

v0.4 的重点是“自动分析，不自动抓取”。

新增半自动化模块包括：

- 风险优先队列：根据情绪、风险等级、紧急程度、品牌相关性和敏感风险类型计算 risk score。
- 关键词命中：读取关键词库，自动匹配案例标题、hook、CTA、notes、takeaway、竞品字段和舆情字段。
- 字段补全提醒：提示哪些案例缺少 topic、content format、sentiment、takeaway 或回应建议。
- 每周采样计划：根据关键词库、监听对象、低覆盖 topic 和高频风险类型生成手动采样建议。
- 平台搜索入口生成器：根据关键词生成 TikTok、Reddit、YouTube、Pinterest、小红书和 Instagram 的搜索入口。
- 报告增强：周报、舆情简报和内容测试计划会引用 risk score、关键词命中和建议优先级。

注意：搜索入口生成器只生成链接。用户点击链接后自行查看平台页面，工具不会自动访问、抓取或读取页面内容。

## 3. 为什么现在不做爬虫/API

这个 MVP 明确不做：

- web scraping
- browser automation
- TikTok scraping
- Instagram scraping
- Xiaohongshu scraping
- Reddit API
- YouTube API
- backend server
- database
- login
- cloud deployment
- external AI API

原因是：当前阶段的重点是验证研究流程和字段设计，而不是一开始就做高维护成本、高合规风险的自动化采集。

URL 自动识别只基于你粘贴的 URL 字符串做 pattern matching，例如 `tiktok.com` 识别为 TikTok。工具不会访问该 URL，也不会读取网页内容。

## 4. 如何使用案例录入

打开：

```text
web/index.html
```

使用步骤：

1. 找到一个公开社媒案例。
2. 复制 URL 到「链接 URL」字段。
3. 工具会尝试自动识别平台。
4. 填写来源账号、发布时间、标题/文案和可见数据。
5. 选择内容形式、主题、Hook、CTA、用户痛点和提及类型。
6. 填写舆情判断、竞品观察和内容机会字段。
7. 写下为什么有效、Jujubit 可借鉴点和备注。
8. 点击「保存案例」。
9. 在「案例库」里搜索、筛选、编辑、删除或打开原链接。

## 5. 如何做舆情判断

每条案例新增这些舆情字段：

- `mention_type`：提及类型，例如 brand mention、competitor mention、category discussion。
- `sentiment`：情绪判断，positive、neutral、negative、mixed、unclear。
- `sentiment_reason`：为什么这样判断。
- `risk_level`：风险等级，none、low、medium、high、critical。
- `risk_type`：风险类型，例如 trust、copyright、privacy、misinformation。
- `urgency`：处理优先级，例如 monitor only、prepare response、escalate。
- `brand_relevance`：和 Jujubit 的相关性。
- `recommended_response`：建议回应方向。

舆情预警中心使用简单规则，不使用 AI：

- high 或 critical 触发高风险提醒。
- negative 且 direct brand relevance 触发品牌负面提醒。
- prepare response 或 escalate 触发回应提醒。
- copyright、privacy、trust、misinformation 触发敏感风险提醒。
- 多条负面样本集中在同一 topic 或 risk type 时触发模式提醒。

## 6. 如何维护关键词库

「关键词库 Keyword Library」用于管理手动搜索和日常监听的关键词组。

每组包含：

- keyword group name
- keyword group type
- keywords
- platforms to check
- search notes
- priority

可以新增、编辑、删除关键词组，并导出 CSV 或 JSON。

建议关键词组：

- Brand Keywords：Jujubit、juju bit、jujubit ai
- Category Keywords：AI figurine、custom figurine、3D printed gift
- Use Case Keywords：pet figurine、DND miniature、custom keycap
- Pain Point Keywords：too expensive、does not look like me、no 3D modeling skills
- Risk Keywords：scam、fake、copyright、stolen art、bad quality
- Competitor Keywords：Hero Forge、Bambu Lab、Etsy custom figurine

## 7. 如何维护监听对象库

「监听对象库 Monitoring Targets」用于定义你到底要观察什么，避免随机收集。

每个对象包含：

- target type
- target name
- target keywords
- target platforms
- tracking purpose
- priority
- status
- owner notes

适合记录：

- 自有品牌 Jujubit
- 竞品
- 关键词簇
- 用户痛点
- 风险话题
- 平台社区
- 创作者
- 趋势

## 8. 如何使用竞品监控字段

每条案例可以记录竞品信息：

- competitor name
- competitor category
- content angle
- offer or product
- audience reaction
- competitor strength
- competitor weakness
- jujubit counter angle

这些字段用于把普通案例转化为 positioning insight。例如看到竞品在 DND miniature 上很强，可以记录它的强项、评论里的用户反应，以及 Jujubit 可以切入的角度。

## 8.1 如何使用半自动化助手

「半自动化助手 Semi-Automation Assistant」在页面上方。

建议用法：

1. 先维护关键词库和监听对象库。
2. 手动录入或导入一批案例。
3. 查看风险优先队列，优先复核 risk score 高的案例。
4. 查看关键词命中，判断哪些关键词组正在反复出现。
5. 查看字段补全提醒，把重要案例的空字段补齐。
6. 查看每周采样计划，决定下一轮要检查的平台、关键词和监听对象。
7. 使用平台搜索入口生成器打开各平台搜索页面，人工筛选值得记录的公开案例。

自动字段说明：

- `risk_score`：0 到 100 的规则风险分。
- `risk_score_label`：none、low、medium、high、critical。
- `matched_keyword_groups`：命中的关键词组。
- `matched_risk_keywords`：命中的风险关键词。
- `sample_quality_score`：样本字段完整度和分析价值评分。
- `suggested_priority`：low、medium、high。

## 9. 如何生成周报/舆情简报/内容计划

「报告生成 Report Generator」会根据当前本地数据生成三类 Markdown：

1. 周度洞察摘要 Weekly Insight Summary
2. 舆情简报 Public Opinion Brief
3. 内容测试计划 Content Test Plan

每个报告都有「生成」和「复制 Markdown」按钮。报告是规则生成，不调用外部 AI API。

建议工作流：

1. 每周收集样本。
2. 更新关键词库和监听对象。
3. 检查舆情预警中心。
4. 生成周报和舆情简报。
5. 把 Markdown 粘贴到文档或汇报材料中继续人工润色。

## 10. 数据存储与 CSV 备份提醒

数据保存在当前浏览器的 localStorage。

这意味着：

- 换浏览器后看不到数据。
- 清理浏览器数据可能会丢失记录。
- 团队协作需要导出 CSV/JSON 后分享。
- 正式长期使用前应考虑数据库或协作工具。

请定期导出：

- 案例 CSV
- 关键词库 CSV/JSON

## 11. 后续自动化路线图

推荐路线图：

- v0.1 本地手动录入与案例管理
- v0.2 研究工作流增强：research brief、样本质量、user voice、content ideas
- v0.3 舆情监测增强：sentiment、risk、alert center、public opinion brief
- v0.4 半自动化增强：risk score、keyword match、search link generator、sampling plan
- v0.5 报告生成增强与 leader 版导出
- v1.0 自动化采集评估：Reddit/YouTube API、第三方工具、合规评估

全自动化只应在流程被验证、字段稳定、合规边界明确后再评估。
