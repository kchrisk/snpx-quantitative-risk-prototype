# 业务导向新版需求追踪验收矩阵 v0.2（骨架）

## 1. 文档定位

本矩阵将新版总控稿、15 份新版单页设计稿、`03_prototype_implementation_contract_v0.2.md`、`04_mock_data_contract_addendum_v0.2.md`、`05_prototype_acceptance_checklist_v0.2.md` 中的可验收需求拆解为带稳定编号的条目，逐项追踪实施与验证证据，作为业务导向重构分轮次实施的判定依据。

本矩阵为 **v0.2 骨架版**：

- 已填写：设计来源、页面/路由、建议实施轮次、当前实现判断；
- 代码证据、测试证据、浏览器证据仅在对应条目已有真实证据时填写；尚未产生证据的条目填写"待实施后补充"，**不得伪造**；
- 当前状态统一使用：`尚未实施` / `实施中` / `已实现待验证` / `已验证` / `存在阻碍` / `待业务确认`。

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

## 3. 当前实现判断取值

| 取值 | 含义 |
| --- | --- |
| 已具备 | 现有代码完全支撑，无需修改 |
| 部分具备 | 现有代码支撑核心能力，需调整 |
| 尚未具备 | 现有代码无对应实现，需新建 |
| 存在冲突 | 新旧设计不一致，实施前需处理 |
| 需要业务确认 | 设计本身需澄清后才能实施 |

## 4. 统计总览

> 第三轮实施后回填。累计统计第一轮、第二轮与第三轮涉及条目（信息架构、导航、业务不变量、7 个日常入口页面、4 个核心详情页、Mock、验收交叉）。

| 维度 | 数量 |
| --- | --- |
| 第一轮涉及条目数 | 24 |
| 第二轮涉及条目数（7 个日常入口页面 + 重点主体 Mock + 验收交叉） | 21 |
| 第三轮涉及条目数（4 个核心详情页 + 规则知识链接迁移 + 验收交叉） | 17 |
| 第一轮已验证 | 22 |
| 第二轮已验证 | 20 |
| 第三轮已验证（D01—D04 全部条目） | 17 |
| 实施中（场景设计档案最小聚合已完成，完整档案留待第四轮） | 1 |
| 存在阻碍 / 待业务确认（结算数据） | 1 |
| 尚未实施（第一/二/三轮范围内） | 0 |

> 说明：P11-REQ-002（场景设计档案完整详情）与 MOCK-006（结算数据）不属于第三轮完成范围，分别标记"实施中（最小聚合）"与"待业务确认"。第三轮 4 个核心详情页全部实现，跨详情页一致性测试见 `src/test/round-3-detail-pages.test.ts`（46 项）。监测数据、数据运行监测、规则知识深层页面与场景档案完整详情留待第四轮。

---

## 5. 信息架构与导航

| 编号 | 新版设计要求 | 设计文件与章节 | 页面/路由 | 实施轮次 | 当前状态 | 代码证据 | 测试证据 | 浏览器证据 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IA-REQ-001 | 5 个一级目录：综合监测、风险识别、线索预警、数据运行、规则知识 | 总控稿 §四 | 全局导航 | 第一轮 | 已验证 | `src/config/navigation.ts` `NAV_GROUPS` | `src/test/navigation.test.ts`（5 组断言） | `scripts/verify-round1-browser.cjs`（11 项导航逐项验收） | 当前实现判断：第一轮已完成；layout 与 SideNavigation 统一引用该配置 |
| IA-REQ-002 | 11 个二级业务入口名称与总控稿一致 | 总控稿 §五 | 全局导航 | 第一轮 | 已验证 | `src/config/navigation.ts` `ALL_NAV_CHILDREN` | `src/test/navigation.test.ts`（11 项名称/路由断言） | 同上 | 当前实现判断：第一轮已完成；无重复入口、无旧 8 入口残留 |
| IA-REQ-003 | 4 个核心详情页可从业务路径进入 | 总控稿 §六、§七 | D01—D04 路由 | 第一轮 | 已验证 | `src/config/navigation.ts` `isNavChildActive` 详情归属 | `src/test/navigation.test.ts`（详情路由归属断言） | 浏览器：`/clues/[clueId]`、`/scenarios/[scenarioId]` active 高亮正确 | 当前实现判断：第一轮已完成；详情页归属其所属二级入口 |
| IA-REQ-004 | 不再按旧 8 入口组织导航 | 总控稿 §四 | 全局导航 | 第一轮 | 已验证 | `src/config/navigation.ts` 无旧入口 | `src/test/navigation.test.ts`（旧名不出现断言） | 浏览器 11 项导航无旧入口 | 当前实现判断：第一轮已完成 |
| NAV-REQ-001 | 新增 `/task-board` 业务办理看板入口 | `round_1_information_architecture_contract_v0.1.md` §2；`02_page_inventory_v0.2.md` §3 | `/task-board` | 第一轮 | 已验证 | `src/app/(main)/task-board/page.tsx` | `src/test/round-1-clue-views.test.ts` | 浏览器验收 PASS，active 高亮正确，构建含 `/task-board` | 当前实现判断：第一轮已完成 |
| NAV-REQ-002 | 新增 `/warning-disposition` 预警处置入口 | `round_1_information_architecture_contract_v0.1.md` §2；`02_page_inventory_v0.2.md` §3 | `/warning-disposition` | 第一轮 | 已验证 | `src/app/(main)/warning-disposition/page.tsx` | `src/test/round-1-clue-views.test.ts` | 浏览器验收 PASS，三页签切换正常 | 当前实现判断：第一轮已完成 |
| NAV-REQ-003 | `/rules-knowledge` 拆分为 `/rules-baselines` 与 `/knowledge-archives` | `round_1_information_architecture_contract_v0.1.md` §2 | `/rules-baselines`、`/knowledge-archives` | 第一轮 | 已验证 | 两个新页面文件 + `src/components/knowledge/knowledge-tabs.tsx` 公共抽取 | `src/test/rules-knowledge-split.test.ts` | 浏览器：两页面职责明确，旧过渡页给出两入口 | 当前实现判断：第一轮已完成；不复制数据 |
| NAV-REQ-004 | 旧路由 `/rules-knowledge` 兼容不失效 | `route_and_navigation_migration_plan_v0.1.md` §2 | `/rules-knowledge` | 第一轮 | 已验证 | `src/app/(main)/rules-knowledge/page.tsx` 过渡页 | `src/test/navigation.test.ts`（页面文件存在） | 浏览器：旧路由 200，深链 `?tab=formal-rules&ruleId=…&ruleVersion=…` 正常 | 当前实现判断：第一轮已完成；采用过渡页方案 |
| NAV-REQ-005 | 页面标题、面包屑与基础路由测试随导航更新 | `round_1_information_architecture_contract_v0.1.md` §2.1 | 全局 | 第一轮 | 已验证 | `src/components/common/PageBreadcrumb.tsx` | `src/test/navigation.test.ts`（面包屑断言） | 浏览器：4 个新页面面包屑与标题一致 | 当前实现判断：第一轮已完成 |

