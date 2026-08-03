# 业务导向新版需求追踪验收矩阵 v0.2（最终收口）

## 1. 文档定位

本矩阵将新版总控稿、15 份新版单页设计稿、`03_prototype_implementation_contract_v0.2.md`、`04_mock_data_contract_addendum_v0.2.md`、`05_prototype_acceptance_checklist_v0.2.md` 中的可验收需求拆解为带稳定编号的条目，逐项追踪实施与验证证据，作为业务导向重构分轮次实施与最终验收的判定依据。

本矩阵为 **v0.2 最终收口版**：第一至第四轮实施条目与最终验收条目均已回填代码证据、测试证据、浏览器证据与截图证据。

旧矩阵 `requirements_traceability_matrix.md` 继续用于证明旧版代码与旧版设计的对应关系，不得删除。

## 2. 编号规则

| 前缀 | 含义 |
| --- | --- |
| `IA-REQ` | 信息架构与页面清单 |
| `NAV-REQ` | 导航与路由 |
| `BIZ-` | 业务不变量（实施契约 v0.2） |
| `P01-REQ`…`P11-REQ` | 对应 11 个二级入口页面设计稿 |
| `D01-REQ`…`D04-REQ` | 4 个核心详情页设计稿 |
| `MOCK-` | Mock 派生与数据能力缺口 |
| `ACCEPT-` | 验收清单 v0.2 检查项 |
| `FINAL-` | 最终收口验收项（本收口轮） |

## 3. 状态取值

| 取值 | 含义 |
| --- | --- |
| 已验证 | 已实现且具备代码、测试、浏览器或截图证据 |
| 部分实现 | 主路径可用，次要交互或边界情况未完全覆盖 |
| 未实现 | 未实施，留待后续 |
| 不纳入本次范围 | 明确不在本次原型已实现范围内，且有依据 |
| 存在限制 | 已实现但存在真实、明确的限制 |

## 4. 统计总览（最终）

> 最终收口后统计：第一至第四轮实施条目 + 最终验收条目。

| 维度 | 数量 |
| --- | --- |
| 信息架构与导航条目（已验证） | 9 |
| 业务不变量条目（已验证） | 9 |
| 11 个二级入口页面条目（P01—P11，已验证） | 26 |
| 4 个核心详情页条目（D01—D04，已验证） | 17 |
| Mock 与数据能力条目（已验证 / 不纳入本次范围） | 7 |
| 最终验收条目（FINAL-，已验证） | 6 |
| 已验证合计 | 73 |
| 部分实现 | 0 |
| 未实现 | 0 |
| 不纳入本次范围（结算数据 MOCK-006） | 1 |
| 存在限制 | 0 |

> 结算数据为数据能力缺口，状态为「不纳入本次已实现范围」：当前原型未接入真实结算数据，未使用成交数据替代。其余条目在本次收口范围内均已实现并通过自动测试、开发/生产环境运行验收与浏览器逐页核验。

---

## 5. 信息架构与导航

| 编号 | 设计要求 | 设计来源 | 页面/路由 | 状态 | 代码证据 | 测试证据 | 浏览器证据 | 截图证据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IA-REQ-001 | 5 个一级目录：综合监测、风险识别、线索预警、数据运行、规则知识 | 总控稿 §四 | 全局导航 | 已验证 | `src/config/navigation.ts` `NAV_GROUPS`（5 组） | `src/test/navigation.test.ts`（5 组断言） | `scripts/verify-round-final-browser.cjs` 16 页逐页核验 | `dashboard-final.png` 等 16 张 |
| IA-REQ-002 | 11 个二级业务入口名称与总控稿一致 | 总控稿 §五 | 全局导航 | 已验证 | `ALL_NAV_CHILDREN`（11 项） | `navigation.test.ts`（11 项名称/路由断言） | 同上 | 同上 |
| IA-REQ-003 | 4 个核心详情页可从业务路径进入 | 总控稿 §六、§七 | D01—D04 路由 | 已验证 | `isNavChildActive` 详情归属 | `navigation.test.ts`（详情路由归属断言） | 16 页核验含 4 个详情页样本 | `scenario-detail-final.png`、`result-detail-final.png`、`clue-detail-final.png`、`entity-detail-final.png` |
| IA-REQ-004 | 不再按旧 8 入口组织导航 | 总控稿 §四 | 全局导航 | 已验证 | `navigation.ts` 无旧入口 | `navigation.test.ts`（旧名不出现断言） | 16 页核验无旧入口 | 同上 |
| NAV-REQ-001 | 新增 `/task-board` 业务办理看板入口 | 第一轮实施契约 §2；页面清单 v0.2 §3 | `/task-board` | 已验证 | `src/app/(main)/task-board/page.tsx` | `src/test/round-1-clue-views.test.ts` | 16 页核验 PASS | `task-board-final.png` |
| NAV-REQ-002 | 新增 `/warning-disposition` 预警处置入口 | 第一轮实施契约 §2 | `/warning-disposition` | 已验证 | `warning-disposition/page.tsx` | `round-1-clue-views.test.ts` | 16 页核验 PASS | `warning-disposition-final.png` |
| NAV-REQ-003 | `/rules-knowledge` 拆分为 `/rules-baselines` 与 `/knowledge-archives` | 第一轮实施契约 §2 | 两新路由 | 已验证 | 两页面 + `src/components/knowledge/knowledge-tabs.tsx` | `src/test/rules-knowledge-split.test.ts` | 16 页核验 PASS | `rules-baselines-final.png`、`knowledge-archives-final.png` |
| NAV-REQ-004 | 旧路由 `/rules-knowledge` 兼容不失效 | 路由迁移方案 §2 | `/rules-knowledge` | 已验证 | 过渡页 `rules-knowledge/page.tsx`（保留六页签 + 两新入口链接） | `navigation.test.ts`（页面文件存在） | 16 页核验 200，深链 `?tab=…&ruleId=…&ruleVersion=…` 正常 | `rules-knowledge-compatibility-final.png` |
| NAV-REQ-005 | 页面标题、面包屑与基础路由测试随导航更新 | 第一轮实施契约 §2.1 | 全局 | 已验证 | `PageBreadcrumb.tsx` | `navigation.test.ts`（面包屑断言） | 16 页核验标题一致 | 同上 |

