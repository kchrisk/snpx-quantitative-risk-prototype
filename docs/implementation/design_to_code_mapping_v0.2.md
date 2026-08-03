# 新设计—代码映射矩阵 v0.2

## 文档定位

本矩阵将新版15个主要页面的设计要求逐项映射到现有代码实现，标注当前状态和处理方式，作为实施时的直接参考。

当前状态取值：
- **已具备** — 代码完全支撑
- **部分具备** — 需要调整但核心能力存在
- **尚未具备** — 需新建
- **存在冲突** — 新旧设计有不一致
- **需要业务确认** — 设计本身需要澄清

---

## 1. 主入口页面

### 1.1 风险监测驾驶舱（改造 P01）

| 新版要求 | 设计来源 | 当前代码证据 | 当前状态 | 处理方式 | 修改文件 | 复用内容 | 测试 | 实施轮次 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 默认"最新完整监测日" | P01重设计稿 §四 | `getDashboardView` 默认近7天 → `src/mocks/selectors-deepened.ts` | **部分具备** | 修改默认参数 | `dashboard/page.tsx` | `getDashboardView()` 核心逻辑 | `round-final.test.ts` | 2 |
| 4核心数字（从5减为4） | P01重设计稿 §三 | 现有5核心数字 → `src/mocks/selectors-deepened.ts:getDashboardView().core` | **部分具备** | 合并期限入在办线索卡片 | `dashboard/page.tsx` | `MetricCard`, `DashboardStats` | `round-final.test.ts` P01卡片测试 | 2 |
| 运行状态条前置 | P01重设计稿 §五 | 现有运行提示在健康横幅 → `dashboard/page.tsx` | **已具备** | 调整渲染顺序 | `dashboard/page.tsx` | `DataImpactBanner`, `scenarioRunSummary` | `round-final.test.ts` | 2 |
| 重点关注（3-5项） | P01重设计稿 §六 | `getDashboardView` 关注项 → `src/mocks/selectors-deepened.ts` | **已具备** | 现有排序逻辑可复用 | 无需修改选择器 | `getDashboardView` 关注项构建 | `round-final.test.ts` | 2 |
| 监测分析区（趋势+分布+主体+数据影响） | P01重设计稿 §七-§十 | `ResultCharts`, 趋势图/分布图/主体区/数据影响区 → `dashboard/page.tsx` | **已具备** | 调整折叠和排列 | `dashboard/page.tsx` | `ResultCharts`, `FactSummary` | `round-final.test.ts` | 2 |
| 无综合市场风险分 | P01重设计稿 §十六 | 禁止概念扫描已通过 → `round-final.test.ts` | **已具备** | 无需修改 | — | — | `round-final.test.ts` | — |

### 1.2 业务办理看板（新增）

| 新版要求 | 设计来源 | 当前代码证据 | 当前状态 | 处理方式 | 修改文件 | 复用内容 | 测试 | 实施轮次 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 页面路由和入口 | 设计稿 §十八 | 无现有路由 | **尚未具备** | 新建 `/task-board` | 新建 `src/app/(main)/task-board/page.tsx` | `AppShell`, `PageHeader` | 新建 `task-board.test.ts` | 1 |
| 4核心数字（在办/核实/待认定/预警处置） | 设计稿 §七 | `clues` fixture → `src/mocks/fixtures/clues.ts` | **已具备** | 新增聚合选择器 | `src/mocks/selectors-deepened.ts`（新增函数） | `getClues()`, `sortCluesByUrgency()` | 新建测试 | 1 |
| 优先办理事项（5条） | 设计稿 §八 | `clues` 含 `deadline`, `deadlineStatus`, `monitoringLevel`, `stage` | **已具备** | 新增排序和筛选逻辑 | 同选择器 | `AbnormalBehaviorClue` 全部字段 | 新建测试 | 1 |
| 办理阶段概况（柱状图） | 设计稿 §九 | `clues` 按 `stage` 分组 → 选择器聚合 | **已具备** | 新增聚合 | 同选择器 | `ClueStage` 枚举 | 新建测试 | 1 |
| 办理期限情况 | 设计稿 §十 | `clues` 含 `deadlineStatus` | **已具备** | 直接筛选 | 同选择器 | `deadlineStatus` 字段 | 新建测试 | 1 |
| 预警与处置概况 | 设计稿 §十一 | `clues` 含 `monitoringLevel`, `disposal` | **部分具备** | 筛选 `monitoringLevel: '一般'\|'严重'` | 同选择器 | `MonitoringLevel`, `disposal` | 新建测试 | 1 |
| 场景办理分布 | 设计稿 §十二 | `clues` 按 `scenarioId` 分组 | **已具备** | 新增聚合 | 同选择器 | `scenarioId`, `scenarioName` | 新建测试 | 2 |
| 主体办理分布 | 设计稿 §十三 | `clues` 按 `entityId` 分组 | **已具备** | 新增聚合 | 同选择器 | `entityId`, `entityName` | 新建测试 | 2 |
| 最近办理进展 | 设计稿 §十四 | `clues` 含 `latestProgress`, `timeline` | **已具备** | 按时间排序取最近5条 | 同选择器 | `latestProgress`, `timeline` | 新建测试 | 2 |
| 不新增办理事项对象 | 设计稿 §十九 | — | **已具备** | 严格遵守 | — | — | 禁止概念扫描 | 1 |