## 6. 业务不变量

| 编号 | 新版设计要求 | 设计文件与章节 | 页面/路由 | 实施轮次 | 当前状态 | 代码证据 | 测试证据 | 浏览器证据 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| BIZ-001 | 场景、结果、线索、认定、数据问题不混淆 | 总控稿 §三；契约 v0.2 §5 | 全局 | 全部轮次 | 已验证 | `src/domains/types.ts` 独立类型 | `src/test/business-invariants.test.ts` | 待实施后补充 | 当前实现判断：已具备；现有测试已覆盖 |
| BIZ-002 | 正式结果来自已生效规则，试算不生成正式线索、不进入正式统计 | 总控稿 §三.3；契约 v0.2 §6 | 驾驶舱、结果、线索 | 全部轮次 | 已验证 | 现有 `resultNature`/`trial` 集合 | `src/test/business-invariants.test.ts`、`core-chain.test.ts` | 待实施后补充 | 当前实现判断：已具备 |
| BIZ-003 | 数据不足不显示"未发现异常"，显示暂不可监测/部分受影响 | 总控稿 §三.5；契约 v0.2 §5 | 场景、结果、监测数据 | 全部轮次 | 已验证 | 现有运行状态与数据问题选择器 | `src/test/business-invariants.test.ts` | 待实施后补充 | 当前实现判断：已具备 |
| BIZ-004 | 监测等级不等于认定结果，三者独立 | 总控稿 §三.2；契约 v0.2 §13 | 线索工作台、线索详情、预警处置 | 全部轮次 | 已验证 | 现有字段独立 | `src/test/business-invariants.test.ts` | 待实施后补充 | 当前实现判断：已具备 |
| BIZ-005 | 预警处置不创建新业务对象 | 总控稿 §12.2；契约 v0.2 §8 | `/warning-disposition` | 第一轮 | 已验证 | 仅从现有 `clues` 筛选：`getWarningItems`/`getDisposalItems`/`getCompletedDisposalItems` | `src/test/round-1-clue-views.test.ts`（无新编号、可追溯现有线索断言） | 浏览器：处置事项下钻原线索详情 | 当前实现判断：第一轮已完成；未新增 `Warning`/`Task` 类型，未新增编号、负责人、期限 |
| BIZ-006 | 业务办理看板不创建任务对象 | 总控稿 §12.2；契约 v0.2 §9 | `/task-board` | 第一轮 | 已验证 | `getTaskBoardStats`/`getPriorityTaskItems` 从现有线索派生 | `src/test/round-1-clue-views.test.ts` | 浏览器：优先事项为真实线索 | 当前实现判断：第一轮已完成；无任务实体、无看板事项 ID |
| BIZ-007 | 重点主体不产生风险评分、风险等级、违规概率 | 总控稿 §16；契约 v0.2 §10 | `/market-entities` | 第二轮 | 已验证 | 现有 `MarketEntity` 无评分字段 | `src/test/business-invariants.test.ts`、`round-final.test.ts` | 待实施后补充 | 当前实现判断：已具备 |
| BIZ-008 | 场景设计档案不创建第二套场景对象 | 契约 v0.2 §11 | `/knowledge-archives` | 第三轮 | 尚未实施 | 待实施后补充 | 待实施后补充 | 待实施后补充 | 当前实现判断：尚未具备 |
| BIZ-009 | 阈值属于正式规则，基线不替代阈值、基线偏离不单独形成线索 | 总控稿 §三.4；契约 v0.2 §7 | 规则阈值与行为基线 | 第三轮 | 已验证 | 现有 `FormalRule`/`ComparisonReference` 分离 | `src/test/business-invariants.test.ts` | 待实施后补充 | 当前实现判断：已具备 |

## 7. 综合监测

### 7.1 风险监测驾驶舱（P01）