## 6. 业务不变量

| 编号 | 设计要求 | 设计来源 | 页面/路由 | 状态 | 代码证据 | 测试证据 | 浏览器证据 | 截图证据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| BIZ-001 | 场景、结果、线索、认定、数据问题不混淆 | 总控稿 §三；契约 v0.2 §5 | 全局 | 已验证 | `src/domains/types.ts` 独立类型 | `src/test/business-invariants.test.ts` | 16 页逐页核验 | 全部截图 |
| BIZ-002 | 正式结果来自已生效规则，试算不生成正式线索、不进入正式统计 | 总控稿 §三.3；契约 v0.2 §6 | 驾驶舱、结果、线索 | 已验证 | `resultNature`/`trial` 集合；`getDashboardView` 排除 trial | `business-invariants.test.ts`、`core-chain.test.ts` | 驾驶舱正式数字与结果页一致 | `dashboard-final.png`、`monitoring-results-final.png` |
| BIZ-003 | 数据不足不显示"未发现异常"，显示暂不可监测/部分受影响 | 总控稿 §三.5；契约 v0.2 §5 | 场景、结果、监测数据 | 已验证 | 运行状态与数据问题选择器 | `business-invariants.test.ts` | 场景目录暂不可监测不显示 0 条（P2 路径） | `scenarios-final.png`、`data-operations-final.png` |
| BIZ-004 | 监测等级不等于认定结果，三者独立 | 总控稿 §三.2；契约 v0.2 §13 | 线索工作台、线索详情、预警处置 | 已验证 | 字段独立 | `business-invariants.test.ts` | P4 路径：预警处置→线索详情等级/认定分离 | `warning-disposition-final.png`、`clue-detail-final.png` |
| BIZ-005 | 预警处置不创建新业务对象 | 总控稿 §12.2；契约 v0.2 §8 | `/warning-disposition` | 已验证 | `getWarningItems`/`getDisposalItems`/`getCompletedDisposalItems` 仅从 `clues` 筛选 | `round-1-clue-views.test.ts`（无新编号断言） | P4 路径：处置事项下钻原线索详情 | `warning-disposition-final.png` |
| BIZ-006 | 业务办理看板不创建任务对象 | 总控稿 §12.2；契约 v0.2 §9 | `/task-board` | 已验证 | `getTaskBoardStats`/`getPriorityTaskItems` 从现有线索派生 | `round-1-clue-views.test.ts` | P3 路径：看板优先事项为真实线索 | `task-board-final.png` |
| BIZ-007 | 重点主体不产生风险评分、风险等级、违规概率 | 总控稿 §16；契约 v0.2 §10 | `/market-entities` | 已验证 | `MarketEntity` 无评分字段 | `business-invariants.test.ts`、`round-final.test.ts` | 主体列表/详情无风险评级（P5 路径） | `market-entities-final.png`、`entity-detail-final.png` |
| BIZ-008 | 场景设计档案不创建第二套场景对象 | 契约 v0.2 §11 | `/knowledge-archives` | 已验证 | `getScenarioArchiveView()` 纯聚合，不新增类型 | `rules-knowledge-split.test.ts`（聚合与引用断言）、`round-4-data-rules-knowledge.test.ts` | 场景设计档案页签展示现有场景聚合（P8 路径） | `knowledge-archives-final.png` |
| BIZ-009 | 阈值属于正式规则，基线不替代阈值、基线偏离不单独形成线索 | 总控稿 §三.4；契约 v0.2 §7 | 规则阈值与行为基线 | 已验证 | `FormalRule`/`ComparisonReference` 分离；基线标注"不替代正式阈值" | `business-invariants.test.ts`、`round-4-data-rules-knowledge.test.ts` | 规则基线页固定概念说明（P7 路径） | `rules-baselines-final.png` |

## 7. 综合监测

### 7.1 风险监测驾驶舱（P01）

| 编号 | 设计要求 | 设计来源 | 页面/路由 | 状态 | 代码证据 | 测试证据 | 浏览器证据 | 截图证据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P01-REQ-001 | 默认视图为"最新完整监测日" | P01 设计稿 v0.2 §四 | `/dashboard` | 已验证 | `getDashboardView('最新完整监测日')`；`dashboardBounds` | `round-2-daily-entries.test.ts`「驾驶舱最新完整监测日默认视图」 | 16 页核验默认监测时间 | `dashboard-final.png` |
| P01-REQ-002 | 4 个核心数字（正式结果/达到线索条件/在办线索/近期涉及主体） | P01 设计稿 v0.2 §三 | `/dashboard` | 已验证 | 4 个 `CompactStatCard`；`getDashboardView` | `round-2-daily-entries.test.ts`「跨页面正式结果口径一致」 | 驾驶舱数字与结果页一致（P1 路径） | `dashboard-final.png` |
| P01-REQ-003 | 第一屏：运行状态 → 4 核心数字 → 重点关注 → 一个分析区域 | P01 设计稿 v0.2 §五、§六 | `/dashboard` | 已验证 | `StatusBanner` → 4 卡 → 当前重点关注 → 监测分析页签 | `round-2-daily-entries.test.ts`「重点关注事项按业务优先级排序」 | 16 页核验首屏结构 | `dashboard-final.png` |
| P01-REQ-004 | 无综合市场风险分、风险主体排行、装饰性地图 | 总控稿 §十六 | `/dashboard` | 已验证 | 无相关组件 | `round-final.test.ts` + `round-2-daily-entries.test.ts` 禁止概念扫描 | 16 页核验 | `dashboard-final.png` |
| P01-REQ-005 | 试算结果不进入正式统计 | 总控稿 §三.3 | `/dashboard` | 已验证 | `getDashboardView` 排除 trial | `round-final.test.ts` + `round-2-daily-entries.test.ts`「正式与试算集合无交叉」 | P9 路径：试算页无正式线索操作 | `dashboard-final.png` |