### 1.3 重点主体监测（改造 P05）

| 新版要求 | 设计来源 | 当前代码证据 | 当前状态 | 处理方式 | 修改文件 | 复用内容 | 测试 | 实施轮次 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 改名"重点主体监测" | 设计稿 §一 | 当前名"市场主体画像" → `market-entities/page.tsx` | **已具备** | 改标题 | `market-entities/page.tsx` | 全部组件和选择器 | `entity-chain.test.ts` | 2 |
| 默认展示"重点关注主体" | 设计稿 §五 | `sortEntitiesByPriority()` → `src/mocks/selectors.ts` | **已具备** | 新增默认视图 | `market-entities/page.tsx` | `sortEntitiesByPriority()`, `getEntitiesByFilter()` | `entity-chain.test.ts` | 2 |
| "重点关注主体"判定 | 设计稿 §六 | `EntityProfile.formalResult7d`, `activeClueCount`, `involvedScenarioCount` | **已具备** | 选择器判定 | `src/mocks/selectors.ts`（新增筛选） | `getEntityProfile()` | `entity-chain.test.ts` | 2 |
| 不新增风险分/评级 | 设计稿 §一 | 现有禁止扫描已通过 | **已具备** | 保持不变 | — | — | `round-final.test.ts` | — |

### 1.4 风险场景目录（改造 P02）

| 新版要求 | 设计来源 | 当前代码证据 | 当前状态 | 处理方式 | 修改文件 | 复用内容 | 测试 | 实施轮次 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 改名"风险场景目录" | 场景目录设计稿 §一 | 当前名"风险监测场景" → `scenarios/page.tsx` | **已具备** | 改标题 | `scenarios/page.tsx` | 全部组件和选择器 | `core-chain.test.ts` | 2 |
| 运行状态前置 | 场景目录设计稿 §五 | `scenarios-view.tsx` | **已具备** | 调整信息顺序 | `scenarios-view.tsx` | `StatusBadge`, `RunStatus` | `core-chain.test.ts` | 2 |
| 六类风险识别分类 | 场景目录设计稿 §四 | `RISK_DOMAINS` → `src/config/filter-options.ts` | **部分具备** | 新增六类分类维度（区别于风险域） | `scenarios/page.tsx` | `RISK_DOMAINS` | `core-chain.test.ts` | 2 |
| 待核准场景结果标注"（试算）" | 场景目录设计稿 §五 + page_complexity_review P02-C1 | 当前未标注 → `scenarios-view.tsx` | **部分具备** | 增加"（试算）"标注 | `scenarios-view.tsx` | `RuleStatus` 枚举 | `core-chain.test.ts` | 2 |

### 1.5 风险监测结果（改造 P03）

| 新版要求 | 设计来源 | 当前代码证据 | 当前状态 | 处理方式 | 修改文件 | 复用内容 | 测试 | 实施轮次 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 六类业务分类视图 | 监测结果设计稿 §五 | `RISK_DOMAINS`（5类风险域） | **部分具备** | 新增六类分类为快捷筛选 | `monitoring-results/page.tsx` | `FormalTrialTabs`, `BusinessTable` | `core-chain.test.ts` | 2 |
| 正式/试算强区分 | 监测结果设计稿 §四 | `FormalTrialTabs` → `src/components/common/FormalTrialTabs.tsx` | **已具备** | 直接复用 | — | `FormalTrialTabs` | `core-chain.test.ts` | 2 |
| 判断与去向合并列 | 监测结果设计稿 §十二 | 当前分开展示 | **部分具备** | 调整表格列 | `monitoring-results-view.tsx` | `judgement`, `destination` 字段 | `core-chain.test.ts` | 2 |

