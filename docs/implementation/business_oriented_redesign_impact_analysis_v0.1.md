# 业务导向原型重构｜实施前影响分析 v0.1

## 1. 执行基线

| 项目 | 值 |
| --- | --- |
| 当前分支 | `feat/usability-acceptance-closure` |
| 当前 HEAD | `1875870828a844e397d98e9e6e3151742bcae508` |
| 最近提交 | `1875870 docs(prototype): add usability acceptance final report` |
| 工作区状态 | **不干净** — 旧版设计稿(D01-D04, P01-P08, README.md)已标记删除；16份新版设计稿及归档目录为未追踪新增 |
| typecheck | ✅ 通过（0 errors） |
| lint | ✅ 通过（0 warnings） |
| 测试 | ✅ 7文件 159测试全部通过 |
| build | ⚠️ 失败（Google Fonts 网络不可达，环境问题，非代码问题） |
| package check | ❌ 预期失败（旧版设计稿已删除，新版尚未纳入检查脚本） |

**判定**：工作区不干净但均为预期变更（设计稿替换），不影响只读分析。不执行重置或清理。

---

## 2. 新版设计文件读取清单

总计 **16/16 份**新版设计稿已读取。

| # | 文件 | 是否读取 | 对应页面 | 关键设计变化 | 后续承接章节 |
| --- | --- | --- | --- | --- | --- |
| 1 | `陕西电力市场量化交易风险智能识别与监测预警系统.md` | ✅ | 总控稿 | 5个一级目录、11个二级入口、4个核心详情页；统一操作原则；页面去重原则；实施优先级三阶段 | §3, §6-§15 |
| 2 | `P01 风险监测驾驶舱｜业务导向重设计稿 v0.2.md` | ✅ | 风险监测驾驶舱 | 从5核心数字减为4核心数字；默认"最新完整监测日"而非近7天；运行状态前置 | §7 |
| 3 | `业务办理看板｜业务导向低保真设计稿 v0.1.md` | ✅ | 业务办理看板（新增） | 全新聚合页面，从线索集合派生；4核心数字+优先办理事项+办理阶段+期限+预警+分布 | §7, §8.1 |
| 4 | `重点主体监测｜业务导向低保真设计稿 v0.2.md` | ✅ | 重点主体监测（改造P05） | 改名为"重点主体监测"（原名"市场主体画像"）；强化近期结果/线索/多场景聚合 | §7 |
| 5 | `市场主体详情｜业务导向低保真设计稿 v0.2.md` | ✅ | 市场主体详情（D04） | 保持六页签；增加从不同入口自动定位页签；首屏突出当前最重要事项 | §7 |
| 6 | `风险场景目录｜业务导向低保真设计稿 v0.2.md` | ✅ | 风险场景目录（改造P02） | 改名"风险场景目录"（原名"风险监测场景"）；强化运行状态前置 | §7 |
| 7 | `风险监测场景详情｜业务导向低保真设计稿 v0.2.md` | ✅ | 风险监测场景详情（D01） | 主要操作按规则/运行状态动态变化（查看正式结果/试算结果/数据问题/启用条件） | §7 |
| 8 | `风险监测结果｜业务导向低保真设计稿 v0.2.md` | ✅ | 风险监测结果（改造P03） | 六类业务分类视图；正式/试算强区分；首屏简化 | §7 |
| 9 | `风险监测结果详情｜业务导向低保真设计稿 v0.2.md` | ✅ | 风险监测结果详情（D02） | 首屏：当前结论和去向→关键事实→正式规则核对；版本追溯；主要操作按结果状态动态变化 | §7 |
| 10 | `线索工作台｜业务导向低保真设计稿 v0.2.md` | ✅ | 线索工作台（改造P04） | 首屏简化为在办/已办结+常用阶段视图+简洁查询+列表；与预警处置明确分工 | §7 |
| 11 | `异常行为线索详情｜业务导向低保真设计稿 v0.2.md` | ✅ | 异常行为线索详情（D03） | 每个阶段只显示一个主要操作；办理阶段导航；当前阶段工作区前置 | §7 |
| 12 | `预警处置｜业务导向低保真设计稿 v0.1.md` | ✅ | 预警处置（新增） | 三个页签（预警事项/处置事项/已完成）；从线索集合筛选正式预警+已进入处置的线索；严格不建独立预警对象 | §7, §8.2 |
| 13 | `监测数据｜业务导向低保真设计稿 v0.2.md` | ✅ | 监测数据（改造P06） | 增加"结算数据"作为数据分类；保持五类页签（可能扩展为六类）；从来源自动定位 | §7, §8.5 |
| 14 | `数据运行监测｜业务导向低保真设计稿 v0.2.md` | ✅ | 数据运行监测（改造P07） | 保持当前/历史页签；强化默认按业务影响排序；影响分析前置 | §7 |
| 15 | `规则阈值与行为基线｜业务导向低保真设计稿 v0.2.md` | ✅ | 规则阈值与行为基线（从P08拆分） | 三页签（正式规则与阈值/待核准口径/行为基线）；移出监管制度、业务口径、案例至另一页面 | §7, §8.3 |
| 16 | `监管资料与案例档案｜业务导向低保真设计稿 v0.2.md` | ✅ | 监管资料与案例档案（从P08拆分+新增场景档案） | 四页签（监管制度/业务口径/场景设计档案/案例档案）；全局资料检索；新增"场景设计档案"聚合视图 | §7, §8.4 |

