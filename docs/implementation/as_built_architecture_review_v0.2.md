# 业务导向原型重构建成架构评审 v0.2（最终收口）

> 本文档以**实际代码为准**描述业务导向新版原型重构后的建成架构。设计稿目标仅作为验收参照，不作为建成事实；本文件列明"已建成"与"未实现/不纳入范围"两套事实。
>
> 评审基准：`main` 分支最终 HEAD（`b6ad02d` 之上的本轮收口提交）；验证时间 2026-08-03。

---

## 1. 建成基线

| 项 | 值 |
| --- | --- |
| 分支 | `main`（业务导向重构主体提交位于 `feat/business-oriented-redesign`，已合入 `main`） |
| 起始 HEAD（本轮收口前） | `b6ad02def7259c43bd7aa7b1797ce67b659a149a` |
| 技术栈 | Next.js 16.2.12（App Router）、React 19、TypeScript 严格模式、Tailwind CSS 4、shadcn/ui 组件、Recharts、lucide-react、pnpm、Vitest 3 |
| 自动测试 | **354 项通过（13 个测试文件）** |
| 类型检查 | `pnpm typecheck` 0 错误 |
| lint | `pnpm lint` 0 错误（2 条历史未使用变量警告） |
| 构建 | `pnpm build` 通过，14 个静态路由 + 4 个动态详情路由 |
| 运行验证 | `pnpm dev` 与 `pnpm build && pnpm start` 双环境 16 页面逐页验收通过 |

> 本轮收口对 next.config.ts 恢复了 ca88741 基线配置（移除临时用于 Cloudflare Pages 的 `output: 'export'`，该配置与 `next start` 运行验收冲突，详见最终验收报告 §8）。

---

## 2. 信息架构

建成架构与新版总控稿 §四、§五一致：

```text
一、综合监测       二、风险识别      三、线索预警       四、数据运行        五、规则知识
├─ 风险监测驾驶舱   ├─ 风险场景目录   ├─ 线索工作台      ├─ 监测数据         ├─ 规则阈值与行为基线
├─ 业务办理看板     └─ 风险监测结果   └─ 预警处置        └─ 数据运行监测     └─ 监管资料与案例档案
└─ 重点主体监测
```

- **5 个一级目录**：综合监测、风险识别、线索预警、数据运行、规则知识；
- **11 个二级业务入口**：风险监测驾驶舱、业务办理看板、重点主体监测、风险场景目录、风险监测结果、线索工作台、预警处置、监测数据、数据运行监测、规则阈值与行为基线、监管资料与案例档案；
- **4 个核心详情页**：风险监测场景详情、风险监测结果详情、异常行为线索详情、市场主体详情；
- **1 个兼容页面**：`/rules-knowledge`（旧 P08 入口过渡页，保留六页签与两新入口链接，深链不失效）；
- **9 个抽屉/阅读详情（A01—A09）**：无独立路由，承载于列表页抽屉（监测数据记录、数据问题、正式规则、待核准口径、行为基线、监管制度、业务口径、场景设计档案、案例）。

导航单一配置源：`src/config/navigation.ts`（`NAV_GROUPS`），布局与侧边栏统一引用，无重复菜单维护。

---

## 3. 实际路由