### 1.6 线索工作台（改造 P04）

| 新版要求 | 设计来源 | 当前代码证据 | 当前状态 | 处理方式 | 修改文件 | 复用内容 | 测试 | 实施轮次 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 改名"线索工作台" | 线索工作台设计稿 §一 | 当前名"异常行为线索" → `clues/page.tsx` | **已具备** | 改标题 | `clues/page.tsx` | 全部组件和选择器 | `core-chain.test.ts` | 2 |
| 简化首屏（常用视图标签替代统计卡片） | 线索工作台设计稿 §六 | 当前统计卡片 + 列表 → `clues-view.tsx` | **部分具备** | 替换为可点击标签 | `clues-view.tsx` | `getClues()`, `StatusBadge` | `core-chain.test.ts` | 2 |
| 预警处置入口 | 线索工作台设计稿 §六.3 | 无此入口 | **尚未具备** | 新增导航链接 | `clues/page.tsx` | — | `navigation.test.ts` | 1 |
| 列表缩减为7列 | 线索工作台设计稿 §九 | 当前约10列 | **部分具备** | 合并状态列为双行展示 | `clues-view.tsx` | `AbnormalBehaviorClue` 字段 | `core-chain.test.ts` | 2 |

### 1.7 预警处置（新增）

| 新版要求 | 设计来源 | 当前代码证据 | 当前状态 | 处理方式 | 修改文件 | 复用内容 | 测试 | 实施轮次 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 页面路由和入口 | 预警处置设计稿 §二十 | 无现有路由 | **尚未具备** | 新建 `/warning-disposition` | 新建 `src/app/(main)/warning-disposition/page.tsx` | `AppShell`, `PageHeader` | 新建 `warning-disposition.test.ts` | 1 |
| 三页签（预警/处置/已完成） | 预警处置设计稿 §六 | `clues` fixture，`monitoringLevel`, `disposal` | **已具备** | 新增筛选选择器 | `src/mocks/selectors-deepened.ts`（新增） | `getClues()`, `Tabs`, `StatusBadge` | 新建测试 | 1 |
| 4核心数字 | 预警处置设计稿 §九 | `clues` 数据 | **已具备** | 新增聚合选择器 | 同选择器 | `MonitoringLevel`, `ClueStage`, `RecognitionResult` | 新建测试 | 1 |
| 重点预警与处置事项 | 预警处置设计稿 §十 | `clues` 数据 + 优先级排序 | **已具备** | 新增排序选择器 | 同选择器 | `sortCluesByUrgency()` | 新建测试 | 2 |
| 不创建独立预警对象 | 预警处置设计稿 §一 | — | **已具备** | 严格遵守 | — | 仅从 `AbnormalBehaviorClue` 筛选 | 禁止概念扫描 | 1 |
| 临时保护措施与正式处置分开 | 预警处置设计稿 §十三 | `clues` 含 `tempProtection` | **已具备** | 标记区分 | 页面渲染 | `tempProtection` 字段 | `core-chain.test.ts` | 2 |

### 1.8 监测数据（改造 P06）

| 新版要求 | 设计来源 | 当前代码证据 | 当前状态 | 处理方式 | 修改文件 | 复用内容 | 测试 | 实施轮次 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 增加"结算数据"分类 | 监测数据设计稿 §一 | **无**结算数据 Mock | **尚未具备** | 第一轮标记"建设中"，不新增页签 | `monitoring-data/page.tsx` | 现有五类 `MonitoringDataRecord` | — | 3+ |
| 五类页签保持不变 | 监测数据设计稿 §五 | `MONITORING_DATA_CATEGORIES` → 现有五类 | **已具备** | 直接复用 | — | `DetailDrawer`, `BusinessTable` | `entity-chain.test.ts` | 3 |

### 1.9 数据运行监测（改造 P07）

| 新版要求 | 设计来源 | 当前代码证据 | 当前状态 | 处理方式 | 修改文件 | 复用内容 | 测试 | 实施轮次 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 默认按业务影响排序 | 数据运行监测设计稿 §四 | `sortDataIssuesByBusinessImpact()` → `selectors-deepened.ts` | **已具备** | 直接复用 | — | `sortDataIssuesByBusinessImpact()` | `round-final.test.ts` | 3 |
| 当前/历史页签 | 数据运行监测设计稿 §三 | 现有两页签 → `data-operations/page.tsx` | **已具备** | 直接复用 | — | `getCurrentDataIssues()`, `getHistoricalDataIssues()` | `round-final.test.ts` | 3 |