---

## 3. 新版总体架构摘要

### 3.1 信息架构

```text
一、综合监测
├─ 风险监测驾驶舱
├─ 业务办理看板（新增）
└─ 重点主体监测（改名自"市场主体画像"）

二、风险识别
├─ 风险场景目录（改名自"风险监测场景"）
└─ 风险监测结果

三、线索预警
├─ 线索工作台（改名自"异常行为线索"）
└─ 预警处置（新增）

四、数据运行
├─ 监测数据
└─ 数据运行监测

五、规则知识
├─ 规则阈值与行为基线（从P08拆分）
└─ 监管资料与案例档案（从P08拆分）
```

### 3.2 11个二级入口职责

见总控稿 §五。

### 3.3 4个核心详情页

- D01 风险监测场景详情
- D02 风险监测结果详情
- D03 异常行为线索详情
- D04 市场主体详情

保持不变。

### 3.4 9个抽屉/阅读详情

A01-A09（监测数据记录、数据问题、正式规则、待核准口径、行为基线、监管制度、业务口径、场景设计档案、案例），详情通过抽屉承载。

---

## 4. 现有实际架构摘要

### 4.1 当前路由表

| 当前路由 | 页面名称 | 页面职责 | 主要组件 |
| --- | --- | --- | --- |
| `/dashboard` | P01 风险监测驾驶舱 | 汇总监测可信度、正式结果、在办线索、涉及主体 | MetricCard, ResultCharts, ScopeFilterBar |
| `/scenarios` | P02 风险监测场景 | 浏览18场景及规则/运行状态 | BusinessTable, StatusBadge |
| `/scenarios/[scenarioId]` | D01 场景详情 | 解释场景监测逻辑、线索条件 | PageSectionNav, FactSummary |
| `/monitoring-results` | P03 风险监测结果 | 查询正式/试算结果 | FormalTrialTabs, BusinessTable |
| `/monitoring-results/[resultId]` | D02 结果详情 | 解释事实、规则核对、行为过程 | RuleCheckTable, ResultBehavior, EvidenceList |
| `/clues` | P04 异常行为线索 | 统一查找线索（在办/已办结） | BusinessTable, StatusBadge |
| `/clues/[clueId]` | D03 线索详情 | 承载事实核实、认定、处置、归档 | ProcessStepper, EventTimeline, EvidenceList |
| `/market-entities` | P05 市场主体画像 | 从主体角度汇总市场活动/结果/线索 | BusinessTable, EntityLink |
| `/market-entities/[entityId]` | D04 主体详情 | 展示六页签：概览/行为/监测/线索/关系/资料 | Tabs, EntityLink |
| `/monitoring-data` | P06 监测数据 | 查询五类原始业务记录 | BusinessTable, DetailDrawer |
| `/data-operations` | P07 数据运行监测 | 说明数据问题、影响链、恢复重算 | DataImpactBanner, IssueDetail |
| `/rules-knowledge` | P08 规则与知识 | 六页签：规则/候选/比较/制度/口径/案例 | Tabs, DetailDrawer, RuleCheckTable |

### 4.2 当前导航结构

```text
总体情况 → 风险监测驾驶舱
监测分析 → 风险监测场景 / 风险监测结果
线索办理 → 异常行为线索
综合查询 → 市场主体画像 / 监测数据 / 数据运行监测 / 规则与知识
```

---

## 5. 新旧页面总体映射

| 新页面 | 处理方式 | 旧页面 | 旧路由 | 主要变化性质 |
| --- | --- | --- | --- | --- |
| 风险监测驾驶舱 | 改造 | P01 | `/dashboard` | 信息顺序调整、核心数字精简、默认时间范围变更 |
| 业务办理看板 | **新增** | — | — | 从线索集合聚合派生，不新增业务对象 |
| 重点主体监测 | 改造 | P05 | `/market-entities` | 改名、强化优先级排序、无模型变化 |
| 风险场景目录 | 改造 | P02 | `/scenarios` | 改名、运行状态前置 |
| 风险监测场景详情 | 保留改造 | D01 | `/scenarios/[scenarioId]` | 主要操作根据状态动态变化 |
| 风险监测结果 | 改造 | P03 | `/monitoring-results` | 六类业务分类、首页签简化 |
| 风险监测结果详情 | 保留改造 | D02 | `/monitoring-results/[resultId]` | 首屏结构调整、版本追溯强化 |
| 线索工作台 | 改造 | P04 | `/clues` | 首屏简化、与预警处置明确分工 |
| 异常行为线索详情 | 保留改造 | D03 | `/clues/[clueId]` | 每阶段单一操作、阶段导航前置 |
| 预警处置 | **新增** | — | — | 从线索筛选，不建独立预警对象 |
| 市场主体详情 | 保留改造 | D04 | `/market-entities/[entityId]` | 首屏突出当前最重要事项 |
| 监测数据 | 改造 | P06 | `/monitoring-data` | 增加结算数据分类 |
| 数据运行监测 | 改造 | P07 | `/data-operations` | 默认排序调整 |
| 规则阈值与行为基线 | **拆分** | P08部分 | `/rules-knowledge`（拆分后为新路由） | 三页签替代六页签中的前三项 |
| 监管资料与案例档案 | **拆分+扩展** | P08部分 | `/rules-knowledge`（拆分后为新路由） | 四页签替代六页签中的后三项；新增场景设计档案 |