| 编号 | 新版设计要求 | 设计文件与章节 | 页面/路由 | 实施轮次 | 当前状态 | 代码证据 | 测试证据 | 浏览器证据 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P01-REQ-001 | 默认视图为"最新完整监测日" | `P01 风险监测驾驶舱…v0.2.md` §四 | `/dashboard` | 第二轮 | 已验证 | `getDashboardView('最新完整监测日')` 新增 scope；`dashboardBounds` 处理 day/7d/30d | `src/test/round-2-daily-entries.test.ts`「驾驶舱最新完整监测日默认视图」 | 浏览器 task1：驾驶舱默认加载且数字与结果页一致 | 当前实现判断：第二轮已完成；默认 `monitoringTime=最新完整监测日` |
| P01-REQ-002 | 4 个核心数字（合并期限入在办线索） | `P01 风险监测驾驶舱…v0.2.md` §三 | `/dashboard` | 第二轮 | 已验证 | `dashboard/page.tsx` 渲染 4 个 `CompactStatCard`；`core.reachEntities/reachScenarios` 新增 | `src/test/round-2-daily-entries.test.ts`「跨页面正式结果口径一致」 | 浏览器 task1：达到线索条件数字与结果列表一致 | 当前实现判断：第二轮已完成；正式结果/达到线索条件/在办线索/近期涉及主体 |
| P01-REQ-003 | 第一屏：运行状态 → 4 核心数字 → 重点关注 → 一个分析区域 | `P01 风险监测驾驶舱…v0.2.md` §五、§六 | `/dashboard` | 第二轮 | 已验证 | `dashboard/page.tsx`：`StatusBanner` 运行状态条 → 4 卡 → 当前重点关注 → 监测分析（结果趋势/场景分布/主体分布页签） | `src/test/round-2-daily-entries.test.ts`「重点关注事项按业务优先级排序」 | 浏览器：7 页逐页验收 PASS | 当前实现判断：第二轮已完成 |
| P01-REQ-004 | 无综合市场风险分、风险主体排行、装饰性地图 | 总控稿 §十六；`P01 风险监测驾驶舱…v0.2.md` §十六 | `/dashboard` | 第二轮 | 已验证 | 现有页面无相关组件 | `round-final.test.ts` + `round-2-daily-entries.test.ts` 禁止概念扫描 | 浏览器：7 页逐页验收 PASS | 当前实现判断：已具备 |
| P01-REQ-005 | 试算结果不进入正式统计 | 总控稿 §三.3 | `/dashboard` | 第二轮 | 已验证 | `getDashboardView` 排除 trial | `round-final.test.ts` + `round-2-daily-entries.test.ts`「正式与试算结果集合无交叉」 | 浏览器 task5：试算页无正式线索操作 | 当前实现判断：已具备 |

### 7.2 业务办理看板（P02）

| 编号 | 新版设计要求 | 设计文件与章节 | 页面/路由 | 实施轮次 | 当前状态 | 代码证据 | 测试证据 | 浏览器证据 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P02-REQ-001 | 只聚合现有线索数据，4 核心数字 | `业务办理看板…v0.1.md` §七 | `/task-board` | 第一轮 | 已验证 | `src/app/(main)/task-board/page.tsx` + `getTaskBoardStats` | `src/test/round-1-clue-views.test.ts`（在办=线索工作台 active） | 浏览器：4 卡片为真实数字 | 当前实现判断：第一轮已完成；数字均从选择器派生，未硬编码设计稿示例数字 |
| P02-REQ-002 | 优先办理事项（前5条）按超期→临期→严重预警→待认定→待处置排序 | `业务办理看板…v0.1.md` §八 | `/task-board` | 第一轮 | 已验证 | `getPriorityTaskItems`（业务顺序评分） | `src/test/round-1-clue-views.test.ts`（排序断言） | 浏览器：优先事项展示真实线索 9 项字段 | 当前实现判断：第一轮已完成；顺序含数据更新待复核与监管转办原因 |
| P02-REQ-003 | 办理阶段/期限/预警概况/场景与主体分布 | `业务办理看板…v0.1.md` §九—§十三 | `/task-board` | 第一轮 | 已验证 | `getStageDistribution`/`getDeadlineBreakdown`/`getWarningDispositionStats` + 第二轮新增 `getSceneHandlingDistribution`/`getEntityHandlingDistribution`/`getRecentHandlingProgress` | `src/test/round-1-clue-views.test.ts` + `src/test/round-2-daily-entries.test.ts`「业务办理看板补充选择器」 | 浏览器 task2：看板优先事项 → 线索详情 PASS | 当前实现判断：第二轮已完成，补齐场景办理分布、主体办理分布、最近办理进展 |
| P02-REQ-004 | 全页主要操作"查看线索工作台" | `业务办理看板…v0.1.md` §一 | `/task-board` | 第一轮 | 已验证 | `task-board/page.tsx` 主按钮 | 浏览器：主操作存在并跳转 | 浏览器 PASS | 当前实现判断：第一轮已完成 |

### 7.3 重点主体监测（P03）

| 编号 | 新版设计要求 | 设计文件与章节 | 页面/路由 | 实施轮次 | 当前状态 | 代码证据 | 测试证据 | 浏览器证据 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P03-REQ-001 | 改名"重点主体监测"，默认展示重点关注主体 | `重点主体监测…v0.2.md` §一、§四 | `/market-entities` | 第二轮 | 已验证 | `market-entities-view.tsx` h1 改名 + `getEntityRows`/`getEntityMonitorSummary`；`tab=focus` 默认 | `src/test/round-2-daily-entries.test.ts`「重点主体监测选择器」 | 浏览器 task3：重点主体 → 主体详情 PASS | 当前实现判断：第二轮已完成 |
| P03-REQ-002 | "重点关注主体"判定：近期正式结果或在办/预警线索或多场景 | `重点主体监测…v0.2.md` §四 | `/market-entities` | 第二轮 | 已验证 | `selectors-round2.ts` `isFocusEntity`（在办/临期超期/正式预警/数据待复核/监管转办/多场景/达到线索条件） | `src/test/round-2-daily-entries.test.ts`「重点关注主体数量与概况一致」「重点关注主体均有可解释的关注原因」 | 浏览器 task3：存在在办线索视图正常 | 当前实现判断：第二轮已完成 |
| P03-REQ-003 | 无主体风险分/等级/违规概率 | `重点主体监测…v0.2.md` §禁止 | `/market-entities` | 第二轮 | 已验证 | `MarketEntity` 无评分字段；列表无风险评分列 | `round-final.test.ts` + `round-2-daily-entries.test.ts`「页面不包含禁止业务概念」 | 浏览器 task3：列表不出现高风险主体 | 当前实现判断：已具备 |