### 7.2 业务办理看板（P02）

| 编号 | 设计要求 | 设计来源 | 页面/路由 | 状态 | 代码证据 | 测试证据 | 浏览器证据 | 截图证据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P02-REQ-001 | 只聚合现有线索数据，4 核心数字 | P02 设计稿 v0.1 §七 | `/task-board` | 已验证 | `getTaskBoardStats` | `round-1-clue-views.test.ts`（在办=线索工作台 active） | 16 页核验 4 卡为真实数字 | `task-board-final.png` |
| P02-REQ-002 | 优先办理事项（前5条）按超期→临期→严重预警→待认定→待处置排序 | P02 设计稿 v0.1 §八 | `/task-board` | 已验证 | `getPriorityTaskItems`（业务顺序评分） | `round-1-clue-views.test.ts`（排序断言） | P3 路径：优先事项为真实线索 | `task-board-final.png` |
| P02-REQ-003 | 办理阶段/期限/预警概况/场景与主体分布 | P02 设计稿 v0.1 §九—§十三 | `/task-board` | 已验证 | `getStageDistribution`/`getDeadlineBreakdown`/`getWarningDispositionStats`/`getSceneHandlingDistribution`/`getEntityHandlingDistribution`/`getRecentHandlingProgress` | `round-1-clue-views.test.ts` + `round-2-daily-entries.test.ts` | P3 路径 PASS | `task-board-final.png` |
| P02-REQ-004 | 全页主要操作"查看线索工作台" | P02 设计稿 v0.1 §一 | `/task-board` | 已验证 | 主按钮链接 `/clues?tab=active` | 浏览器 PASS | P3 路径起点 | `task-board-final.png` |

### 7.3 重点主体监测（P03）

| 编号 | 设计要求 | 设计来源 | 页面/路由 | 状态 | 代码证据 | 测试证据 | 浏览器证据 | 截图证据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P03-REQ-001 | 改名"重点主体监测"，默认展示重点关注主体 | P03 设计稿 v0.2 §一、§四 | `/market-entities` | 已验证 | `market-entities-view.tsx` h1 + `tab=focus` 默认 | `round-2-daily-entries.test.ts`「重点主体监测选择器」 | 16 页核验默认重点关注 | `market-entities-final.png` |
| P03-REQ-002 | "重点关注主体"判定：近期正式结果或在办/预警线索或多场景 | P03 设计稿 v0.2 §四 | `/market-entities` | 已验证 | `isFocusEntity`（在办/临期超期/正式预警/数据待复核/监管转办/多场景/达到线索条件） | `round-2-daily-entries.test.ts`「重点关注主体均有可解释的关注原因」 | P5 路径起点 | `market-entities-final.png` |
| P03-REQ-003 | 无主体风险分/等级/违规概率 | P03 设计稿 v0.2 §禁止 | `/market-entities` | 已验证 | `MarketEntity` 无评分字段 | `round-final.test.ts` + `round-2-daily-entries.test.ts`「页面不包含禁止业务概念」 | P5 路径：无风险评级 | `market-entities-final.png` |

## 8. 风险识别

### 8.1 风险场景目录（P04）

| 编号 | 设计要求 | 设计来源 | 页面/路由 | 状态 | 代码证据 | 测试证据 | 浏览器证据 | 截图证据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P04-REQ-001 | 改名"风险场景目录"，运行状态前置 | P04 设计稿 v0.2 §一、§四 | `/scenarios` | 已验证 | `scenarios-view.tsx` + `getScenarioDirectoryRows` | `round-2-daily-entries.test.ts`「风险场景目录选择器」 | P2 路径：暂不可监测场景→数据运行监测 | `scenarios-final.png` |
| P04-REQ-002 | 规则状态与运行状态两个独立字段 | P04 设计稿 v0.2 §五 | `/scenarios` | 已验证 | `getScenarioDirectoryRows` 独立 `ruleStatus`/`runStatus` 列 | `core-chain.test.ts` + `round-2-daily-entries.test.ts`「规则状态与运行状态分开统计」 | 场景目录两列分开展示 | `scenarios-final.png` |
| P04-REQ-003 | 主要操作按状态变化：查看结果/试算/数据问题/启用条件 | P04 设计稿 v0.2 §六 | `/scenarios` | 已验证 | `getScenarioDirectoryRows` `primaryAction` 按规则/运行状态派生 | `round-2-daily-entries.test.ts`「每行唯一主要操作按状态变化」 | P2/P9 路径：数据问题与试算入口正确 | `scenarios-final.png` |

### 8.2 风险监测结果（P05）