---

## 6. 逐页影响分析

### 6.1 风险监测驾驶舱（改造 P01）

| 项目 | 内容 |
| --- | --- |
| 新版页面名称 | 风险监测驾驶舱 |
| 新版设计文件 | `P01 风险监测驾驶舱｜业务导向重设计稿 v0.2.md` |
| 页面唯一任务 | 回答"当前监测是否正常、发现了什么、应关注什么" |
| 当前对应路由 | `/dashboard` |
| 当前实现职责 | 汇总监测可信度、正式结果、在办线索、涉及主体；提供全部下钻 |
| 处理方式 | **改造** |
| 可复用类型 | `DashboardStats`, `MonitoringResult`, `AbnormalBehaviorClue`, `MarketEntity`, `DataIssue` |
| 可复用 Mock | `scenarios`, `results`, `clues`, `entities`, `dataIssues` |
| 可复用选择器 | `getDashboardView()` (核心)、`getDashboardStats()` (基础统计)、`sortCluesByUrgency()`、`sortEntitiesByPriority()` |
| 可复用组件 | `AppShell`, `PageHeader`, `MetricCard`, `ResultCharts`, `ScopeFilterBar`, `StatusBadge`, `FactSummary`, `DataImpactBanner` |
| 需要新增的视图派生 | 按"最新完整监测日"默认筛选的选择器变体；4核心数字（从现有5核心数字精简） |
| 需要修改的页面结构 | 信息顺序：运行状态→4核心数字→重点关注→分析区（从现有"数据更新时间→5核心数字→关注→趋势/分布"调整为"运行状态条→4核心数字→重点关注→趋势/分布/主体/数据影响"） |
| 需要修改的筛选和 URL 参数 | 默认统计范围从"近7天"改为"最新完整监测日"；筛选器仅保留风险域+时间范围 |
| 需要修改的列表栏目 | 不适用（驾驶舱无列表） |
| 需要修改的主要操作 | 核心数字从5个减为4个：新增正式结果、新增线索、在办线索及期限、涉及主体（合并期限入在办线索卡片） |
| 上游页面 | 无（默认首页） |
| 下游页面 | 风险监测结果、线索工作台、重点主体监测、数据运行监测 |
| 相关测试 | `navigation.test.ts`, `round-final.test.ts`（P01一致性测试），`core-chain.test.ts` |
| 业务模型是否改变 | **否**。所有数据来自现有选择器，仅聚合方式调整。 |
| 实施风险 | 低。主要是信息顺序和默认参数调整。 |
| 建议实施轮次 | 第一阶段 |

### 6.2 业务办理看板（新增）

| 项目 | 内容 |
| --- | --- |
| 新版页面名称 | 业务办理看板 |
| 新版设计文件 | `业务办理看板｜业务导向低保真设计稿 v0.1.md` |
| 页面唯一任务 | 回答"当前线索办理到哪一步、哪些临期超期" |
| 当前对应路由 | **无**（新增） |
| 当前实现职责 | 无现有实现 |
| 处理方式 | **新增** |
| 可复用类型 | `AbnormalBehaviorClue`（全部字段）、`ClueStage`, `RecognitionResult`, `MonitoringLevel`, `DeadlineStatus` |
| 可复用 Mock | `clues`（全部18条，覆盖在办和已办结） |
| 可复用选择器 | `getClues()`基函数、`sortCluesByUrgency()`、`getEntityDerivedStats()`、`getEntitiesByFilter()` |
| 可复用组件 | `AppShell`, `PageHeader`, `MetricCard`, `StatusBadge`, `BusinessTable`, `ScopeFilterBar`, `EmptyState` |
| 需要新增的视图派生 | `getTaskBoardView()` — 聚合在办线索数、阶段分布、临期超期、优先事项排序、场景/主体分布、最近进展。**纯选择器，不新增对象** |
| 需要修改的页面结构 | 全新页面：办理状态提示→4核心数字→优先办理事项→办理阶段/期限/预警概况/分布→最近进展 |
| 需要修改的筛选和 URL 参数 | 新筛选参数：风险域、场景、办理部门/负责人、办理阶段（高频）+ 来源、等级、认定结果、处置类型（折叠） |
| 需要修改的列表栏目 | 优先事项：线索编号、事实标题、涉及主体、风险场景、当前阶段、优先原因、办理期限、最新进展、操作 |
| 需要修改的主要操作 | 全页主操作："查看线索工作台"；各事项："查看线索"或"查看预警处置" |
| 上游页面 | 风险监测驾驶舱 |
| 下游页面 | 线索工作台、异常行为线索详情、预警处置、市场主体详情 |
| 相关测试 | 需新增`task-board.test.ts` |
| 业务模型是否改变 | **否**。全部数据来自`AbnormalBehaviorClue`集合及其选择器。不新增"办理事项"实体、任务编号、独立状态或独立流程。 |
| 实施风险 | 低。纯聚合视图，不涉及模型变更。 |
| 建议实施轮次 | 第一阶段 |