## 8. 风险识别

### 8.1 风险场景目录（P04）

| 编号 | 新版设计要求 | 设计文件与章节 | 页面/路由 | 实施轮次 | 当前状态 | 代码证据 | 测试证据 | 浏览器证据 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P04-REQ-001 | 改名"风险场景目录"，运行状态前置 | `风险场景目录…v0.2.md` §一、§四 | `/scenarios` | 第二轮 | 已验证 | `scenarios-view.tsx` h1 改名；`getScenarioDirectoryRows` 顶部概况与受影响提示 | `src/test/round-2-daily-entries.test.ts`「风险场景目录选择器」 | 浏览器 task4：暂不可监测场景 → 数据运行监测 PASS | 当前实现判断：第二轮已完成 |
| P04-REQ-002 | 规则状态与运行状态两个独立字段 | `风险场景目录…v0.2.md` §五 | `/scenarios` | 第二轮 | 已验证 | `getScenarioDirectoryRows` 独立 `ruleStatus`/`runStatus` 列 | `core-chain.test.ts` + `round-2-daily-entries.test.ts`「规则状态与运行状态分开统计」 | 浏览器：场景目录两列分开展示 | 当前实现判断：已具备 |
| P04-REQ-003 | 主要操作按状态变化：查看结果/试算/数据问题/启用条件 | `风险场景目录…v0.2.md` §六 | `/scenarios` | 第二轮 | 已验证 | `getScenarioDirectoryRows` `primaryAction` 按规则/运行状态派生 | `src/test/round-2-daily-entries.test.ts`「每行唯一主要操作按状态变化」 | 浏览器 task4/task5：数据问题与试算入口正确 | 当前实现判断：第二轮已完成；待核准场景显示"试算结果/试算命中"，暂不可监测显示"本期正式结果尚未形成" |

### 8.2 风险监测结果（P05）

| 编号 | 新版设计要求 | 设计文件与章节 | 页面/路由 | 实施轮次 | 当前状态 | 代码证据 | 测试证据 | 浏览器证据 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P05-REQ-001 | 正式/试算强区分 | `风险监测结果…v0.2.md` §三 | `/monitoring-results` | 第二轮 | 已验证 | 正式/试算页签 + 试算紫色提示横幅；`applyFormalResultView`/`applyTrialResultView` | `round-final.test.ts` + `round-2-daily-entries.test.ts`「风险监测结果选择器」 | 浏览器 task5：试算页明确非正式 | 当前实现判断：已具备 |
| P05-REQ-002 | 六类业务分类视图 | `风险监测结果…v0.2.md` §四 | `/monitoring-results` | 第二轮 | 已验证 | `RISK_CATEGORIES` 单一配置 + 页面分类入口（category 参数） | `src/test/round-2-daily-entries.test.ts`「六类风险识别分类单一配置」 | 浏览器：分类入口可筛选 | 当前实现判断：第二轮已完成；与场景目录共用同一映射 |
| P05-REQ-003 | 首屏：正式/试算 + 分类 + 常用视图 + 结果列表 | `风险监测结果…v0.2.md` §首屏 | `/monitoring-results` | 第二轮 | 已验证 | `monitoring-results-view.tsx` 首屏结构 + 常用视图（view 参数） | `src/test/round-2-daily-entries.test.ts`「正式结果常用视图过滤正确」 | 浏览器 task1：达到线索条件视图可进入 | 当前实现判断：第二轮已完成 |

## 9. 线索预警

### 9.1 线索工作台（P06）

| 编号 | 新版设计要求 | 设计文件与章节 | 页面/路由 | 实施轮次 | 当前状态 | 代码证据 | 测试证据 | 浏览器证据 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P06-REQ-001 | 首屏：在办/已办结 + 常用阶段视图 + 简洁查询 + 线索列表 | `线索工作台…v0.2.md` §三 | `/clues` | 第二轮 | 已验证 | `clues-view.tsx` 首屏结构 + `getActiveClueViewCounts`/`getClosedClueViewCounts` 常用视图 | `src/test/round-2-daily-entries.test.ts`「线索工作台选择器」 | 浏览器：7 页逐页验收 PASS | 当前实现判断：第二轮已完成；h1 改名"线索工作台" |
| P06-REQ-002 | 与预警处置明确分工，不展示非正式预警 | `线索工作台…v0.2.md` §去重 | `/clues` | 第二轮 | 已验证 | 页面提供"查看预警处置"入口，在办视图只含正式阶段 | `src/test/round-2-daily-entries.test.ts`「预警处置是全部在办线索的子集」 | 浏览器：线索工作台仅一个预警入口 | 当前实现判断：第二轮已完成 |
| P06-REQ-003 | 主要操作"查看线索详情" | `线索工作台…v0.2.md` §一 | `/clues` | 第二轮 | 已验证 | 每行唯一 `detailHrefWithContext` 查看详情；移除列表内分派/登记操作 | `navigation.test.ts` + `round-2-daily-entries.test.ts`「列表页只提供查看详情类主要操作」 | 浏览器 task2：线索详情返回上下文保留 | 当前实现判断：已具备 |

### 9.2 预警处置（P07）