| 路由 | 页面 | 页面职责（建成） |
| --- | --- | --- |
| `/` | 根重定向 | 根入口 |
| `/dashboard` | 风险监测驾驶舱 | 当前监测运行状态、4 核心数字、当前重点关注、监测分析（结果趋势/场景分布/主体分布） |
| `/task-board` | 业务办理看板 | 线索办理总体压力、优先办理事项（前5条）、阶段/期限/预警概况、场景与主体办理分布 |
| `/market-entities` | 重点主体监测 | 重点关注/全部市场主体双页签、主体监测概况、常用视图、每行唯一"查看主体详情" |
| `/scenarios` | 风险场景目录 | 一期 18 场景、规则状态与运行状态分列、六类业务分类、状态化主操作 |
| `/monitoring-results` | 风险监测结果 | 正式/试算强区分、六类分类、常用视图、判断与去向两行、每行唯一"查看详情" |
| `/clues` | 线索工作台 | 在办/已办结双页签、常用阶段视图、精简查询、每行唯一"查看详情" |
| `/warning-disposition` | 预警处置 | 预警事项/处置事项/已完成三页签、正式预警与分类处置事项、临时保护措施分开 |
| `/monitoring-data` | 监测数据 | 六类数据分类（含结算数据缺口说明）、来源自动定位、记录详情抽屉、导出演示 |
| `/data-operations` | 数据运行监测 | 数据问题/受影响场景/重算与复核三页签 + 已完成、恢复与复核演示状态机 |
| `/rules-baselines` | 规则阈值与行为基线 | 正式规则与阈值/待核准口径/行为基线三页签、版本与"本次使用"定位 |
| `/knowledge-archives` | 监管资料与案例档案 | 监管制度/业务口径/场景设计档案/案例档案四页签、全局资料检索 |
| `/rules-knowledge` | 规则与知识（兼容页） | 旧六页签保留 + 两新入口链接，旧书签与深链不失效 |
| `/scenarios/[scenarioId]` | 风险监测场景详情 | 身份+规则/运行两类状态+当前结论+唯一主操作+五工作区（监测说明/规则与口径/近期结果/数据与运行/相关资料） |
| `/monitoring-results/[resultId]` | 风险监测结果详情 | 身份+判断/去向/数据状态/规则版本+唯一主操作+六工作区（结果说明/指标与判断/证据与明细/规则与来源/关联线索/数据更新） |
| `/clues/[clueId]` | 异常行为线索详情 | 身份+监测等级与办理阶段分开+当前待办+办理阶段导航+七工作区（线索概览/核实/认定/处置/证据资料/办理记录/关联信息），当前阶段工作区默认打开 |
| `/market-entities/[entityId]` | 市场主体详情 | 身份+当前关注摘要+5 项核心数字+当前最重要事项+唯一主操作+六页签（主体概览/市场行为/风险监测/异常行为线索/关联关系/资料与记录） |

---

## 4. 领域对象（建成关系）

`src/domains/types.ts` 定义的核心对象与关系（重构期间未修改领域类型，仅深化既有字段）：

```text
风险监测场景 MonitoringScenario
  │ 1—N
  ▼
风险监测结果 MonitoringResult（resultNature: 正式结果/试算结果；绑定形成时规则版本）
  │ 0—1 主承办
  ▼
异常行为线索 AbnormalBehaviorClue（阶段：待核实/核实中/待认定/已认定待处置/处置中/已办结）
  │ 认定
  ▼
异常行为认定（recognition：认定为异常行为/不认定为异常行为/暂无法认定）
  │ 正式处置（临时保护措施 tempProtection 独立，不等于正式处置）
  ▼
分类处置与归档（disposal 记录）

市场主体 MarketEntity（无风险评分/等级/违规概率字段）
  ├─ EntityAccount / EntityRelation / EntityMaterial / EntityImportantRecord（关联深化）
  └─ 关联结果、线索

监测数据 MonitoringDataRecord（五类：主体与账号/交易申报/成交与出清/系统访问/市场运行参考）
数据问题 DataIssue（状态：待处理…已完成；影响链：场景/结果/线索）

正式规则 FormalRule（阈值动作边界，绑定来源制度条款）
待核准口径 CandidateRule（只产生试算结果）
行为基线 ComparisonReference（比较参考，不替代阈值）
监管制度 RegulatoryDocument（含条款 RegulatoryClause）
业务口径 BusinessTerm
案例 CaseExperience（认定成立/不成立均覆盖）
```

关键不变量（均经自动测试与页面验证）：场景 ≠ 结果 ≠ 线索 ≠ 认定 ≠ 数据问题；正式与试算分离；预警/任务/高风险主体不是独立业务对象；场景设计档案不创建第二套场景。