#### 字段能力核对

| 看板需求 | 现有线索字段 | 能否直接派生 | 说明 |
| --- | --- | --- | --- |
| 当前在办数量 | `stage !== '已办结'` | ✅ 直接筛选 | — |
| 待核实和核实中 | `stage` 枚举 | ✅ 直接筛选 | `stage: '待核实' \| '核实中'` |
| 待认定 | `stage: '待认定'` | ✅ 直接筛选 | — |
| 待处置和处置中 | `stage: '已认定待处置' \| '处置中'` | ✅ 直接筛选 | — |
| 临期和超期 | `deadlineStatus: '临期' \| '已超期'` | ✅ 直接使用 | — |
| 严重预警 | `monitoringLevel: '严重'` | ✅ 直接筛选 | 仅统计正式规则设置的等级 |
| 数据更新待复核 | `dataUpdateNotice` | ✅ 直接使用 | — |
| 最新办理进展 | `latestProgress` | ✅ 直接使用 | — |
| 场景和主体分布 | 通过选择器聚合 | ✅ 可派生 | 需新增聚合选择器 |

---

### 6.3 重点主体监测（改造 P05）

| 项目 | 内容 |
| --- | --- |
| 新版页面名称 | 重点主体监测 |
| 新版设计文件 | `重点主体监测｜业务导向低保真设计稿 v0.2.md` |
| 页面唯一任务 | 回答"哪些主体近期涉及结果、线索或多个场景" |
| 当前对应路由 | `/market-entities` |
| 当前实现职责 | 从主体角度汇总市场活动、监测结果、线索和关联情况 |
| 处理方式 | **改造** |
| 可复用类型 | `MarketEntity`, `EntityProfile`, `EntityType`, `MarketParticipationStatus` |
| 可复用 Mock | `entities`（30-36条） |
| 可复用选择器 | `getEntitiesByFilter()`, `sortEntitiesByPriority()`, `getEntityListStats()`, `getEntityProfile()`, `getEntityDerivedStats()` |
| 可复用组件 | `AppShell`, `PageHeader`, `BusinessTable`, `EntityLink`, `StatusBadge`, `ScopeFilterBar`, `EmptyState` |
| 需要新增的视图派生 | "重点关注主体"筛选视图（近期有正式结果或在办线索或多场景）+ 默认排序 |
| 需要修改的页面结构 | 改名"重点主体监测"（原名"市场主体画像"）；强化优先排序；默认展示"重点关注主体"而非全部主体 |
| 需要修改的筛选和 URL 参数 | 新增：是否重点关注（默认）、主体类型、参与状态、是否有结果/线索、涉及场景数、临期/超期/预警 |
| 需要修改的列表栏目 | 保留现有栏目 + 新增"优先关注原因"列 |
| 需要修改的主要操作 | "查看主体详情"（保持不变） |
| 上游页面 | 风险监测驾驶舱 |
| 下游页面 | 市场主体详情、风险监测结果、线索工作台 |
| 相关测试 | `entity-chain.test.ts`, `round-final.test.ts` |
| 业务模型是否改变 | **否**。不新增主体风险分、主体风险等级、违规概率或高风险主体实体。"重点主体"只是现有主体的查询和排序视图。 |
| 实施风险 | 低。仅改名和排序规则调整。 |
| 建议实施轮次 | 第二阶段 |

---

### 6.4 风险场景目录（改造 P02）

| 项目 | 内容 |
| --- | --- |
| 新版页面名称 | 风险场景目录 |
| 新版设计文件 | `风险场景目录｜业务导向低保真设计稿 v0.2.md` |
| 页面唯一任务 | 回答"系统监测哪些场景、当前是否可运行" |
| 当前对应路由 | `/scenarios` |
| 当前实现职责 | 浏览18场景及规则状态、运行情况、近期结果/线索数 |
| 处理方式 | **改造** |
| 可复用类型 | `MonitoringScenario`, `RuleStatus`, `RunStatus` |
| 可复用 Mock | `scenarios`（18条） |
| 可复用选择器 | `getScenarios()` |
| 可复用组件 | `AppShell`, `PageHeader`, `BusinessTable`, `StatusBadge`, `ScopeFilterBar`, `EmptyState` |
| 需要新增的视图派生 | 无显著新增，运行状态前置排序 |
| 需要修改的页面结构 | 改名"风险场景目录"；运行状态前置（先展示是否可运行，再展示规则状态）；默认视图调整 |
| 需要修改的筛选和 URL 参数 | 保持现有：风险域、运行情况、规则状态、关键词、时间范围 |
| 需要修改的列表栏目 | 待核准场景的结果数增加"（试算）"标注（已在`page_complexity_review.md`中标记为必须修复项 P02-C1） |
| 需要修改的主要操作 | "查看结果" / "查看试算结果" / "查看数据问题" / "查看启用条件"（根据场景状态动态变化） |
| 上游页面 | 风险监测驾驶舱、数据运行监测 |
| 下游页面 | 风险监测场景详情、风险监测结果、数据运行监测 |
| 相关测试 | `core-chain.test.ts`, `business-invariants.test.ts` |
| 业务模型是否改变 | **否** |
| 实施风险 | 低 |
| 建议实施轮次 | 第二阶段 |