| 编号 | 设计要求 | 设计来源 | 页面/路由 | 状态 | 代码证据 | 测试证据 | 浏览器证据 | 截图证据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P05-REQ-001 | 正式/试算强区分 | P05 设计稿 v0.2 §三 | `/monitoring-results` | 已验证 | 正式/试算页签 + 试算紫色横幅；`applyFormalResultView`/`applyTrialResultView` | `round-final.test.ts` + `round-2-daily-entries.test.ts`「风险监测结果选择器」 | P9 路径：试算页明确非正式 | `monitoring-results-final.png` |
| P05-REQ-002 | 六类业务分类视图 | P05 设计稿 v0.2 §四 | `/monitoring-results` | 已验证 | `RISK_CATEGORIES` 单一配置 + 分类入口 | `round-2-daily-entries.test.ts`「六类风险识别分类单一配置」 | 分类入口可筛选 | `monitoring-results-final.png` |
| P05-REQ-003 | 首屏：正式/试算 + 分类 + 常用视图 + 结果列表 | P05 设计稿 v0.2 §首屏 | `/monitoring-results` | 已验证 | `monitoring-results-view.tsx` 首屏结构 | `round-2-daily-entries.test.ts`「正式结果常用视图过滤正确」 | P1 路径：达到线索条件视图可进入 | `monitoring-results-final.png` |

## 9. 线索预警

### 9.1 线索工作台（P06）

| 编号 | 设计要求 | 设计来源 | 页面/路由 | 状态 | 代码证据 | 测试证据 | 浏览器证据 | 截图证据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P06-REQ-001 | 首屏：在办/已办结 + 常用阶段视图 + 简洁查询 + 线索列表 | P06 设计稿 v0.2 §三 | `/clues` | 已验证 | `clues-view.tsx` + `getActiveClueViewCounts`/`getClosedClueViewCounts` | `round-2-daily-entries.test.ts`「线索工作台选择器」 | 16 页核验 | `clues-final.png` |
| P06-REQ-002 | 与预警处置明确分工，不展示非正式预警 | P06 设计稿 v0.2 §去重 | `/clues` | 已验证 | 在办视图只含正式阶段 | `round-2-daily-entries.test.ts`「预警处置是全部在办线索的子集」 | 线索工作台仅一个预警入口 | `clues-final.png` |
| P06-REQ-003 | 主要操作"查看线索详情" | P06 设计稿 v0.2 §一 | `/clues` | 已验证 | 每行唯一 `detailHrefWithContext`；移除列表内分派/登记操作 | `round-2-daily-entries.test.ts`「列表页只提供查看详情类主要操作」 | P3 路径：线索详情返回上下文保留 | `clues-final.png` |

### 9.2 预警处置（P07）

| 编号 | 设计要求 | 设计来源 | 页面/路由 | 状态 | 代码证据 | 测试证据 | 浏览器证据 | 截图证据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P07-REQ-001 | 三页签：预警事项/处置事项/已完成 | P07 设计稿 v0.1 §五 | `/warning-disposition` | 已验证 | 三页签 + `getWarningItems`/`getDisposalItems`/`getCompletedDisposalItems` | `round-1-clue-views.test.ts`（已完成仅含已办结认定异常记录） | P4 路径：三页签切换正常 | `warning-disposition-final.png` |
| P07-REQ-002 | 只展示正式预警和已进入处置的线索 | P07 设计稿 v0.1 §一 | `/warning-disposition` | 已验证 | 选择器仅筛选 `一般`/`严重` 与 `已认定待处置`/`处置中` | `round-1-clue-views.test.ts`（未认定不进入处置） | P4 路径 | `warning-disposition-final.png` |
| P07-REQ-003 | 不建立预警编号，跳转线索详情对应区域 | P07 设计稿 v0.1 §二 | `/warning-disposition` | 已验证 | `sectionForClue` → `/clues/[clueId]?from=warning-disposition&backTab=…&section=…` | `round-1-clue-views.test.ts`（无新编号断言） | P4 路径：下钻原线索详情并带返回上下文 | `warning-disposition-final.png` |

## 10. 数据运行

### 10.1 监测数据（P08）

| 编号 | 设计要求 | 设计来源 | 页面/路由 | 状态 | 代码证据 | 测试证据 | 浏览器证据 | 截图证据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P08-REQ-001 | 按来源自动定位查询 | P08 设计稿 v0.2 §来源定位 | `/monitoring-data` | 已验证 | `monitoring-data-view.tsx` `categoryForScenario()`；`resultId`/`clueId`/`entityId` 来源定位 | `round-4-data-rules-knowledge.test.ts`（六分类与来源定位） | P6 路径：`?resultId=…` 来源上下文展示 | `monitoring-data-final.png` |
| P08-REQ-002 | 无查询结果不解释为没有发生相关行为 | P08 设计稿 v0.2 §空状态 | `/monitoring-data` | 已验证 | 三类空状态组件（有筛选/无筛选/来源对象） | `core-chain.test.ts`、`round-4-data-rules-knowledge.test.ts` | 结算页签空态为能力缺口说明 | `monitoring-data-final.png` |
| P08-REQ-003 | 六类数据分类完整（含结算数据分类入口） | P08 设计稿 v0.2 §一 | `/monitoring-data` | 已验证 | `MONITORING_DATA_CATEGORIES` 六分类（accounts/submission/trade/settlement/access/reference） | `round-4-data-rules-knowledge.test.ts`（六分类单一配置） | 结算页签展示能力缺口说明 | `monitoring-data-final.png` |
| P08-REQ-004 | 结算数据缺口正确表达，不使用成交数据伪装 | 04_mock_data_contract_addendum v0.2 §4 | `/monitoring-data?category=settlement` | 不纳入本次范围 | 页面渲染"当前原型尚未接入结算数据，本页暂不提供结算数据查询"；未创建结算对象 | `round-4-data-rules-knowledge.test.ts`（结算缺口断言） | `monitoring-data-final.png` 展示结算缺口 | `monitoring-data-final.png` |