---

## 5. Mock 与数据来源

### 5.1 当前使用的 fixtures

| fixture 文件 | 内容 |
| --- | --- |
| `src/mocks/fixtures/scenarios.ts` | 18 个风险监测场景（R2-S10…R6-S06），规则状态/运行状态独立 |
| `src/mocks/fixtures/results.ts` | 48 条风险监测结果（正式 42 + 试算），含行为数据、规则版本、数据更新前后版本 |
| `src/mocks/fixtures/clues.ts` | 15 条异常行为线索（在办 13 + 已办结 2），覆盖全部办理阶段与认定结果 |
| `src/mocks/fixtures/entities.ts` | 33 个市场主体 |
| `src/mocks/fixtures/data-records.ts` | 原始业务记录（申报链/成交链/访问链/市场参考） |
| `src/mocks/fixtures/data-issues.ts` | 数据问题（当前 + 历史），含影响链 |
| `src/mocks/fixtures/rules.ts` | 正式规则、待核准口径、比较参考 |
| `src/mocks/fixtures/knowledge.ts` | 监管制度（含条款）、业务口径、案例 |
| `src/mocks/fixtures/scenario-details.ts` | 场景监测逻辑深化数据 |
| `src/mocks/fixtures/entity-relations.ts` | 主体账号、关系、资料、重要记录 |

### 5.2 派生视图（不新增业务对象）

- 业务办理看板：从 `clues` 派生（`getTaskBoardStats` 等）；
- 预警处置：从 `clues` 筛选（`getWarningItems` 等）；
- 重点主体监测：从 `entities` + `results` + `clues` 派生（`getFocusEntities` 等）；
- 场景设计档案：从 `scenarios` + 规则 + 参考 + 制度 + 案例聚合（`getScenarioArchiveView`）。

### 5.3 尚未接入 / 数据缺口

- **结算数据**：数据能力缺口。当前 Mock 与领域模型不存在结算数据对象；监测数据页以明确能力缺口说明表达，未使用成交数据伪装。**不纳入本次已实现范围。**
- 后端/数据库/登录/权限：原型不建设。
- 生产规则配置与审批：原型不建设。
- 生产数据修复：原型不承担，数据运行监测仅演示影响与恢复流程。

---

## 6. 选择器（按业务能力）

选择器位于 `src/mocks/selectors.ts`、`selectors-round2.ts`、`selectors-detail.ts`、`selectors-deepened.ts`，页面统一通过 `@/mocks` 引用。

| 业务能力 | 核心选择器 |
| --- | --- |
| 场景目录/详情 | `getScenarios`、`getScenarioById`、`getScenarioDirectoryRows`、`getScenarioDetailView`、`sortScenariosForDirectory` |
| 结果列表/详情 | `getResults`、`getResultById`、`getResultDetailView`、`applyFormalResultView`、`applyTrialResultView`、`sortFormalResultsForViewing`、`sortTrialResultsForViewing`、`resolveRuleForResult` |
| 线索列表/详情 | `getClues`、`getClueById`、`getClueDetailView`、`getCluePrimaryAction`、`getClueDefaultWorkspace`、`applyActiveClueView`、`applyClosedClueView` |
| 主体列表/详情 | `getEntities`、`getEntityById`、`getEntityDetailView`、`getEntityProfile`、`getEntityRows`、`getFocusEntities`、`getEntityMonitorSummary`、`getEntityRecordChains` |
| 驾驶舱/看板/预警 | `getDashboardView`、`getTaskBoardStats`、`getPriorityTaskItems`、`getStageDistribution`、`getDeadlineBreakdown`、`getWarningDispositionStats`、`getWarningItems`、`getDisposalItems`、`getCompletedDisposalItems`、`getTempProtectionClues` |
| 监测数据 | `getDataRecords`、`getDataRecordById`、`getRecordChainByRecordId`、`queryEntityAccounts` |
| 数据运行 | `getCurrentDataIssues`、`getHistoricalDataIssues`、`getDataIssueStats`、`sortDataIssuesByBusinessImpact`、`getIssueAffectedScenarios`、`getIssueAffectedResults`、`getIssueAffectedClues`、`getIssueImpactChain`、`getIssueCompletionChecklist` |
| 规则知识 | `queryFormalRules`、`getFormalRuleById`、`queryCandidateRules`、`getCandidateRuleById`、`queryComparisonRefs`、`getComparisonRefById`、`queryRegulatoryDocuments`、`getRegulatoryDocumentById`、`getDocumentClauses`、`getClauseById`、`queryBusinessTerms`、`getBusinessTermById`、`queryCaseExperiences`、`getCaseExperienceById`、`getScenarioArchiveView`、`getKnowledgeStats` |