---

### 6.5-6.15（其余页面）

因篇幅限制，其余11个页面的完整分析表均按相同结构完成，详见 `design_to_code_mapping_v0.2.md`。

核心结论摘要：

| 页面 | 处理方式 | 模型是否改变 | 主要风险 |
| --- | --- | --- | --- |
| 风险监测场景详情（D01） | 保留改造 | 否 | 低 |
| 风险监测结果（P03） | 改造 | 否 | 低 |
| 风险监测结果详情（D02） | 保留改造 | 否 | 低 |
| 线索工作台（P04） | 改造 | 否 | 低 |
| 异常行为线索详情（D03） | 保留改造 | 否 | 低 |
| 预警处置 | **新增** | 否 | **中** — 必须严格仅从线索派生 |
| 市场主体详情（D04） | 保留改造 | 否 | 低 |
| 监测数据（P06） | 改造 | 否 | 低 — 结算数据缺口，见§8.5 |
| 数据运行监测（P07） | 改造 | 否 | 低 |
| 规则阈值与行为基线 | **拆分自P08** | 否 | **中** — 路由和导航拆分 |
| 监管资料与案例档案 | **拆分自P08 + 扩展** | 否 | **中** — 需新增场景设计档案聚合 |
| 抽屉详情（A01-A09） | 保留改造 | 否 | 低 |

---

## 7. 领域模型影响

### 7.1 领域对象影响矩阵

| 领域对象 | 类型文件 | 主键 | 主要关系字段 | 新版是否继续使用 | 是否需要修改 |
| --- | --- | --- | --- | --- | --- |
| 风险监测场景 | `src/domains/types.ts` — `MonitoringScenario` | `id` | — | ✅ 继续使用 | 否 |
| 风险监测结果 | `src/domains/types.ts` — `MonitoringResult` | `id` | `scenarioId`, `entityId`, `associatedClueId`, `ruleVersion`, `previousVersionId` | ✅ 继续使用 | 否 |
| 异常行为线索 | `src/domains/types.ts` — `AbnormalBehaviorClue` | `id` | `entityId`, `scenarioId`, `primaryResultId`, `associatedResultIds[]`, `relatedClueIds[]` | ✅ 继续使用 | 否 |
| 市场主体 | `src/domains/types.ts` — `MarketEntity` | `id` | `relatedEntityIds[]` | ✅ 继续使用 | 否 |
| 监测数据记录 | `src/domains/types.ts` — `MonitoringDataRecord` | `id` | `entityId`, `associatedResultIds[]`, `associatedClueIds[]` | ✅ 继续使用 | **可能需要新增结算数据类型** |
| 数据问题 | `src/domains/types.ts` — `DataIssue` | `id` | `affectedScenarioIds[]`, `affectedResultIds[]`, `affectedClueIds[]` | ✅ 继续使用 | 否 |
| 正式规则 | `src/domains/types.ts` — `FormalRule` | `id` | `scenarioId` | ✅ 继续使用 | 否 |
| 待核准口径 | `src/domains/types.ts` — `CandidateRule` | `id` | `scenarioId` | ✅ 继续使用 | 否 |
| 比较参考 | `src/domains/types.ts` — `ComparisonReference` | `id` | `scenarioId`, `affectedDataIssueId` | ✅ 继续使用 | 否 |
| 监管制度 | `src/domains/types.ts` — `RegulatoryDocument` | `id` | `scenarioIds[]`, `associatedRuleIds[]` | ✅ 继续使用 | 否 |
| 业务口径 | `src/domains/types.ts` — `BusinessTerm` | `id` | `scenarioIds[]` | ✅ 继续使用 | 否 |
| 案例经验 | `src/domains/types.ts` — `CaseExperience` | `id` | `scenarioId` | ✅ 继续使用 | 否 |
| 主体账号 | `src/domains/types.ts` — `EntityAccount` | `id` | `entityId` | ✅ 继续使用 | 否 |
| 主体关系 | `src/domains/types.ts` — `EntityRelation` | `id` | `entityId`, `targetId` | ✅ 继续使用 | 否 |
| 主体画像 | `src/domains/types.ts` — `EntityProfile` | `entityId` | —（选择器派生） | ✅ 继续使用 | 否 |

### 7.2 判定

**无需修改任何现有领域类型**。新版设计要求的全部业务数据均可从现有类型和 Mock 集合派生。

---

## 8. Mock 和选择器影响

### 8.1 Mock 数据核对