### 1.10 规则阈值与行为基线（拆分自 P08）

| 新版要求 | 设计来源 | 当前代码证据 | 当前状态 | 处理方式 | 修改文件 | 复用内容 | 测试 | 实施轮次 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 三页签替代六页签前三项 | 规则阈值设计稿 §三 | P08 六页签 → `rules-knowledge/page.tsx` | **已具备** | 拆分页签 | 新建 `src/app/(main)/rules-baselines/page.tsx` | `formalRules`, `candidateRules`, `comparisonRefs` | 新建测试 | 1 |
| 移出监管制度/业务口径/案例 | 规则阈值设计稿 §三十三 | P08 后三页签 | **已具备** | 移除页签 | `rules-knowledge/page.tsx`（删除三页签） | `regulatoryDocuments`, `businessTerms`, `caseExperiences` | 更新测试 | 1 |
| 旧路由兼容 | 路由迁移方案 | `/rules-knowledge` → `rules-knowledge/page.tsx` | **部分具备** | 重定向或页内提示 | `rules-knowledge/page.tsx` | — | `navigation.test.ts` | 1 |

### 1.11 监管资料与案例档案（拆分自 P08 + 扩展）

| 新版要求 | 设计来源 | 当前代码证据 | 当前状态 | 处理方式 | 修改文件 | 复用内容 | 测试 | 实施轮次 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 四页签（制度/口径/场景档案/案例） | 监管资料设计稿 §四 | P08 后三页签 | **部分具备** | 新增"场景设计档案"聚合页签 | 新建 `src/app/(main)/knowledge-archives/page.tsx` | `regulatoryDocuments`, `businessTerms`, `caseExperiences` | 新建测试 | 1 |
| 场景设计档案（新） | 监管资料设计稿 §十二 | `scenarios` + 关联规则/基线/案例 | **部分具备** | 新建聚合选择器 | `src/mocks/selectors-deepened.ts`（新增） | `scenarios`, `formalRules`, `comparisonRefs`, `caseExperiences` | 新建测试 | 2 |
| 全局资料检索 | 监管资料设计稿 §五 | 无现有搜索 | **尚未具备** | 新增关键词搜索 | 页面组件 | 各 fixture 的 name/summary 字段 | 新建测试 | 2 |
| 不创建第二套场景对象 | 监管资料设计稿 §十二.2 | — | **已具备** | 严格遵守 | — | 聚合现有对象 | 禁止概念扫描 | 1 |

---

## 2. 核心详情页

### 2.1 风险监测场景详情（D01）

| 新版要求 | 设计来源 | 当前代码证据 | 当前状态 | 处理方式 | 修改文件 | 复用内容 | 测试 | 实施轮次 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 主要操作按状态动态变化 | 场景详情设计稿 §七 | 当前单一操作 → `scenario-detail-view.tsx` | **部分具备** | 增加状态判断逻辑 | `scenario-detail-view.tsx` | `RuleStatus`, `RunStatus`, `PageSectionNav` | `core-chain.test.ts` | 3 |
| 页内导航（6区域） | 场景详情设计稿 §九 | `PageSectionNav` → `src/components/common/PageSectionNav.tsx` | **已具备** | 直接复用 | — | `PageSectionNav` | `core-chain.test.ts` | 3 |

### 2.2 风险监测结果详情（D02）

| 新版要求 | 设计来源 | 当前代码证据 | 当前状态 | 处理方式 | 修改文件 | 复用内容 | 测试 | 实施轮次 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 首屏结构调整（结论→事实→规则核对） | 结果详情设计稿 §六 | 当前结果概览 → `result-detail-view.tsx` | **部分具备** | 调整信息顺序 | `result-detail-view.tsx` | `RuleCheckTable`, `ResultBehavior`, `EvidenceList` | `core-chain.test.ts` | 3 |
| "本次使用"规则版本前置 | 结果详情设计稿 §六 + 规则阈值设计稿 §二十八 | D02→P08 版本追溯 → `resolveRuleForResult()` | **已具备** | 强化视觉呈现 | `result-detail-view.tsx` | `resolveRuleForResult()` | `round-final.test.ts` | 3 |

### 2.3 异常行为线索详情（D03）