> **结算数据状态：不纳入本次已实现范围。** 当前原型未接入真实结算数据，未使用成交数据替代；监测数据页以明确能力缺口说明表达（见 P08-REQ-004、MOCK-006）。

### 10.2 数据运行监测（P09）

| 编号 | 设计要求 | 设计来源 | 页面/路由 | 状态 | 代码证据 | 测试证据 | 浏览器证据 | 截图证据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P09-REQ-001 | 默认按业务影响排序，未完成数据问题前置 | P09 设计稿 v0.2 §默认视图 | `/data-operations` | 已验证 | `sortDataIssuesByBusinessImpact`；`tab=current` 默认；4 核心数字状态横幅 | `round-4-data-rules-knowledge.test.ts`（业务影响排序） | 16 页核验默认数据问题页签 | `data-operations-final.png` |
| P09-REQ-002 | 每项问题说明影响什么和不影响什么 | P09 设计稿 v0.2 §影响 | `/data-operations` | 已验证 | `DataIssue.impactDescription`/`noImpactDescription` | `business-invariants.test.ts`、`round-4-data-rules-knowledge.test.ts` | P2 路径：受影响场景/结果/线索 | `data-operations-final.png` |
| P09-REQ-003 | 数据问题不进入市场风险和线索统计 | P09 设计稿 v0.2 §统计 | `/data-operations` | 已验证 | 选择器独立统计（`getDataIssueStats` 与结果/线索统计分离） | `round-final.test.ts`、`round-4-data-rules-knowledge.test.ts` | 数据问题计数独立展示 | `data-operations-final.png` |
| P09-REQ-004 | 三页签视图：数据问题/受影响场景/重算与复核 + 已完成历史页签 | P09 设计稿 v0.2 §三页签 | `/data-operations` | 已验证 | `tab` 参数（current/history）+ `view`（scenarios/recalc）+ `getIssueAffectedScenarios`/`getIssueAffectedResults`/`getIssueAffectedClues`/`getIssueCompletionChecklist` | `round-4-data-rules-knowledge.test.ts`（影响链与完成清单） | P2 路径：受影响对象跳转 | `data-operations-final.png` |
| P09-REQ-005 | 恢复、重算与业务复核状态可演示（不修改 Mock） | P09 设计稿 v0.2 §恢复 | `/data-operations` | 已验证 | 本地演示状态机 `nextDemoStep`（重置演示状态）；恢复与重算 5 阶段清单 | `round-4-data-rules-knowledge.test.ts`（只读派生） | 页面"重置演示状态"可用 | `data-operations-final.png` |

## 11. 规则知识

### 11.1 规则阈值与行为基线（P10）

| 编号 | 设计要求 | 设计来源 | 页面/路由 | 状态 | 代码证据 | 测试证据 | 浏览器证据 | 截图证据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P10-REQ-001 | 三页签：正式规则与阈值/待核准口径/行为基线 | P10 设计稿 v0.2 §页签 | `/rules-baselines` | 已验证 | `rules-baselines/page.tsx` + `knowledge-tabs.tsx` | `rules-knowledge-split.test.ts`（数据承接与隔离断言） | P7 路径：本次使用规则定位 | `rules-baselines-final.png` |
| P10-REQ-002 | 正式规则与待核准内容有明确文字区分 | P10 设计稿 v0.2 §区分 | `/rules-baselines` | 已验证 | 顶部固定概念说明 + 待核准页签黄色提示 | `core-chain.test.ts`、`round-4-data-rules-knowledge.test.ts` | 16 页核验 | `rules-baselines-final.png` |
| P10-REQ-003 | 基线标注"不替代正式阈值" | P10 设计稿 v0.2 §基线 | `/rules-baselines` | 已验证 | 行为基线（比较参考）页签与卡片明确标注"不替代正式规则/阈值" | `round-4-data-rules-knowledge.test.ts`（基线不替代阈值断言） | 16 页核验 | `rules-baselines-final.png` |
| P10-REQ-004 | 深化查询：正式规则/待核准口径/比较参考独立查询选择器 | P10 设计稿 v0.2 §查询 | `/rules-baselines` | 已验证 | `queryFormalRules`/`getFormalRuleById`/`queryCandidateRules`/`getCandidateRuleById`/`queryComparisonRefs`/`getComparisonRefById` | `round-4-data-rules-knowledge.test.ts`（查询与版本定位） | P7 路径：`ruleId`/`ruleVersion` 深链 | `rules-baselines-final.png` |
| P10-REQ-005 | 规则版本与"本次使用"定位，来源条款进入知识档案 | P10 设计稿 v0.2 §版本 | `/rules-baselines` | 已验证 | `resolveRuleForResult` 定位形成时版本；`clauseRefs` → `/knowledge-archives` | `round-4-data-rules-knowledge.test.ts`（来源条款追溯） | P7 路径：规则基线→来源制度 | `rules-baselines-final.png`、`result-detail-final.png` |

### 11.2 监管资料与案例档案（P11）