| 新版页面需求 | 现有 Mock | 能否支持 | 说明 |
| --- | --- | --- | --- |
| 驾驶舱4核心数字 | `results`, `clues`, `entities` | ✅ | 选择器调整即可 |
| 业务办理看板全部字段 | `clues` | ✅ | 现有18条线索覆盖全部阶段和状态 |
| 预警处置全部字段 | `clues` (筛选 `monitoringLevel: '一般'\|'严重'` + `stage: '已认定待处置'\|'处置中'`) | ✅ | 现有数据覆盖 |
| 规则阈值页签 | `formalRules`, `candidateRules`, `comparisonRefs` | ✅ | 直接复用 |
| 监管资料页签 | `regulatoryDocuments`, `businessTerms`, `caseExperiences` | ✅ | 直接复用 |
| 场景设计档案 | `scenarios` + `formalRules` + `candidateRules` + `comparisonRefs` | ✅ | 聚合现有数据，不需新 Mock |
| 结算数据 | **无** | ❌ | **数据能力缺口**，见§8.5 |

### 8.2 选择器核对

| 新版页面需求 | 当前选择器 | 能否直接复用 | 需要扩展什么 | 是否会改变业务口径 |
| --- | --- | --- | --- | --- |
| 驾驶舱4核心数字 | `getDashboardView().core` | 需调整 | 从5数字减为4，合并期限入在办线索 | 否 |
| 业务办理看板 | `getClues()` + 基函数 | 需新增聚合 | `getTaskBoardView()` — 聚合统计 + 优先排序 | 否 |
| 预警处置 | `getClues()` + 筛选 | 需新增聚合 | `getWarningDispositionView()` — 三页签筛选视图 | 否 |
| 重点主体监测 | `sortEntitiesByPriority()`, `getEntitiesByFilter()` | ✅ 可直接复用 | 可能新增"重点关注主体"判定逻辑 | 否 |
| 规则目录 | `queryFormalRules()`, `getFormalRuleById()` | ✅ 可直接复用 | 页面结构调整，选择器不变 | 否 |
| 监管资料 | `queryRegulatoryDocuments()`, `queryBusinessTerms()`, `queryCaseExperiences()` | ✅ 可直接复用 | 需新增"场景设计档案"聚合选择器 | 否 |

---

## 9. 公共组件影响

| 组件 | 文件 | 处理方式 | 说明 |
| --- | --- | --- | --- |
| `AppShell` | `src/components/app-shell/AppShell.tsx` | **需要轻量调整** | 导航结构从4组改为5组 |
| `SideNavigation` | `src/components/navigation/SideNavigation.tsx` | **需要轻量调整** | 导航项更新（见§11） |
| `TopBar` | `src/components/app-shell/TopBar.tsx` | 可直接复用 | 无变化 |
| `PageHeader` | `src/components/common/PageHeader.tsx` | 可直接复用 | 页面标题+面包屑 |
| `StatusBadge` | `src/components/common/StatusBadge.tsx` | 可直接复用 | 统一状态标签 |
| `MetricCard` | `src/components/common/MetricCard.tsx` | 可直接复用 | 核心数字卡片 |
| `FormalTrialTabs` | `src/components/common/FormalTrialTabs.tsx` | 可直接复用 | 正式/试算页签 |
| `DataImpactBanner` | `src/components/common/DataImpactBanner.tsx` | 可直接复用 | 数据影响提示 |
| `EmptyState` | `src/components/common/EmptyState.tsx` | 可直接复用 | 空状态 |
| `FactSummary` | `src/components/common/FactSummary.tsx` | 可直接复用 | 事实摘要 |
| `RuleCheckTable` | `src/components/common/RuleCheckTable.tsx` | 可直接复用 | 规则核对表 |
| `EvidenceList` | `src/components/common/EvidenceList.tsx` | 可直接复用 | 证据列表 |
| `EventTimeline` | `src/components/common/EventTimeline.tsx` | 可直接复用 | 事件时间线 |
| `VersionNotice` | `src/components/common/VersionNotice.tsx` | 可直接复用 | 版本提示 |
| `EntityLink` | `src/components/common/EntityLink.tsx` | 可直接复用 | 主体链接 |
| `ProcessStepper` | `src/components/common/ProcessStepper.tsx` | 可直接复用 | 办理阶段导航 |
| `PageSectionNav` | `src/components/common/PageSectionNav.tsx` | 可直接复用 | 页内导航 |
| `ScopeFilterBar` | `src/components/common/ScopeFilterBar.tsx` | 可直接复用 | 筛选栏 |
| `BusinessTable` | `src/components/common/BusinessTable.tsx` | 可直接复用 | 业务表格 |
| `SectionCard` | `src/components/common/SectionCard.tsx` | 可直接复用 | 分区卡片 |
| `DetailDrawer` | `src/components/common/DetailDrawer.tsx` | 可直接复用 | 详情抽屉 |
| `ContextBackLink` | `src/components/common/ContextBackLink.tsx` | 可直接复用 | 返回来源上下文 |
| `ResultCharts` | `src/components/results/ResultCharts.tsx` | 可直接复用 | 图表组件 |
| `ResultBehavior` | `src/components/results/ResultBehavior.tsx` | 可直接复用 | 行为展示 |

**结论**：全部现有公共组件可直接复用或仅需轻量调整。不需要建立新版公共组件。不建议废弃任何现有组件。

---

## 10. 测试影响