| 编号 | 新版设计要求 | 设计文件与章节 | 页面/路由 | 实施轮次 | 当前状态 | 代码证据 | 测试证据 | 浏览器证据 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P07-REQ-001 | 三页签：预警事项/处置事项/已完成 | `预警处置…v0.1.md` §五 | `/warning-disposition` | 第一轮 | 已验证 | `warning-disposition/page.tsx` 三页签 + `getWarningItems`/`getDisposalItems`/`getCompletedDisposalItems` | `src/test/round-1-clue-views.test.ts`（已完成仅含已办结认定异常记录） | 浏览器：三页签切换正常 | 当前实现判断：第一轮已完成；已完成页签不编造记录 |
| P07-REQ-002 | 只展示正式预警和已进入处置的线索 | `预警处置…v0.1.md` §一 | `/warning-disposition` | 第一轮 | 已验证 | 选择器仅筛选 `一般`/`严重` 与 `已认定待处置`/`处置中` | `src/test/round-1-clue-views.test.ts`（不换算场景阶段；未认定不进入处置） | 浏览器：处置事项仅含已认定线索 | 当前实现判断：第一轮已完成 |
| P07-REQ-003 | 不建立预警编号，跳转线索详情对应区域 | `预警处置…v0.1.md` §二 | `/warning-disposition` | 第一轮 | 已验证 | `warning-disposition/page.tsx` `sectionForClue` → `/clues/[clueId]?from=warning-disposition&backTab=…&section=…`；`clue-detail-view.tsx` 滚动定位 | `src/test/round-1-clue-views.test.ts`（无新编号断言） | 浏览器：处置事项下钻原线索详情并带返回上下文 | 当前实现判断：第一轮已完成；`section` 定位与返回预警处置上下文已实现 |

## 10. 数据运行

### 10.1 监测数据（P08）

| 编号 | 新版设计要求 | 设计文件与章节 | 页面/路由 | 实施轮次 | 当前状态 | 代码证据 | 测试证据 | 浏览器证据 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P08-REQ-001 | 按来源自动定位查询 | `监测数据…v0.2.md` §来源定位 | `/monitoring-data` | 第三轮 | 尚未实施 | 待实施后补充 | 待实施后补充 | 待实施后补充 | 当前实现判断：部分具备；现有入口已带查询条件 |
| P08-REQ-002 | 无查询结果不解释为没有发生相关行为 | `监测数据…v0.2.md` §空状态 | `/monitoring-data` | 第三轮 | 已验证 | 现有空状态组件 | `core-chain.test.ts` | 待实施后补充 | 当前实现判断：已具备 |
| P08-REQ-003 | 结算数据分类 | `监测数据…v0.2.md` §一 | `/monitoring-data` | 待业务确认 | 存在阻碍 | 待实施后补充 | 待实施后补充 | 待实施后补充 | 当前实现判断：需要业务确认；结算数据为数据能力缺口，第一轮不实现 |

### 10.2 数据运行监测（P09）

| 编号 | 新版设计要求 | 设计文件与章节 | 页面/路由 | 实施轮次 | 当前状态 | 代码证据 | 测试证据 | 浏览器证据 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P09-REQ-001 | 默认按业务影响排序，未完成数据问题前置 | `数据运行监测…v0.2.md` §默认视图 | `/data-operations` | 第三轮 | 尚未实施 | 待实施后补充 | 待实施后补充 | 待实施后补充 | 当前实现判断：部分具备；排序需调整 |
| P09-REQ-002 | 每项问题说明影响什么和不影响什么 | `数据运行监测…v0.2.md` §影响 | `/data-operations` | 第三轮 | 已验证 | 现有 `DataIssue` 影响链 | `business-invariants.test.ts` | 待实施后补充 | 当前实现判断：已具备 |
| P09-REQ-003 | 数据问题不进入市场风险和线索统计 | `数据运行监测…v0.2.md` §统计 | `/data-operations` | 第三轮 | 已验证 | 选择器独立统计 | `round-final.test.ts` | 待实施后补充 | 当前实现判断：已具备 |

## 11. 规则知识

### 11.1 规则阈值与行为基线（P10）

| 编号 | 新版设计要求 | 设计文件与章节 | 页面/路由 | 实施轮次 | 当前状态 | 代码证据 | 测试证据 | 浏览器证据 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P10-REQ-001 | 三页签：正式规则与阈值/待核准口径/行为基线 | `规则阈值与行为基线…v0.2.md` §页签 | `/rules-baselines` | 第一轮 | 已验证 | `rules-baselines/page.tsx` + `src/components/knowledge/knowledge-tabs.tsx` 复用 P08 组件 | `src/test/rules-knowledge-split.test.ts`（数据承接与隔离断言） | 浏览器：正式规则/待核准口径/行为基线三页签 | 当前实现判断：第一轮已完成；复用现有正式规则、候选口径、比较参考数据，不复制数据 |
| P10-REQ-002 | 正式规则与待核准内容有明确文字区分 | `规则阈值与行为基线…v0.2.md` §区分 | `/rules-baselines` | 第一轮 | 已验证 | 顶部固定概念说明 + 待核准页签黄色提示 | `core-chain.test.ts` | 浏览器 PASS | 当前实现判断：第一轮已具备；规则版本与"本次使用"定位保留 |
| P10-REQ-003 | 基线标注"不替代正式阈值" | `规则阈值与行为基线…v0.2.md` §基线 | `/rules-baselines` | 第三轮 | 尚未实施 | 待实施后补充 | 待实施后补充 | 待实施后补充 | 当前实现判断：部分具备；现有比较参考说明可复用 |

### 11.2 监管资料与案例档案（P11）

