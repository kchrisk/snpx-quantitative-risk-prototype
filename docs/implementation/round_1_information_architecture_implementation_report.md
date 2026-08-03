# 第一轮实施报告：信息架构与入口重构 v1.0

## 1. 实施基线

| 项 | 值 |
| --- | --- |
| 起始分支 | `feat/business-oriented-redesign` |
| 起始 HEAD | `3b0d0fda4d4d278817ad3ee47f584e86e96e1863` |
| 起始工作区 | 干净 |
| 起始检查 | `python scripts/check_package.py` 通过；`pnpm typecheck` 0 错误；`pnpm lint` 0 警告；`pnpm test` 159 通过；`pnpm build` 通过 |

设计读取：已完整读取总控稿、15 份新版单页设计稿（含本轮直接相关的业务办理看板、预警处置、规则阈值与行为基线、监管资料与案例档案 4 份）、`02_page_inventory_v0.2.md`、`03_prototype_implementation_contract_v0.2.md`、`04_mock_data_contract.md`、`04_mock_data_contract_addendum_v0.2.md`、`05_prototype_acceptance_checklist_v0.2.md`、`design_package_manifest_v0.2.json`、影响分析、设计到代码映射、路由导航迁移方案、第一轮实施契约与追踪矩阵。

## 2. 实际修改范围

### 新增文件

| 文件 | 说明 |
| --- | --- |
| `src/app/(main)/task-board/page.tsx` | 业务办理看板（服务端组件，真实数据聚合） |
| `src/app/(main)/warning-disposition/page.tsx` | 预警处置（三页签 + 临时保护措施分开展示） |
| `src/app/(main)/rules-baselines/page.tsx` | 规则阈值与行为基线（三页签） |
| `src/app/(main)/knowledge-archives/page.tsx` | 监管资料与案例档案（四页签含场景设计档案） |
| `src/components/knowledge/knowledge-tabs.tsx` | P08 公共页签组件最小抽取（列表、详情抽屉、共享常量） |
| `src/components/common/PageBreadcrumb.tsx` | 统一面包屑（从统一导航配置推导） |
| `src/test/navigation.test.ts` | 重写：5 组 11 项导航、active、详情归属、路由文件存在 |
| `src/test/round-1-clue-views.test.ts` | 业务办理看板 + 预警处置 26 项测试 |
| `src/test/rules-knowledge-split.test.ts` | 规则知识拆分 14 项测试 |
| `scripts/verify-round1-browser.cjs` | 浏览器验收脚本（使用系统 Playwright，未新增项目依赖） |

### 修改文件

| 文件 | 修改类型 |
| --- | --- |
| `src/config/navigation.ts` | 重写为统一导航配置源（5 组 11 项 + active/面包屑辅助函数） |
| `src/app/(main)/layout.tsx` | 引用统一导航配置，删除内联 NAV_GROUPS |
| `src/components/navigation/SideNavigation.tsx` | 引用统一导航配置 |
| `src/app/(main)/rules-knowledge/page.tsx` | 改为过渡页：新增拆分提示与两个入口，保留原六页签；复用公共页签组件 |
| `src/app/(main)/clues/[clueId]/clue-detail-view.tsx` | 新增 `section` 滚动定位与 `from=warning-disposition/task-board` 返回上下文；修复预存 `p>div` 非法嵌套导致的 hydration 失败 |
| `src/lib/search-params/index.ts` | 新增 `section` 参数；`tab` 白名单新增 `warnings`/`disposals`/`completed`/`scenario-archives` |
| `src/mocks/selectors-deepened.ts` | 新增 11 个派生视图选择器 |
| `src/mocks/index.ts` | 导出新选择器 |

## 3. 新导航实现

- **统一配置源**：`src/config/navigation.ts` 定义 `NAV_GROUPS`（5 个一级目录）、`ALL_NAV_CHILDREN`（11 个二级入口），layout 与 SideNavigation 均只引用该配置，组件内不再维护菜单名称。
- **5 组 11 项**：综合监测（风险监测驾驶舱/业务办理看板/重点主体监测）、风险识别（风险场景目录/风险监测结果）、线索预警（线索工作台/预警处置）、数据运行（监测数据/数据运行监测）、规则知识（规则阈值与行为基线/监管资料与案例档案）。
- **active 与详情归属**：`isNavChildActive` 使用路由前缀匹配，动态详情页（如 `/clues/[clueId]`）自动高亮其所属二级入口（线索工作台）；不依赖页面中文标题反向推断。`/dashboard` 精确匹配。
- **面包屑**：`PageBreadcrumb` 从统一导航配置按当前路由推导「一级目录 / 二级入口」，4 个新页面与详情页均正确显示。
- **展开/折叠**：一级目录支持展开/折叠，默认全部展开。