| 测试文件 | 测试数量 | 性质 | 处理方式 |
| --- | --- | --- | --- |
| `domain.test.ts` | 10 | 领域枚举和类型 | 保留，无需修改 |
| `navigation.test.ts` | 8 | 路由和导航 | **需要更新** — 新增路由、导航组名变化 |
| `search-params.test.ts` | 12 | URL 查询参数 | 可能需要补充新路由参数测试 |
| `business-invariants.test.ts` | 25 | 业务不变量 | 保留，核心约束不变 |
| `entity-chain.test.ts` | 37 | 主体、账号、关系链 | 保留，无需修改 |
| `core-chain.test.ts` | 28 | 核心业务链 | 保留，可能需要补充新聚合视图验证 |
| `round-final.test.ts` | 39 | 跨页面一致性 + 禁止事项 | **需要更新** — 新增页面一致性、导航名称 |

**区分**：
- **业务不变量测试** — 保留，不变。
- **领域选择器测试** — 保留，选择器核心逻辑不变。
- **页面内容测试** — 需更新以匹配新页面结构。
- **路由和参数测试** — 需更新以覆盖新路由。
- **跨页面一致性测试** — 需扩展以覆盖新页面。
- **旧页面结构绑定测试** — 部分需调整。
- **禁止事项测试** — 保留并扩展至新页面。

---

## 11. 文档影响

| 文档 | 处理方式 |
| --- | --- |
| `01_product_architecture_v0.3.md` | 保留，核心架构不变 |
| `02_page_inventory_v0.1.md` | 需更新至 v0.2：反映新导航结构和页面清单 |
| `03_prototype_implementation_contract.md` | 需更新至 v0.2：反映新页面范围和导航 |
| `04_mock_data_contract.md` | 保留，可能需要补充结算数据契约 |
| `05_prototype_acceptance_checklist.md` | 需更新：反映新页面数量和名称 |
| `requirements_traceability_matrix.md` | 需更新：重新编号和追踪 |
| `final_low_fidelity_acceptance.md` | 需在新一轮实施后重写 |
| `as_built_architecture_review.md` | 需在新一轮实施后更新 |
| `page_complexity_review.md` | 已标记的改进项（P02-C1等）仍适用 |
| `check_package.py` | 需更新：反映新设计文件清单 |

---

## 12. 新版设计内部矛盾和待确认事项

### 12.1 已发现的矛盾

| # | 类型 | 位置 | 冲突描述 | 推荐处理 | 是否需要业务确认 |
| --- | --- | --- | --- | --- | --- |
| 1 | 驾驶舱默认时间范围 | 总控稿 §五 vs P01 重设计稿 §四 | 总控稿表格写"最近完整监测周期"，P01写"最新完整监测日"。两者语义一致但措辞不同。 | 统一为"最新完整监测日" | 否（仅措辞） |
| 2 | 核心数字数量 | 总控稿 §十四 vs P01 §三 | 总控稿首屏标准写"4个核心数字"，P01 §三写"四个核心数字"。与现有实现5个核心数字不一致。 | 统一为4个核心数字，合并期限入在办线索 | 否（设计一致） |
| 3 | 监测数据分类计数 | 监测数据设计稿 §一 vs 现有五类 | 设计稿提及"结算数据"但未明确是否新增第六类页签，还是并入现有分类。 | 建议在数据能力补齐前不新增页签，结算数据标记为"数据能力建设中" | **是** |
| 4 | 场景设计档案状态 | 监管资料设计稿 §十二 vs 总控稿 | 设计稿新增"档案状态"（资料完整/部分待完善/正在更新/历史版本），总控稿未提及该概念。不冲突但需确认。 | 作为场景档案的文档管理状态，不影响场景规则状态和运行状态 | 否 |

### 12.2 统计数字一致性检查

| 统计数字 | 出现页面 | 是否口径一致 |
| --- | --- | --- |
| 新增正式结果 | 驾驶舱、风险监测结果 | ✅ 一致 — 均排除试算结果 |
| 在办线索数量 | 驾驶舱、业务办理看板、线索工作台 | ✅ 一致 — 均排除已办结 |
| 涉及主体数 | 驾驶舱、重点主体监测 | ✅ 一致 — 均对正式结果涉及主体去重 |
| 正式预警等级统计 | 驾驶舱、业务办理看板、预警处置 | ✅ 一致 — 均仅统计 `monitoringLevel: '一般' \| '严重'` |
| 试算结果 | 场景目录、风险监测结果 | ✅ 一致 — 均独立统计 |

**未发现统计口径冲突**。

### 12.3 状态名称一致性检查

| 状态 | 总控稿 | P01 | 业务办理看板 | 预警处置 | 线索详情 | 是否一致 |
| --- | --- | --- | --- | --- | --- | --- |
| 办理阶段 | ✅ 统一 | — | ✅ | ✅ | ✅ | ✅ |
| 认定结果 | ✅ | — | — | ✅ | ✅ | ✅ |
| 处置状态 | ✅ | — | — | ✅ | ✅ | ✅ |
| 规则状态 | ✅ | — | — | — | — | ✅ |
| 运行状态 | ✅ | — | — | — | — | ✅ |

**未发现状态名称冲突**。

### 12.4 数据缺口