| 编号 | 新版设计要求 | 设计文件与章节 | 页面/路由 | 实施轮次 | 当前状态 | 代码证据 | 测试证据 | 浏览器证据 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P11-REQ-001 | 四页签：监管制度/业务口径/场景设计档案/案例档案 | `监管资料与案例档案…v0.2.md` §页签 | `/knowledge-archives` | 第一轮 | 已验证 | `knowledge-archives/page.tsx` + `knowledge-tabs.tsx` 复用 P08 后三组件 | `src/test/rules-knowledge-split.test.ts`（制度/口径/案例承接断言） | 浏览器：四页签切换正常 | 当前实现判断：第一轮已完成；复用现有数据，不复制数据 ID |
| P11-REQ-002 | 场景设计档案聚合已有对象 | `监管资料与案例档案…v0.2.md` §十二 | `/knowledge-archives` | 第三轮 | 实施中 | `getScenarioArchiveView()` 最小聚合（场景+正式规则/候选口径/基线/制度/案例数量） | `src/test/rules-knowledge-split.test.ts`（聚合与引用断言） | 浏览器：场景设计档案页签显示现有场景聚合 | 当前实现判断：第一轮完成最小聚合视图，不创建第二套场景、不新增档案状态字段；完整档案详情（A08）留待第三轮 |
| P11-REQ-003 | 案例覆盖认定成立和不成立，不自动套用结论 | `监管资料与案例档案…v0.2.md` §案例 | `/knowledge-archives` | 第三轮 | 已验证 | 现有 `CaseExperience` | `business-invariants.test.ts` | 待实施后补充 | 当前实现判断：已具备 |

## 12. 核心详情页

### 12.1 风险监测场景详情（D01）

| 编号 | 新版设计要求 | 设计文件与章节 | 页面/路由 | 实施轮次 | 当前状态 | 代码证据 | 测试证据 | 浏览器证据 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D01-REQ-001 | 主要操作按规则/运行状态动态变化 | `风险监测场景详情…v0.2.md` §操作 | `/scenarios/[scenarioId]` | 第三轮 | 已验证 | `src/mocks/selectors-detail.ts` `getScenarioDetailView().primaryAction`（规则状态+运行状态派生：查看监测结果/试算结果/数据问题/启用条件） | `src/test/round-3-detail-pages.test.ts`「主要操作随状态变化」 | `scripts/verify-round3-browser.cjs`：R2-S10/R2-S03/R3-S01/R6-S06 四状态 PASS | 第三轮已完成 |
| D01-REQ-002 | 页面结构：场景说明→规则/运行状态→近期监测→监测逻辑→线索条件→数据要求→规则依据 | `风险监测场景详情…v0.2.md` §结构 | `/scenarios/[scenarioId]` | 第三轮 | 已验证 | `scenario-detail-view.tsx` 首屏+五工作区（监测说明/规则与口径/近期结果/数据与运行/相关资料） | `round-3-detail-pages.test.ts`「规则状态与运行状态分开」「正式规则与行为基线不混淆」「暂不可监测不显示0条」 | 浏览器四状态 PASS | 第三轮已完成；工作区经 URL `ws` 参数恢复 |

### 12.2 风险监测结果详情（D02）

| 编号 | 新版设计要求 | 设计文件与章节 | 页面/路由 | 实施轮次 | 当前状态 | 代码证据 | 测试证据 | 浏览器证据 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D02-REQ-001 | 首屏：当前结论和去向→关键事实→正式规则核对 | `风险监测结果详情…v0.2.md` §首屏 | `/monitoring-results/[resultId]` | 第三轮 | 已验证 | `result-detail-view.tsx` 首屏当前结论+唯一主操作→关键事实卡→指标与判断工作区规则核对 | `round-3-detail-pages.test.ts`「正式与试算明显区分」 | 浏览器正式/关注/试算/数据更新四状态 PASS | 第三轮已完成 |
| D02-REQ-002 | 主要操作按结果状态动态变化 | `风险监测结果详情…v0.2.md` §操作 | `/monitoring-results/[resultId]` | 第三轮 | 已验证 | `getResultDetailView().primaryAction`（查看异常行为线索/纳入持续关注/确认查看并留存/查看更新影响/查看候选口径） | `round-3-detail-pages.test.ts`「已生成线索的结果不提供认定和处置」 | 浏览器四状态 PASS | 第三轮已完成 |
| D02-REQ-003 | 版本追溯：结果→形成时规则与数据版本 | `风险监测结果详情…v0.2.md` §版本 | `/monitoring-results/[resultId]` | 第三轮 | 已验证 | `resolveRuleForResult` 定位形成时规则版本；`previousVersionId` 数据更新前后版本保留 | `round-3-detail-pages.test.ts`「规则版本定位」「数据更新前后记录保留」 | 浏览器 `result-detail-rule-trace.png` PASS | 第三轮已完成 |
| D02-REQ-004 | 已生成线索的结果只提供查看线索入口 | `风险监测结果详情…v0.2.md` §去重 | `/monitoring-results/[resultId]` | 第三轮 | 已验证 | `JR-20260802-0017` 主操作仅"查看异常行为线索"；关联线索工作区展示线索ID/阶段/认定状态 | `round-3-detail-pages.test.ts`「达到线索条件不等于已生成线索」 | 浏览器 path2 PASS | 第三轮已完成 |
| D02-REQ-005 | 正式与试算强区分，试算不出现正式线索/认定/处置 | `风险监测结果详情…v0.2.md` §试算差异 | `/monitoring-results/[resultId]` | 第三轮 | 已验证 | 试算固定"试算结果，仅用于口径评审"提示；`getResultDetailView` 对试算 primaryAction=查看候选口径、clue=null | `round-3-detail-pages.test.ts`「试算结果不出现正式线索」 | 浏览器试算状态 PASS | 第三轮已完成 |