## 4. 新增页面

### 4.1 业务办理看板 `/task-board`

- 数据来源：现有 `clues` 集合（不新增任务实体/编号/状态/负责人/期限）。
- 使用选择器：`getTaskBoardStats`、`getPriorityTaskItems`、`getStageDistribution`、`getDeadlineBreakdown`、`getReverifyClueCount`、`getCluePriorityReason`、`getWarningItems`。
- 主要内容：当前办理状态横幅；4 个核心数字（当前在办线索/事实核实/待认定/预警与处置）；优先办理事项（前 5 条，含线索编号、客观事实标题、主体、场景、办理阶段、优先原因、办理期限、最新进展、查看详情）；办理阶段分布、办理期限情况、预警与处置概况。
- 下钻路径：`/clues?tab=active`（主操作"查看线索工作台"）、`/clues/[clueId]?from=task-board`、`/warning-disposition`。
- 是否新增业务对象：否。

### 4.2 预警处置 `/warning-disposition`

- 数据来源：从现有 `clues` 筛选（不新增 `Warning`/`Alert` 领域类型、无新预警编号、无第二套负责人/期限/生命周期）。
- 使用选择器：`getWarningDispositionStats`、`getWarningItems`、`getDisposalItems`、`getCompletedDisposalItems`、`getTempProtectionClues`。
- 主要内容：状态横幅；4 个核心数字；三页签（预警事项/处置事项/已完成）；每项展示线索编号、事实标题、主体、场景、预警等级、办理阶段、认定结果、处置状态、期限、最新进展；临时系统保护措施单独成区并明确标注"临时系统保护措施"，不混入正式分类处置。
- 下钻路径：全部进入 `/clues/[clueId]?from=warning-disposition&backTab=…&section=…`，线索详情按 `section` 定位到认定/处置/归档区域并显示"返回预警处置"。
- 是否新增业务对象：否。

### 4.3 规则阈值与行为基线 `/rules-baselines`

- 数据来源：现有 `formalRules`/`candidateRules`/`comparisonRefs`（复用 `queryFormalRules`/`queryCandidateRules`/`queryComparisonRefs` 与 P08 详情组件，不复制数据）。
- 主要内容：顶部固定概念说明；三页签（正式规则与阈值/待核准口径/行为基线（比较参考））；保留规则版本与"本次使用"定位（`ruleId`/`ruleVersion` 参数）；跨页来源条款链接进入 `/knowledge-archives`。
- 下钻路径：规则详情 → 场景/正式结果；来源条款 → 监管资料与案例档案。
- 是否新增业务对象：否。

### 4.4 监管资料与案例档案 `/knowledge-archives`

- 数据来源：现有 `regulatoryDocuments`/`businessTerms`/`caseExperiences` + 场景设计档案最小聚合（`getScenarioArchiveView`，引用现有场景、正式规则、候选口径、比较参考、监管制度、案例）。
- 主要内容：顶部固定概念说明；四页签（监管制度/业务口径/场景设计档案/案例档案）；场景设计档案为现有对象聚合视图，不创建第二套场景、不新增"资料完整/待完善"等档案状态字段。
- 下钻路径：制度 → 条款 → 关联正式规则（`/rules-baselines`）；场景档案 → 风险监测场景详情。
- 是否新增业务对象：否。

## 5. P08 拆分与兼容

- **公共复用**：将 P08 的列表、详情抽屉、状态色、`StatBlock`/`EmptyRow`/`tabStatusOptions` 原样抽取到 `src/components/knowledge/knowledge-tabs.tsx`，三个页面（`/rules-baselines`、`/knowledge-archives`、`/rules-knowledge` 过渡页）复用同一组件；跨页面链接统一指向拆分后的新路由。
- **旧路由处理**：`/rules-knowledge` 保留为过渡页（第一轮方案，第二轮改为直接重定向）。页面顶部醒目提示"规则与知识页面已拆分为「规则阈值与行为基线」「监管资料与案例档案」"，提供两个入口链接，并保留原六页签内容以防旧书签和深链接断裂。
- **查询参数处理**：旧查询参数（`tab`/`scenarioId`/`ruleId`/`ruleVersion`/`documentId`/`clauseId` 等）在过渡页继续有效；`/rules-baselines` 与 `/knowledge-archives` 复用同一 `tab` slug 值体系（`formal-rules`/`candidate-rules`/`comparison-refs`/`regulations`/`business-terms`/`case-experiences`），`scenario-archives` 为新页签 slug。
- **数据复制**：无。两个新页面与过渡页引用同一 fixture 集合（`formalRules`/`candidateRules`/`comparisonRefs`/`regulatoryDocuments`/`businessTerms`/`caseExperiences`），未复制第二套数据。

## 6. 旧路由兼容