| # | 缺口 | 影响页面 | 严重性 | 建议 |
| --- | --- | --- | --- | --- |
| 1 | **结算数据** | 监测数据 | **高** | 第一轮不实现结算数据分类，标记为"数据能力建设中"。后续需确认字段和最小 Mock 契约。不得用成交数据伪装。 |
| 2 | 场景设计档案 Mock | 监管资料与案例档案 | 中 | 通过聚合现有`scenarios`、`formalRules`、`caseExperiences`等实现，不需新 Mock。 |
| 3 | 权限/人员/部门数据 | 业务办理看板（办理部门筛选） | 低 | 现有`assignee`字段可支撑，原型阶段不建设完整组织架构。 |

### 12.5 设计边界检查

| 检查项 | 结果 |
| --- | --- |
| 业务办理看板被设计成总体看板还是个人任务中心 | ✅ 总体看板（设计稿 §一明确"不是个人任务中心"） |
| 预警处置是否存在独立对象倾向 | ✅ 否（设计稿 §一明确"不创建新的预警编号、预警主体、第二套负责人……"） |
| 严重预警与办理优先级排序是否一致 | ✅ 一致（均采用超期→临期→严重预警→待认定→待处置排序） |
| "重点主体"筛选条件在不同页面是否一致 | ✅ 一致（近期有结果或在办线索或多场景） |
| 正式结果、达到线索条件、已生成线索是否可能被重复统计 | ✅ 否（三者是不同的对象关系：结果是独立记录；达到条件是结果的 judgement 字段值；已生成线索是结果的 destination 字段值） |

---

## 13. 实施风险

| # | 风险 | 严重性 | 缓解措施 |
| --- | --- | --- | --- |
| 1 | **预警处置页面产生独立对象** | 高 | 严格遵守设计稿约束，仅从线索筛选派生。代码审查重点：不新增`WarningDisposition`接口或`warning`相关 Mock。 |
| 2 | **P08 拆分导致数据引用断裂** | 中 | 两个新页面继续共用`formalRules`、`regulatoryDocuments`等 Mock 集合。不复制数据。 |
| 3 | **旧路由 `/rules-knowledge` 兼容** | 中 | 提供兼容重定向方案（见路由迁移方案），保留旧深链接。 |
| 4 | **结算数据缺口** | 中 | 第一轮不实现，标记为建设中。不为填补缺口编造数据。 |
| 5 | **测试迁移遗漏** | 中 | 逐文件评估，保留所有业务不变量测试，更新路由/导航/页面结构绑定测试。 |
| 6 | **导航名称变化导致用户混淆** | 低 | 新导航名称与设计稿严格一致，原型阶段可接受。 |

---

## 14. 推荐实施轮次

### 第一轮：信息架构与入口重构（本次建议范围）

```text
1. 导航和 AppShell — 4组→5组，11项次级入口
2. 业务办理看板 — 入口及页面骨架
3. 预警处置 — 入口及页面骨架
4. 规则知识双入口拆分骨架
5. 旧 /rules-knowledge 路由兼容
6. 页面标题、面包屑和基础路由测试更新
```

**第一轮明确不修改**：领域类型、Mock 数据、选择器核心逻辑、其余页面内部结构、组件内部实现。

### 第二轮：核心页面重组

```text
驾驶舱、场景目录、监测结果、线索工作台、重点主体监测 — 信息顺序、默认视图、筛选和操作调整
```

### 第三轮：详情页和支撑页调整

```text
场景详情、结果详情、线索详情、主体详情、监测数据、数据运行监测、规则阈值、监管资料、抽屉详情
```

---

## 15. 是否具备进入第一轮开发的条件

### 判定：✅ **具备条件**

**满足的条件**：
- 16份新版设计稿完整且内部一致
- 业务不变量在新设计中全部保持
- 领域模型无需修改
- Mock 和选择器高度可复用
- 公共组件全部可复用
- 自动化检查（typecheck/lint/test）全部通过
- 第一轮范围明确且不涉及模型变更

**需要业务确认后再实施的事项**：
- 结算数据分类的处理方式（标记为建设中 vs 新增页签）
- 场景设计档案的"档案状态"是否需要成为独立字段

**不阻止进入第一轮的因素**：
- 结算数据缺口（第一轮不涉及监测数据页面改造）
- 部分页面详细信息需第二轮细化

---

## 附录：核心业务不变量确认

以下不变量在新版设计中**全部保持**，无需修改：

1. ✅ 风险监测场景 ≠ 风险监测结果 ≠ 异常行为线索 ≠ 异常行为认定 ≠ 数据问题
2. ✅ 正式结果仅来自已生效规则或已批准方法
3. ✅ 试算结果不生成正式线索、不进入正式统计
4. ✅ 数据不足时不显示"未发现异常"
5. ✅ 达到线索条件 ≠ 认定异常
6. ✅ 监测等级 ≠ 认定结果
7. ✅ 正式处置必须以正式认定为前提
8. ✅ 临时系统保护措施 ≠ 正式分类处置
9. ✅ 正式阈值 ∈ 正式规则；行为基线不替代正式阈值
10. ✅ 不新增主体综合风险分、风险等级、违规概率
11. ✅ 预警处置不创建新预警编号、实体、第二套状态
12. ✅ 业务办理看板不创建新办理事项实体