| 编号 | 设计要求 | 设计来源 | 页面/路由 | 状态 | 代码证据 | 测试证据 | 浏览器证据 | 截图证据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P11-REQ-001 | 四页签：监管制度/业务口径/场景设计档案/案例档案 | P11 设计稿 v0.2 §页签 | `/knowledge-archives` | 已验证 | `knowledge-archives/page.tsx` + `knowledge-tabs.tsx` | `rules-knowledge-split.test.ts`（制度/口径/案例承接断言） | 16 页核验四页签切换 | `knowledge-archives-final.png` |
| P11-REQ-002 | 场景设计档案聚合已有对象 | P11 设计稿 v0.2 §十二 | `/knowledge-archives?tab=scenario-archives` | 已验证 | `getScenarioArchiveView()`（场景+正式规则/候选口径/基线/制度/案例数量聚合） | `rules-knowledge-split.test.ts`（聚合与引用断言）、`round-4-data-rules-knowledge.test.ts` | P8 路径：场景档案→场景详情 | `knowledge-archives-final.png` |
| P11-REQ-003 | 案例覆盖认定成立和不成立，不自动套用结论 | P11 设计稿 v0.2 §案例 | `/knowledge-archives` | 已验证 | `CaseExperience`（认定成立/不成立均覆盖） | `business-invariants.test.ts` | 案例页签核验 | `knowledge-archives-final.png` |
| P11-REQ-004 | 深化查询：制度/条款/口径/案例独立查询与来源条款追溯 | P11 设计稿 v0.2 §检索 | `/knowledge-archives` | 已验证 | `queryRegulatoryDocuments`/`getRegulatoryDocumentById`/`getDocumentClauses`/`getClauseById`/`queryBusinessTerms`/`getBusinessTermById`/`queryCaseExperiences`/`getCaseExperienceById` + 全局搜索框 | `round-4-data-rules-knowledge.test.ts`（资料检索与条款追溯） | 全局搜索框可用 | `knowledge-archives-final.png` |

## 12. 核心详情页

### 12.1 风险监测场景详情（D01）

| 编号 | 设计要求 | 设计来源 | 页面/路由 | 状态 | 代码证据 | 测试证据 | 浏览器证据 | 截图证据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D01-REQ-001 | 主要操作按规则/运行状态动态变化 | 场景详情设计稿 v0.2 §操作 | `/scenarios/[scenarioId]` | 已验证 | `getScenarioDetailView().primaryAction`（查看监测结果/试算结果/数据问题/启用条件） | `round-3-detail-pages.test.ts`「主要操作随状态变化」 | 16 页核验 + P2/P8 路径 | `scenario-detail-final.png` |
| D01-REQ-002 | 页面结构：场景说明→规则/运行状态→近期监测→监测逻辑→线索条件→数据要求→规则依据 | 场景详情设计稿 v0.2 §结构 | `/scenarios/[scenarioId]` | 已验证 | `scenario-detail-view.tsx` 五工作区（monitor/rules/results/data/materials） | `round-3-detail-pages.test.ts`「规则状态与运行状态分开」等 | 16 页核验 | `scenario-detail-final.png` |

### 12.2 风险监测结果详情（D02）

| 编号 | 设计要求 | 设计来源 | 页面/路由 | 状态 | 代码证据 | 测试证据 | 浏览器证据 | 截图证据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D02-REQ-001 | 首屏：当前结论和去向→关键事实→正式规则核对 | 结果详情设计稿 v0.2 §首屏 | `/monitoring-results/[resultId]` | 已验证 | `result-detail-view.tsx` 首屏 + `ws=rules` 规则与来源工作区 | `round-3-detail-pages.test.ts`「正式与试算明显区分」 | P1/P5/P7 路径 | `result-detail-final.png` |
| D02-REQ-002 | 主要操作按结果状态动态变化 | 结果详情设计稿 v0.2 §操作 | `/monitoring-results/[resultId]` | 已验证 | `getResultDetailView().primaryAction`（查看异常行为线索/纳入持续关注/确认查看并留存/查看更新影响/查看候选口径） | `round-3-detail-pages.test.ts`「已生成线索的结果不提供认定和处置」 | P1 路径 | `result-detail-final.png` |
| D02-REQ-003 | 版本追溯：结果→形成时规则与数据版本 | 结果详情设计稿 v0.2 §版本 | `/monitoring-results/[resultId]` | 已验证 | `resolveRuleForResult`；`previousVersionId` 数据更新前后版本保留 | `round-3-detail-pages.test.ts`「规则版本定位」 | P7 路径：规则基线含 `ruleId`/`ruleVersion` | `result-detail-final.png` |
| D02-REQ-004 | 已生成线索的结果只提供查看线索入口 | 结果详情设计稿 v0.2 §去重 | `/monitoring-results/[resultId]` | 已验证 | `JR-20260802-0017` 主操作仅"查看异常行为线索" | `round-3-detail-pages.test.ts`「达到线索条件不等于已生成线索」 | P1 路径 | `result-detail-final.png` |
| D02-REQ-005 | 正式与试算强区分，试算不出现正式线索/认定/处置 | 结果详情设计稿 v0.2 §试算差异 | `/monitoring-results/[resultId]` | 已验证 | 试算固定"试算结果，仅用于口径评审"；`clue=null` | `round-3-detail-pages.test.ts`「试算结果不出现正式线索」 | P9 路径 | `result-detail-final.png` |

### 12.3 异常行为线索详情（D03）