- `/rules-knowledge` 返回 200，不 404；带 `?tab=formal-rules&ruleId=RL-R2S10-001&ruleVersion=1.2.0` 等深链正常打开。
- 浏览器验收确认旧过渡页提供两个新入口，用户无需依赖旧 P08 查看内容。
- 内部链接（`scenario-detail-view`/`result-detail-view` 指向 `/rules-knowledge`）按迁移方案保留至第二轮替换；过渡页保证这些旧链接不失效。

## 7. 新增选择器

以下选择器新增于 `src/mocks/selectors-deepened.ts`，均为纯派生/筛选函数，不修改输入对象、不写回 Mock、对空集合返回稳定结果：

- 业务办理看板：`getTaskBoardStats`、`getPriorityTaskItems`、`getStageDistribution`、`getDeadlineBreakdown`、`getReverifyClueCount`、`getCluePriorityReason`
- 预警处置：`getWarningDispositionStats`、`getWarningItems`、`getDisposalItems`、`getCompletedDisposalItems`、`getTempProtectionClues`
- 监管资料与案例档案：`getScenarioArchiveView`

口径一致性：`getTaskBoardStats().inProgressCount` 与线索工作台 `getClues({ tab: 'active' })` 一致（同一 `stage !== '已办结'` 口径）；预警处置的正式等级集合与驾驶舱 `levelInfo` 的正式等级口径一致，均只统计 `一般`/`严重`，不换算场景阶段；同一线索不会因出现在看板和预警页面而重复计入。

## 8. 未修改的领域对象与 Mock

| 项 | 结论 |
| --- | --- |
| 领域类型 `src/domains/types.ts` | 未修改（`export interface` 数量不变） |
| Mock fixture 文件 | 未新增、未修改（`clues`/`results`/`scenarios`/`rules`/`knowledge`/`entities`/`data-records`/`data-issues` 等） |
| 核心选择器 `selectors.ts` / `selectors-deepened.ts` 既有逻辑 | 未改动既有函数；仅追加新派生函数 |
| 预警对象 / 任务对象 | 未新增 |
| 结算数据 | 未新增、未伪装（数据能力缺口，留待数据页面轮次） |
| 档案状态字段 | 未新增"资料完整/部分待完善/正在更新"等字段 |

## 9. 测试结果

- `python scripts/check_package.py`：通过
- `pnpm typecheck`：0 错误
- `pnpm lint`：0 警告
- 原测试：159 通过（domain 10 / business-invariants 25 / core-chain 28 / entity-chain 37 / round-final 39 / navigation 8 / search-params 12）
- 新增测试：53 通过（navigation.test.ts 由 8 项重写为 17 项，净增 9；round-1-clue-views 26；rules-knowledge-split 14；round-1-routes 4）
- 总测试：212 通过（10 个测试文件）

> 核准记录（第二轮修正）：初稿把"新增测试"写为 52、总测试写为 211、测试文件写为 9 个，与实际不完全对应。经逐文件核对 `src/test/*.ts` 与 `src/lib/search-params/search-params.test.ts`：第一轮开始时基线为 159 项；第一轮新增共 53 项（navigation.test.ts 由 8 项重写为 17 项，净增 9；round-1-clue-views.test.ts 新增 26；rules-knowledge-split.test.ts 新增 14；round-1-routes.test.ts 新增 4——该文件在初稿分项中遗漏）；当前总数为 212 项、10 个测试文件。本项仅修正文档记录，未改动任何测试以迎合原数字。
- `pnpm build`：通过，新增 4 条路由均出现在构建输出；`/rules-knowledge` 仍在
- `git diff --check`：无空白错误

## 10. 浏览器验收结果

使用系统 Playwright（npx 缓存，未新增项目依赖；脚本 `scripts/verify-round1-browser.cjs`，指向本机已缓存的 chromium-1223）：

- 11 个二级入口逐项点击：页面可打开、标题正确、一级目录分组正确、当前菜单高亮正确、刷新后可访问、控制台无错误。
- 动态详情页：`/clues/[clueId]` 高亮线索工作台、`/scenarios/[scenarioId]` 高亮风险场景目录。
- 业务办理路径：业务办理看板 → 优先办理事项（真实线索）→ 线索详情，返回上下文"返回业务办理看板"存在。
- 预警处置路径：预警处置 → 处置事项 → 线索详情，无新预警编号，认定状态与预警等级分开展示，处置项仅来自符合条件线索，返回"返回预警处置"存在。
- 规则知识路径：规则阈值与行为基线查看正式规则；监管资料与案例档案查看制度与场景设计档案；旧 `/rules-knowledge` 提供两入口，无 404。
- 修复记录：验收中发现并修复了一个**既有**线索详情 hydration 失败（`<p>` 非法包裹 `<Badge>`（`div`）导致浏览器解析自动闭合 `<p>` 与 React 服务端 HTML 不一致），该问题使含认定记录的 6 条线索详情控制台报错；修复后全部 15 条线索详情 0 控制台错误。