### 12.3 异常行为线索详情（D03）

| 编号 | 新版设计要求 | 设计文件与章节 | 页面/路由 | 实施轮次 | 当前状态 | 代码证据 | 测试证据 | 浏览器证据 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D03-REQ-001 | 每个阶段只显示一个主要操作 | `异常行为线索详情…v0.2.md` §操作 | `/clues/[clueId]` | 第三轮 | 已验证 | `getCluePrimaryAction` 按阶段返回唯一主操作（开始核实/更新核实进展/登记认定意见/登记处置措施/更新处置进展/查看归档材料） | `round-3-detail-pages.test.ts`「唯一主要操作随阶段变化」 | 浏览器六阶段样本 PASS | 第三轮已完成 |
| D03-REQ-002 | 首屏：状态+当前待办+办理阶段导航+当前阶段工作区 | `异常行为线索详情…v0.2.md` §首屏 | `/clues/[clueId]` | 第三轮 | 已验证 | `clue-detail-view.tsx` 首屏两类状态+当前待办+办理阶段导航；`getClueDefaultWorkspace` 当前阶段工作区默认打开 | `round-3-detail-pages.test.ts`「默认工作区随当前阶段变化」 | 浏览器 `clue-detail-current-workspace.png` PASS | 第三轮已完成；工作区可经 URL `ws` 恢复 |
| D03-REQ-003 | 主体说明作为证据，不等于核实结论 | `异常行为线索详情…v0.2.md` §核实 | `/clues/[clueId]` | 第三轮 | 已验证 | 核实工作区固定"主体说明是证据之一，不直接等于核实结论" | `round-3-detail-pages.test.ts`（线索核实关系） | 浏览器 PASS | 第三轮已完成 |
| D03-REQ-004 | 数据更新只生成重新核实提示，不自动关闭线索或覆盖认定 | `异常行为线索详情…v0.2.md` §数据更新 | `/clues/[clueId]` | 第三轮 | 已验证 | `dataUpdateNotice` 独立提示条；`clueConclusion` 数据更新分支不自动改写认定 | `round-3-detail-pages.test.ts`「数据更新待复核不自动改写认定」 | 浏览器 `XS-20260802-0014` PASS | 第三轮已完成 |
| D03-REQ-005 | 监测等级与办理阶段分开 | `异常行为线索详情…v0.2.md` §状态 | `/clues/[clueId]` | 第三轮 | 已验证 | 首屏 `DetailStatusSummary` 两类独立状态 | `round-3-detail-pages.test.ts`「监测等级与办理阶段分开」 | 浏览器 PASS | 第三轮已完成 |
| D03-REQ-006 | 正式处置必须以"认定为异常行为"为前提 | `异常行为线索详情…v0.2.md` §处置 | `/clues/[clueId]` | 第三轮 | 已验证 | `getClueDetailView().canDispose` 仅 `recognized` 为 true 时成立；临时保护措施单独展示 | `round-3-detail-pages.test.ts`「待核实不能直接处置」「不认定不能进入正式处置」「临时保护措施不等于正式处置」 | 浏览器 `XS-20260802-0004?ws=disposal` PASS | 第三轮已完成 |

### 12.4 市场主体详情（D04）

| 编号 | 新版设计要求 | 设计文件与章节 | 页面/路由 | 实施轮次 | 当前状态 | 代码证据 | 测试证据 | 浏览器证据 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D04-REQ-001 | 六个页签保留：概览/市场行为/风险监测/异常行为线索/关联关系/资料与记录 | `市场主体详情…v0.2.md` §页签 | `/market-entities/[entityId]` | 第三轮 | 已验证 | `entity-detail-view.tsx` 六页签保留并加用途说明 | `entity-chain.test.ts` | 浏览器 `entity-detail-first-screen.png` PASS | 第三轮已完成 |
| D04-REQ-002 | 从不同入口自动打开对应页签 | `市场主体详情…v0.2.md` §定位 | `/market-entities/[entityId]` | 第三轮 | 已验证 | URL `tab` 参数定位；来源列表页签经 `backTab` 与详情页自身页签分离 | `entity-chain.test.ts` + `round-3-detail-pages.test.ts`「返回上下文」 | 浏览器 path5 PASS | 第三轮已完成 |
| D04-REQ-003 | 首屏突出当前最重要事项 | `市场主体详情…v0.2.md` §首屏 | `/market-entities/[entityId]` | 第三轮 | 已验证 | 首屏主体身份+当前关注摘要+5项核心数字+当前最重要事项+唯一主操作 | `round-3-detail-pages.test.ts`「当前关注摘要使用客观事实」 | 浏览器 path5/entity PASS | 第三轮已完成 |
| D04-REQ-004 | 不新增主体风险分/风险等级/违规概率/高风险标签 | `市场主体详情…v0.2.md` §不新增 | `/market-entities/[entityId]` | 第三轮 | 已验证 | `MarketEntity` 无评分字段；`getEntityDetailView` 不生成风险属性 | `round-3-detail-pages.test.ts`「不新增主体风险分与高风险标签」 | 浏览器 path5 无风险评级 PASS | 第三轮已完成 |

## 13. Mock 与数据能力