| 编号 | 设计要求 | 设计来源 | 页面/路由 | 状态 | 代码证据 | 测试证据 | 浏览器证据 | 截图证据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D03-REQ-001 | 每个阶段只显示一个主要操作 | 线索详情设计稿 v0.2 §操作 | `/clues/[clueId]` | 已验证 | `getCluePrimaryAction` 按阶段返回唯一主操作 | `round-3-detail-pages.test.ts`「唯一主要操作随阶段变化」 | P3 路径多阶段样本 | `clue-detail-final.png` |
| D03-REQ-002 | 首屏：状态+当前待办+办理阶段导航+当前阶段工作区 | 线索详情设计稿 v0.2 §首屏 | `/clues/[clueId]` | 已验证 | `getClueDefaultWorkspace` 当前阶段工作区默认打开 | `round-3-detail-pages.test.ts`「默认工作区随当前阶段变化」 | P3 路径：处置样本 `section=disposal` 定位 | `clue-detail-final.png` |
| D03-REQ-003 | 主体说明作为证据，不等于核实结论 | 线索详情设计稿 v0.2 §核实 | `/clues/[clueId]` | 已验证 | 核实工作区固定"主体说明是证据之一" | `round-3-detail-pages.test.ts` | P3 路径 | `clue-detail-final.png` |
| D03-REQ-004 | 数据更新只生成重新核实提示，不自动关闭线索或覆盖认定 | 线索详情设计稿 v0.2 §数据更新 | `/clues/[clueId]` | 已验证 | `dataUpdateNotice` 独立提示条；`XS-20260802-0014` 不自动改写认定 | `round-3-detail-pages.test.ts`「数据更新待复核不自动改写认定」 | P3 路径：待认定样本 | `clue-detail-final.png` |
| D03-REQ-005 | 监测等级与办理阶段分开 | 线索详情设计稿 v0.2 §状态 | `/clues/[clueId]` | 已验证 | 首屏 `DetailStatusSummary` 两类独立状态 | `round-3-detail-pages.test.ts`「监测等级与办理阶段分开」 | P4 路径：等级/认定分离 | `clue-detail-final.png` |
| D03-REQ-006 | 正式处置必须以"认定为异常行为"为前提 | 线索详情设计稿 v0.2 §处置 | `/clues/[clueId]` | 已验证 | `canDispose` 仅 `recognized` 成立；临时保护措施单独展示 | `round-3-detail-pages.test.ts`「不认定不能进入正式处置」等 | P3 路径处置样本 | `clue-detail-final.png` |

### 12.4 市场主体详情（D04）

| 编号 | 设计要求 | 设计来源 | 页面/路由 | 状态 | 代码证据 | 测试证据 | 浏览器证据 | 截图证据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D04-REQ-001 | 六个页签保留：概览/市场行为/风险监测/异常行为线索/关联关系/资料与记录 | 主体详情设计稿 v0.2 §页签 | `/market-entities/[entityId]` | 已验证 | `entity-detail-view.tsx` 六页签并加用途说明 | `entity-chain.test.ts` | 16 页核验 | `entity-detail-final.png` |
| D04-REQ-002 | 从不同入口自动打开对应页签 | 主体详情设计稿 v0.2 §定位 | `/market-entities/[entityId]` | 已验证 | URL `tab` 参数定位；`backTab` 与详情页自身页签分离 | `entity-chain.test.ts`、`round-3-detail-pages.test.ts`「返回上下文」 | P5 路径：`tab=monitoring` 定位 | `entity-detail-final.png` |
| D04-REQ-003 | 首屏突出当前最重要事项 | 主体详情设计稿 v0.2 §首屏 | `/market-entities/[entityId]` | 已验证 | 首屏主体身份+当前关注摘要+5 项核心数字+当前最重要事项+唯一主操作 | `round-3-detail-pages.test.ts`「当前关注摘要使用客观事实」 | P5 路径 | `entity-detail-final.png` |
| D04-REQ-004 | 不新增主体风险分/风险等级/违规概率/高风险标签 | 主体详情设计稿 v0.2 §不新增 | `/market-entities/[entityId]` | 已验证 | `MarketEntity` 无评分字段 | `round-3-detail-pages.test.ts`「不新增主体风险分与高风险标签」 | P5 路径：无风险评级 | `entity-detail-final.png` |
| D04-REQ-005 | 从主体进入结果/线索时携带返回上下文，返回具体主体详情 | 总控稿 §9.6、§9.7；页面清单 v0.2 §4.15 | `/market-entities/[entityId]` | 已验证 | `resultDetailHref`/`clueDetailHref` 携带 `from=market-entities&tab=…&backTab=…`；结果详情从主体进入时返回 `/market-entities/{entityId}` | `round-3-detail-pages.test.ts`「主体详情：从主体进入结果/线索时携带返回上下文」（2 项，本轮新增） | P5 路径：主体详情→结果详情→返回主体详情页签定位 | `entity-detail-final.png`、`result-detail-final.png` |

## 13. Mock 与数据能力