**Hydration 缺陷修复证据（第二轮补充）**：

| 项 | 内容 |
| --- | --- |
| 修改文件 | `src/app/(main)/clues/[clueId]/clue-detail-view.tsx` |
| 具体组件 | 线索详情「异常行为认定」卡片 `Card id="clue-section-recognition"` 的 `CardContent`，原结构为 `<p>认定结果：<Badge …/></p>` |
| 原因 | `<p>` 是行内内容容器，不允许包含块级元素；`Badge` 最终渲染为 `<div>`，浏览器解析 HTML 时自动闭合 `<p>`，使浏览器 DOM 与 React 服务端 HTML 结构不一致，触发 hydration 失败 |
| 修复方式 | 将 `<p>` 改为 `<div>`，并保持 `RecognitionBadge` 的样式结构（提交 9044e01 中的最小 1 处嵌套修改） |
| 受影响线索范围 | 6 条含正式认定记录（`recognitionResult` 非 `尚未认定`）的线索详情：`XS-20260802-0006`（认定为异常行为）、`XS-20260802-0007`（认定为异常行为）、`XS-20260802-0008`（认定为异常行为）、`XS-20260802-0009`（不认定为异常行为）、`XS-20260802-0012`（认定为异常行为）、`XS-20260802-0014`（暂无法认定） |
| 所属提交 | `9044e0192959e63dd8afa8292dfb0b22a5354c2b`（feat(prototype): add task board and warning disposition views） |
| 回归验证 | `scripts/verify-round1-browser.cjs` 浏览器验收：修复后全部 15 条线索详情页面控制台 0 错误；预警处置下钻线索详情路径无 Hydration 报错。该修复仅说明既有缺陷已被修正，不代表线索详情已完成第三轮业务导向重构。 |

## 11. 已知限制

- 结算数据尚未实现（数据能力缺口，第一轮未触碰 `/monitoring-data`）。
- 场景设计档案仅实现最小聚合视图（场景+关联规则/基线/制度/案例数量），完整档案详情（A08）留待第三轮；未新增档案状态字段。
- 旧主要页面内部仍是重构前结构：`/dashboard` 仍为 5 核心数字、`/scenarios`、`/clues`、`/market-entities` 的 h1 标题仍为旧名（风险监测场景/异常行为线索/市场主体画像），与新版二级入口名称存在导航名与页面标题的临时差异；页面改名与内部重构属于第二轮。
- `scenario-detail-view`/`result-detail-view` 内部指向 `/rules-knowledge` 的链接保留（过渡页兼容），第二轮批量替换到新路由。
- 业务办理看板的"场景办理分布""主体办理分布"与最近办理进展区块留待第二轮。
- 正式临期提前天数使用现有 `deadlineStatus` 字段口径，未新增未经确认的临期阈值。

## 12. 与第一轮契约的偏差

| 项 | 契约要求 | 实际处理 | 说明 |
| --- | --- | --- | --- |
| 契约 4.2 预警处置 | 三页签 + 4 核心数字 | 按实施完成 | 无偏差 |
| 契约 4.4 监管资料 | 三页签，场景设计档案可延至第二轮 | 实现四页签含场景设计档案最小聚合 | 总控稿/本提示词 §9.2 要求本轮承接场景设计档案最小聚合，按更高优先级要求实施；完整详情仍留第三轮 |
| 契约 5 | 导航 5 组 11 项 | 按实施完成 | 无偏差 |
| 契约 9 | 提交 2-3 个 | 拆分 4 个提交 | 保证每个提交可独立审查 |
| 契约 6.2 内部链接替换 | 第二轮执行 | 本轮仅更新公共组件内跨页链接 | 结果详情/场景详情到旧路由的链接保留至第二轮，过渡页保证不失效 |
| 既有 hydration bug | 未在契约内 | 本轮修复 | 预警处置下钻线索详情验收路径需要干净控制台；修复为最小 1 处 `<p>`→`<div>` 改动 |

未扩大业务含义；未修改领域类型与 Mock 业务事实；未提前实施第二、三、四轮内容。

## 13. 是否可进入第二轮

**第一轮信息架构与入口重构完成，可以进入第二轮页面重构评审。**

已完成：新版 5 组 11 项导航可交互；4 个新页面入口与真实数据聚合；P08 拆分与旧路由兼容；全部自动化检查通过（212 项测试、typecheck、lint、build、package check）；浏览器验收通过（11 项导航 + 3 条业务路径，控制台无错误）。第二轮尚未开始。