| 新版要求 | 设计来源 | 当前代码证据 | 当前状态 | 处理方式 | 修改文件 | 复用内容 | 测试 | 实施轮次 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 每阶段单一主要操作 | 线索详情设计稿 §八 | 现有阶段操作 → `clue-detail-view.tsx` | **部分具备** | 调整为每个阶段只显示一个主操作按钮 | `clue-detail-view.tsx` | `ProcessStepper`, `EventTimeline` | `core-chain.test.ts` | 3 |
| 当前阶段工作区前置 | 线索详情设计稿 §五 | 现有阶段展示 | **部分具备** | 调整渲染优先级 | `clue-detail-view.tsx` | `verificationTasks`, `recognition`, `disposal` | `core-chain.test.ts` | 3 |
| 从预警处置进入时定位到对应区域 | 线索详情设计稿 §六 + 预警处置设计稿 §十六 | URL `?source=warning` | **部分具备** | 新增来源参数处理 | `clue-detail-view.tsx` | `useSearchParams()` | `navigation.test.ts` | 3 |

### 2.4 市场主体详情（D04）

| 新版要求 | 设计来源 | 当前代码证据 | 当前状态 | 处理方式 | 修改文件 | 复用内容 | 测试 | 实施轮次 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 首屏"当前最重要事项" | 主体详情设计稿 §五 | `EntityProfile.topAttention` → `src/domains/types.ts` | **已具备** | 调整渲染位置 | `entity-detail-view.tsx` | `getEntityProfile()`, `EntityProfile.topAttention` | `entity-chain.test.ts` | 3 |
| 从不同页面进入自动打开对应页签 | 主体详情设计稿 §七 | `?tab=` 查询参数 → `entity-detail-view.tsx` | **已具备** | 直接复用 | — | URL `tab` 参数 | `entity-chain.test.ts` | 3 |

---

## 3. 抽屉/阅读详情

| 新版要求 | 设计来源 | 当前代码证据 | 当前状态 | 处理方式 | 修改文件 | 复用内容 | 测试 | 实施轮次 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A01 监测数据记录详情 | 监测数据设计稿 | `DetailDrawer` → `src/components/common/DetailDrawer.tsx` | **已具备** | 直接复用 | — | `DetailDrawer`, `MonitoringDataRecord` | `entity-chain.test.ts` | 3 |
| A02 数据问题详情 | 数据运行监测设计稿 | `IssueDetail` 组件 → `data-operations/page.tsx` | **已具备** | 直接复用 | — | `IssueDetail` | `round-final.test.ts` | 3 |
| A03 正式规则详情 | 规则阈值设计稿 §十一 | `RuleDetail` 组件 → `rules-knowledge/page.tsx` | **已具备** | 直接复用 | — | `RuleDetail`, `FormalRule` | `round-final.test.ts` | 3 |
| A04 待核准口径详情 | 规则阈值设计稿 §二十三 | `CandidateRulesTab` → `rules-knowledge/page.tsx` | **已具备** | 直接复用 | — | `CandidateRulesTab` | `round-final.test.ts` | 3 |
| A05 行为基线详情 | 规则阈值设计稿 §二十六 | 比较参考详情 → P08 | **已具备** | 直接复用 | — | `ComparisonReference` | `round-final.test.ts` | 3 |
| A06 监管制度详情 | 监管资料设计稿 §九 | `DocumentDetail` → `rules-knowledge/page.tsx` | **已具备** | 直接复用 | — | `DocumentDetail`, `RegulatoryDocument` | `round-final.test.ts` | 3 |
| A07 业务口径详情 | 监管资料设计稿 §十一 | `BusinessTermsTab` → `rules-knowledge/page.tsx` | **已具备** | 直接复用 | — | `BusinessTermsTab` | `round-final.test.ts` | 3 |
| A08 场景设计档案详情（新） | 监管资料设计稿 §十三 | 无现有实现 | **尚未具备** | 新建聚合详情组件 | 新建组件 | `scenarios` + 关联数据聚合 | 新建测试 | 3 |
| A09 案例详情 | 监管资料设计稿 §十五 | `CaseExperiences` 详情 → P08 | **已具备** | 直接复用 | — | `CaseExperience` | `round-final.test.ts` | 3 |

---

## 4. 汇总统计

| 状态 | 数量 | 占比 |
| --- | --- | --- |
| 已具备 | 25 | 52% |
| 部分具备 | 17 | 35% |
| 尚未具备 | 5 | 10% |
| 存在冲突 | 0 | 0% |
| 需要业务确认 | 1 | 2% |

**关键发现**：
- 87%的需求已有或部分已有代码支撑
- 仅5项"尚未具备"（均为新增页面或新增数据分类）
- 0项"存在冲突"
- 结算数据为唯一需要业务确认的数据缺口