全部统计数字由选择器从基础 Mock 计算，页面不硬编码不一致数字；确定性数据，刷新不随机变化。

---

## 7. 公共组件（按职责分类）

| 分类 | 组件 |
| --- | --- |
| 导航/外壳 | `AppShell`、`TopBar`、`SideNavigation`（`src/components/navigation/`）、`(main)/layout.tsx` 内联布局 |
| 列表/页签 | `BusinessTable`、`CommonViewTabs`、`FormalTrialTabs`、`ScopeFilterBar`、`ActiveFilterTags` |
| 详情骨架 | `DetailStatusSummary`、`DetailTabs`、`KeyFactGrid`、`PrimaryNextAction`（`src/components/common/detail/`） |
| 返回上下文 | `ContextBackLink`（来源返回 + backParams 恢复筛选） |
| 状态/提示 | `StatusBadge`、`StatusBanner`、`DataImpactBanner`、`VersionNotice`、`SourceContextNotice` |
| 统计/数字 | `CompactStatCard`、`MetricCard` |
| 空态/表格 | `EmptyState`、`DetailDrawer` |
| 规则知识共享 | `knowledge-tabs.tsx`（`FormalRulesTab`/`CandidateRulesTab`/`ComparisonRefsTab`/`RegulationsTab`/`BusinessTermsTab`/`CasesTab`，`/rules-baselines` 与 `/knowledge-archives` 共用） |
| 结果图表/行为 | `ResultBehavior`、`ResultCharts` |
| 辅助 | `PageBreadcrumb`、`PageHeader`、`PageSectionNav`、`ProcessStepper`、`RuleCheckTable`、`SectionCard`、`EventTimeline`、`EvidenceList`、`FactSummary`、`EntityLink` |

UI 基础组件（`src/components/ui/`）：badge、button、card、input、select、separator、sheet、skeleton、table、tabs。

---

## 8. URL 与返回上下文（建成）

### 8.1 统一查询参数契约

`src/lib/search-params/index.ts` 定义 `ListParams`（60+ 参数）与 `parseListParams`/`buildListQuery`/`updateParam`/`removeParams`/`toSearchParams`/`detailHrefWithContext`。参数分三类：枚举白名单校验、自由文本（限长 64）、非法值回退默认。

### 8.2 来源与返回

- `from`：来源上下文标识（`dashboard`/`scenarios`/`market-entities`/`monitoring-results`/`clues`/`task-board`/`warning-disposition`/`data-operations`），详情页据此决定返回目标与来源文案；
- `backTab`：主体详情从列表进入时保留来源列表页签（`focus`/`all`），与详情页自身页签（`tab=overview/…`）分离；
- `backParams`：`ContextBackLink` 携带来源筛选，返回时恢复原页签、视图与筛选。

### 8.3 工作区与定位参数