| 编号 | 设计要求 | 设计来源 | 页面/路由 | 状态 | 代码证据 | 测试证据 | 浏览器证据 | 截图证据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MOCK-001 | 业务办理看板从现有线索派生 | 04_mock_data_contract_addendum v0.2 §2.1 | `/task-board` | 已验证 | `getTaskBoardStats`/`getPriorityTaskItems`/`getStageDistribution`/`getDeadlineBreakdown`（`selectors-deepened.ts`） | `round-1-clue-views.test.ts` | P3 路径 | `task-board-final.png` |
| MOCK-002 | 预警处置从现有线索派生 | addendum v0.2 §2.2 | `/warning-disposition` | 已验证 | `getWarningDispositionStats`/`getWarningItems`/`getDisposalItems`/`getCompletedDisposalItems`/`getTempProtectionClues` | `round-1-clue-views.test.ts` | P4 路径 | `warning-disposition-final.png` |
| MOCK-003 | 重点主体从现有主体及关联结果、线索派生 | addendum v0.2 §2.3 | `/market-entities` | 已验证 | `getFocusEntities`/`getEntityRows`/`getEntityMonitorSummary`（`selectors-round2.ts`） | `round-2-daily-entries.test.ts` | P5 路径 | `market-entities-final.png` |
| MOCK-004 | 场景设计档案聚合已有对象 | addendum v0.2 §2.4 | `/knowledge-archives` | 已验证 | `getScenarioArchiveView()` 纯聚合 | `rules-knowledge-split.test.ts`、`round-4-data-rules-knowledge.test.ts` | P8 路径 | `knowledge-archives-final.png` |
| MOCK-005 | 不增加重复业务实体（无 Warning/Task/HighRiskEntity/SceneArchive 类型） | addendum v0.2 §3 | 全局 | 已验证 | `src/domains/types.ts` 未新增上述类型；fixture 未新增第二套对象 | `round-1-clue-views.test.ts`、`rules-knowledge-split.test.ts`、`round-4-data-rules-knowledge.test.ts` | — | — |
| MOCK-006 | 结算数据不存在，标记为数据能力缺口 | addendum v0.2 §4 | `/monitoring-data` | 不纳入本次范围 | 未创建结算数据类型/字段/fixture；未使用成交数据伪装 | `round-4-data-rules-knowledge.test.ts`（结算缺口断言） | `monitoring-data-final.png` 展示缺口说明 | `monitoring-data-final.png` |

> **MOCK-006 结算数据最终结论：不纳入本次已实现范围。** 当前原型未接入真实结算数据，未使用成交数据替代；监测数据页以明确的能力缺口说明表达（"当前原型尚未接入结算数据，本页暂不提供结算数据查询"）。不标记为"已完成"。

## 14. 最终收口验收（FINAL-）

| 编号 | 验收项 | 验收内容 | 页面/路由 | 状态 | 代码/脚本证据 | 测试证据 | 浏览器证据 | 截图证据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FINAL-001 | 开发环境验收 | `pnpm dev` 正常启动并逐页核验 16 个页面 | 16 个页面 | 已验证 | `pnpm dev -p 3010` 启动正常 | 354 测试（13 文件） | `scripts/verify-round-final-browser.cjs` 开发模式 16/16 PASS，0 控制台错误、0 Hydration、0 横向溢出 | 16 张 `*-final.png` |
| FINAL-002 | 生产环境验收 | `pnpm build && pnpm start` 正常启动并逐页核验 16 个页面 | 16 个页面 | 已验证 | `pnpm build` 14 静态 + 4 动态路由；`pnpm start -p 3123` 正常 | typecheck 0 错误；lint 0 错误 | `verify-round-final-browser.cjs` 生产模式 16/16 PASS，0 控制台错误、0 Hydration、0 横向溢出 | 16 张 `*-final.png` |
| FINAL-003 | 15 个主要页面 + 1 个兼容页面 | 11 个二级入口 + 4 个核心详情页 + `/rules-knowledge` 兼容页逐页验收 | 16 个页面 | 已验证 | 16 个路由均 200 | 路由文件存在（`round-1-routes.test.ts`） | 开发/生产双环境 16/16 PASS | 16 张 `*-final.png` |
| FINAL-004 | 9 条业务路径 | 监测发现/场景运行/线索办理/预警处置/主体追溯/数据追溯/规则追溯/场景档案/试算链路 | 全局 | 已验证 | `scripts/verify-round-final-paths.cjs`（61 步骤） | 9 条路径对应的自动测试（`round-3-detail-pages.test.ts` 路径测试等） | 61/61 步骤 PASS，0 死链 | `path-verification.txt` + 相关截图 |
| FINAL-005 | 最终视觉验收 | 16 个页面在 1440×900 与 1920×1080 双视口逐页核验 | 16 个页面 | 已验证 | `verify-round-final-browser.cjs` 横向溢出检查 | — | 双视口 0 横向溢出；标题/首屏/状态/主操作逐页核验 | 16 张 `*-final.png`（1440×900）+ 1920×1080 溢出复检 |
| FINAL-006 | 兼容路由 `/rules-knowledge` | 旧深链不失效，六页签保留，两新入口链接 | `/rules-knowledge` | 已验证 | 过渡页 `rules-knowledge/page.tsx` | `navigation.test.ts` | 开发/生产双环境 200 | `rules-knowledge-compatibility-final.png` |

## 15. 未实现与不纳入范围事项

| 编号 | 事项 | 说明 | 状态 |
| --- | --- | --- | --- |
| OUT-001 | 真实结算数据接入 | 当前原型未接入真实结算数据，未使用成交数据替代 | 不纳入本次范围 |
| OUT-002 | 独立场景档案详情路由（A08） | 场景设计档案完整详情未新增独立路由，继续使用现有场景详情页聚合 | 存在限制 |
| OUT-003 | 生产规则配置与审批 | 原型不建设生产规则配置、审批和发布能力 | 不纳入本次范围 |
| OUT-004 | 生产数据修复 | 原型不承担生产数据修复，数据运行监测仅演示影响与恢复流程 | 不纳入本次范围 |
| OUT-005 | 后端/数据库/登录/权限 | 原型为本地 Mock 驱动的低保真交互原型 | 不纳入本次范围 |

## 16. 收口说明

- 本矩阵为业务导向原型重构最终收口版，第一至第四轮条目与最终验收条目均已回填证据。
- 结算数据（P08-REQ-004 / MOCK-006）状态为「不纳入本次已实现范围」，不标记为"已完成"。
- 自动测试总数：354（13 个测试文件）；typecheck 0 错误；lint 0 错误（2 条历史未使用变量警告）；`pnpm build` 通过；开发与生产环境 16 页面逐页验收通过；9 条业务路径 61 步骤通过。