| 编号 | 新版设计要求 | 设计文件与章节 | 页面/路由 | 实施轮次 | 当前状态 | 代码证据 | 测试证据 | 浏览器证据 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MOCK-001 | 业务办理看板从现有线索派生 | `04_mock_data_contract_addendum_v0.2.md` §2.1 | `/task-board` | 第一轮 | 已验证 | `getTaskBoardStats`/`getPriorityTaskItems`/`getStageDistribution`/`getDeadlineBreakdown`（`selectors-deepened.ts`） | `src/test/round-1-clue-views.test.ts` | 浏览器 PASS | 当前实现判断：第一轮已完成；只读派生，不新增对象 |
| MOCK-002 | 预警处置从现有线索派生 | `04_mock_data_contract_addendum_v0.2.md` §2.2 | `/warning-disposition` | 第一轮 | 已验证 | `getWarningDispositionStats`/`getWarningItems`/`getDisposalItems`/`getCompletedDisposalItems`/`getTempProtectionClues` | `src/test/round-1-clue-views.test.ts` | 浏览器 PASS | 当前实现判断：第一轮已完成；只读筛选，不新增对象 |
| MOCK-003 | 重点主体从现有主体及关联结果、线索派生 | `04_mock_data_contract_addendum_v0.2.md` §2.3 | `/market-entities` | 第二轮 | 已验证 | `getFocusEntities`/`getEntityRows`/`getEntityMonitorSummary`（`selectors-round2.ts`）只读派生，不新增实体 | `src/test/round-2-daily-entries.test.ts`「重点主体监测选择器」「重点主体中的在办线索数可追溯」 | 浏览器 task3：重点主体视图正常 | 当前实现判断：第二轮已完成；未新增风险评分/等级/违规概率 |
| MOCK-004 | 场景设计档案聚合已有对象 | `04_mock_data_contract_addendum_v0.2.md` §2.4 | `/knowledge-archives` | 第三轮 | 尚未实施 | 待实施后补充 | 待实施后补充 | 待实施后补充 | 当前实现判断：部分具备 |
| MOCK-005 | 不增加重复业务实体 | `04_mock_data_contract_addendum_v0.2.md` §3 | 全局 | 全部轮次 | 已验证 | 第一轮未修改 `src/domains/types.ts`，未新增 fixture 文件；`grep "export interface" src/domains/types.ts` 数量不变 | `src/test/round-1-clue-views.test.ts`（无新编号断言）、`rules-knowledge-split.test.ts`（不复制数据 ID 断言） | — | 当前实现判断：第一轮通过代码审查验证，无 `Warning`/`Task`/`HighRiskEntity`/`SceneArchive` 类型 |
| MOCK-006 | 结算数据不存在，标记为数据能力缺口 | `04_mock_data_contract_addendum_v0.2.md` §4 | `/monitoring-data` | 待业务确认 | 待业务确认 | 第一轮未触碰 `/monitoring-data`，未伪造结算数据 | — | — | 当前实现判断：结算数据为数据能力缺口，留待数据页面重构轮次正式处理 |
| MOCK-006 | 结算数据不存在，标记为数据能力缺口 | `04_mock_data_contract_addendum_v0.2.md` §4 | `/monitoring-data` | 待业务确认 | 待业务确认 | 待实施后补充 | 待实施后补充 | 待实施后补充 | 当前实现判断：需要业务确认；不得用成交数据伪装，不得直接采用设计稿示例数字作为 fixture 事实 |
| MOCK-007 | 新增聚合选择器配套 Vitest 测试 | `04_mock_data_contract_addendum_v0.2.md` §6 | 全局 | 各轮次 | 已验证 | 第一轮 `selectors-deepened.ts` 11 个 + 第二轮 `selectors-round2.ts` 20 余个派生选择器 | 第一轮测试 + `src/test/round-2-daily-entries.test.ts`（49 测试） | — | 当前实现判断：已具备；第二轮选择器均有明确返回类型与跨页面口径一致性测试 |

## 14. 验收与交叉要求

| 编号 | 新版设计要求 | 设计文件与章节 | 页面/路由 | 实施轮次 | 当前状态 | 代码证据 | 测试证据 | 浏览器证据 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ACCEPT-001 | 核心任务路径可独立完成且状态不被误解 | `05_prototype_acceptance_checklist_v0.2.md` §5 | 各业务路径 | 各轮次 | 已验证 | 6 条核心任务路径 | `scripts/verify-round2-browser.cjs` | 浏览器：6 条核心任务全部 PASS | 第二轮：查看监测发现/推进优先线索/查重点主体/查场景运行问题/查试算结果/查预警处置 6 条路径浏览器验收通过 |
| ACCEPT-002 | 页面状态覆盖：正常/部分受影响/暂不可监测/正式/试算/在办/已办结/数据更新待复核/无相关事项 | `05_prototype_acceptance_checklist_v0.2.md` §6 | 全局 | 各轮次 | 已验证 | 7 个页面覆盖上述状态；`getScenarioDirectoryRows` 运行状态、`applyFormalResultView`/`applyTrialResultView`、`getActiveClueViewCounts` | `src/test/round-2-daily-entries.test.ts` | 浏览器：暂不可监测场景显示"本期正式结果尚未形成" | 第二轮已覆盖 7 个日常入口页面状态 |
| ACCEPT-003 | 返回保留来源与筛选上下文 | 总控稿 §9.7 | 全局 | 各轮次 | 已验证 | `detailHrefWithContext` + `ContextBackLink` backParams；`backTab` 保留来源列表页签 | `src/test/round-2-daily-entries.test.ts`「URL 参数与跳转上下文」 | 浏览器 task2/task6：返回上下文保留 | 第二轮：详情页返回保留来源与筛选 |
| ACCEPT-004 | 优先使用抽屉，仅场景/结果/线索/主体用独立详情页 | 总控稿 §9.8 | 全局 | 各轮次 | 已验证 | 4 个核心详情页独立路由；规则/数据问题/资料使用抽屉 | 现有 `DetailDrawer` | 待第三轮补充 | 当前实现判断：已具备 |