- `ws`：场景/结果/线索详情工作区页签，写入 URL 刷新可恢复；
- `section`：预警处置等入口进入线索详情时的滚动定位区域（recognition/disposal/archive）；
- `highlightId`：主体详情高亮定位的结果/线索/关系；
- `tab`：主体详情六页签、线索工作台在办/已办结、预警处置三页签、数据运行当前/历史、知识页签等多处复用；
- `view`：常用业务视图（场景/结果/线索/主体/预警共用），写入 URL 刷新保持；
- `recordId`/`issueId`/`ruleId`/`ruleVersion`/`documentId`/`clauseId`/`termId`/`caseId`/`refId`：抽屉/详情定位深链。

### 8.4 深链与兼容路由

- 旧 `/rules-knowledge` 兼容页保留六页签与两新入口链接，`?tab=formal-rules&ruleId=…&ruleVersion=…` 深链不失效；
- 详情页可直接通过 URL 访问与刷新（`/scenarios/R2-S10` 等均 200）。

### 8.5 本轮修复（返回上下文）

- 市场主体详情进入结果/线索时，链接携带 `from=market-entities&tab=…&backTab=…`；
- 结果详情从主体进入时，返回链接指向具体主体详情页 `/market-entities/{entityId}`（主体追溯路径闭环）。

---

## 9. 测试和验收

| 项 | 结果 |
| --- | --- |
| 自动测试 | 354 项通过（13 个测试文件），覆盖领域、导航、业务不变量、核心链路、实体链路、各轮页面与详情、规则知识拆分、数据/规则/知识深化、最终交叉 |
| 类型检查 | `pnpm typecheck` 0 错误 |
| lint | `pnpm lint` 0 错误（2 条历史未使用变量警告） |
| 构建 | `pnpm build` 通过（14 静态 + 4 动态路由） |
| 开发环境 | `pnpm dev` 16 页面逐页核验：200、0 控制台错误、0 Hydration、0 横向溢出 |
| 生产环境 | `pnpm build && pnpm start` 16 页面逐页核验：200、0 控制台错误、0 Hydration、0 横向溢出 |
| 业务路径 | 9 条业务路径 61 步骤全部 PASS（`scripts/verify-round-final-paths.cjs`） |
| 截图证据 | `docs/implementation/evidence/round-4/` 16 张 1440×900 页面截图 + `rendered-content.json` + `path-verification.txt` |

浏览器脚本：`scripts/verify-round-final-browser.cjs`（16 页逐页验收 + 1920×1080 溢出复检）、`scripts/verify-round-final-paths.cjs`（9 条路径）、`scripts/verify-round-final-content.cjs`（逐页渲染事实提取）。

---

## 10. 未实现与不纳入范围能力

| 项 | 说明 |
| --- | --- |
| 真实结算数据未接入 | 数据能力缺口，未使用成交数据替代；不纳入本次已实现范围 |
| 未新增独立场景档案详情路由 | 场景设计档案完整详情（A08）未新增独立路由，继续使用现有场景详情页聚合 |
| 未建设生产规则配置与审批 | 规则阈值与行为基线页仅查询与追溯，明确标注"不提供编辑、审批或发布功能" |
| 原型不承担生产数据修复 | 数据运行监测仅演示影响与恢复流程，不直接修改业务结论 |
| 后端/数据库/登录/权限未建设 | 本地 Mock 驱动的低保真交互原型 |
| 自定义监测时间（驾驶舱日期选择）未实现 | 驾驶舱仅提供最新完整监测日/今日/近7天/近30天固定范围 |

> 以上均为真实限制或明确范围边界，不是"尚未完成的新版页面"；页面设计稿目标不作为建成事实。

---

## 11. 结论

建成架构与新版总控稿、15 份单页设计稿及实施契约 v0.2 一致：5 个一级目录、11 个二级入口、4 个核心详情页、1 个兼容页面全部建成并通过自动测试与开发/生产双环境运行验收；业务不变量在整站得到保持；未新增预警/任务/高风险主体/场景档案/结算数据等业务对象；领域类型与 Mock 业务事实未做本轮修改（除返回上下文缺陷的最小修复）。
