# 第一轮实施契约：信息架构与入口重构 v0.1

## 1. 契约定位

本契约仅描述**第一轮**实施范围、约束和验收标准。

第一轮目标：**建立新版导航体系、新增页面入口、完成规则知识拆分、保持旧路由兼容。**

第一轮**不涉及**页面内部详细重构、领域模型修改、Mock数据变更或视觉风格调整。

后续轮次将在第一轮稳定的信息架构基础上进行。

---

## 2. 修改范围

### 2.1 允许修改的文件

| 文件 | 修改类型 | 说明 |
| --- | --- | --- |
| `src/config/navigation.ts` | **新建** | 统一导航配置源，供 layout 和 SideNavigation 引用 |
| `src/app/(main)/layout.tsx` | 修改 | 引用统一导航配置，更新 NAV_GROUPS |
| `src/components/navigation/SideNavigation.tsx` | 修改 | 引用统一导航配置 |
| `src/app/(main)/task-board/page.tsx` | **新建** | 业务办理看板入口页（骨架） |
| `src/app/(main)/warning-disposition/page.tsx` | **新建** | 预警处置入口页（骨架） |
| `src/app/(main)/rules-baselines/page.tsx` | **新建** | 规则阈值与行为基线入口页（骨架，复用P08前三页签） |
| `src/app/(main)/knowledge-archives/page.tsx` | **新建** | 监管资料与案例档案入口页（骨架，复用P08后三页签） |
| `src/app/(main)/rules-knowledge/page.tsx` | 修改 | 改为过渡页（保留旧入口，显示拆分提示） |
| `src/test/navigation.test.ts` | 修改 | 更新导航结构、路由列表测试 |

### 2.2 明确不修改的文件

| 类别 | 文件 | 原因 |
| --- | --- | --- |
| 领域类型 | `src/domains/types.ts` | 领域模型无需变更 |
| Mock数据 | `src/mocks/fixtures/*.ts` | 数据不新增不修改 |
| 核心选择器 | `src/mocks/selectors.ts`, `src/mocks/selectors-deepened.ts` | 选择器逻辑不变 |
| 页面内部实现 | `src/app/(main)/dashboard/page.tsx` 及其他已有页面 | 第二轮才进行页面内部重构 |
| 公共组件 | `src/components/common/*.tsx` | 所有组件直接复用 |
| 业务不变量测试 | `src/test/business-invariants.test.ts`, `src/test/core-chain.test.ts`, `src/test/entity-chain.test.ts` | 核心逻辑不变 |
| 配置文件 | `package.json`, `pnpm-lock.yaml`, `tsconfig.json`, `next.config.*` | 无依赖变化 |
| 产品文档 | `docs/product/*.md` | 本轮不覆盖旧文档 |
| 验收文档 | `docs/implementation/final_low_fidelity_acceptance.md`, `requirements_traceability_matrix.md` | 后续轮次更新 |

### 2.3 不允许修改的领域对象

以下对象在第一轮中**不得新增字段、不得修改类型、不得改变关系**：

- `MonitoringScenario`
- `MonitoringResult`
- `AbnormalBehaviorClue`
- `MarketEntity`
- `MonitoringDataRecord`
- `DataIssue`
- `FormalRule`
- `CandidateRule`
- `ComparisonReference`
- `RegulatoryDocument`
- `BusinessTerm`
- `CaseExperience`

---

## 3. 路由和导航

### 3.1 导航结构

从4组8项更新为5组11项（详见 `route_and_navigation_migration_plan_v0.1.md` §4）。

### 3.2 新增路由

| 路由 | 页面 | 文件 | 状态 |
| --- | --- | --- | --- |
| `/task-board` | 业务办理看板 | `src/app/(main)/task-board/page.tsx` | 骨架 |
| `/warning-disposition` | 预警处置 | `src/app/(main)/warning-disposition/page.tsx` | 骨架 |
| `/rules-baselines` | 规则阈值与行为基线 | `src/app/(main)/rules-baselines/page.tsx` | 骨架（复用P08前三页签数据） |
| `/knowledge-archives` | 监管资料与案例档案 | `src/app/(main)/knowledge-archives/page.tsx` | 骨架（复用P08后三页签数据） |

### 3.3 兼容路由

| 旧路由 | 处理方式 |
| --- | --- |
| `/rules-knowledge` | 保留为过渡页，显示提示信息，提供两个新页面链接。不删除旧路由。 |

### 3.4 保留路由（不变）

`/dashboard`, `/scenarios`, `/scenarios/[scenarioId]`, `/monitoring-results`, `/monitoring-results/[resultId]`, `/clues`, `/clues/[clueId]`, `/market-entities`, `/market-entities/[entityId]`, `/monitoring-data`, `/data-operations` — 路由路径不变。

---

## 4. 页面最低业务内容

### 4.1 业务办理看板（骨架）

第一轮必须包含：

```text
1. 页面标题："业务办理看板"
2. 面包屑："综合监测 > 业务办理看板"
3. 页面副标题："查看异常行为线索、预警和处置事项的总体办理情况"
4. 4个核心数字卡片（从 clues fixture 计算的真实数据）：
   - 当前在办线索（排除已办结的线索数）
   - 事实核实（stage: '待核实' + '核实中' 的线索数）
   - 待认定（stage: '待认定' 的线索数）
   - 预警与处置（monitoringLevel: '一般'|'严重' 或 stage含处置的线索数）
5. 优先办理事项区（至少展示前5条，含优先原因）
6. "查看线索工作台"主操作按钮
```

**不允许**：
- 硬编码静态数字
- 显示"0条"作为占位
- 使用随机数
- 创建 `TaskBoardItem` 等新类型

### 4.2 预警处置（骨架）

第一轮必须包含：

```text
1. 页面标题："预警处置"
2. 面包屑："线索预警 > 预警处置"
3. 三个页签：预警事项 | 处置事项 | 已完成
4. 4个核心数字卡片（从 clues fixture 筛选的真实数据）：
   - 在办预警事项（monitoringLevel: '一般'|'严重' 且 stage != '已办结'）
   - 严重预警（monitoringLevel: '严重' 且 stage != '已办结'）
   - 待处置（stage: '已认定待处置'）
   - 处置执行（stage: '处置中' 或含 disposal.status）
```

**不允许**：
- 创建 `WarningDisposition` 类型
- 使用新ID前缀
- 创建第二套期限或负责人

### 4.3 规则阈值与行为基线（骨架）

第一轮必须包含：

```text
1. 页面标题："规则阈值与行为基线"
2. 面包屑："规则知识 > 规则阈值与行为基线"
3. 三个页签：正式规则与阈值 | 待核准口径 | 行为基线（比较参考）
4. 复用现有 P08 的 formalRules, candidateRules, comparisonRefs 数据
5. 页面顶部固定概念说明
```

### 4.4 监管资料与案例档案（骨架）

第一轮必须包含：

```text
1. 页面标题："监管资料与案例档案"
2. 面包屑："规则知识 > 监管资料与案例档案"
3. 三个页签：监管制度 | 业务口径 | 案例档案
   （第四页签"场景设计档案"可延至第二轮）
4. 复用现有 P08 的 regulatoryDocuments, businessTerms, caseExperiences 数据
```

### 4.5 旧 `/rules-knowledge` 过渡页

```text
1. 保留原页面标题和内容
2. 顶部增加醒目提示条：
   "规则与知识页面已拆分为：
   「规则阈值与行为基线」— 查看正式规则、待核准口径和行为基线
   「监管资料与案例档案」— 查看监管制度、业务口径、场景设计档案和案例"
3. 提供两个链接按钮分别跳转到新页面
4. 保留原六页签内容（防止深链接断裂）
```

---

## 5. 不允许出现的静态占位

以下形式**不得**在第一轮出现：

- `Lorem ipsum` 或任何拉丁文占位
- "功能建设中"、"敬请期待"等无解释占位
- 空卡片、空表格、空图表
- 硬编码数字（如"18条"写死在 JSX 中）
- 假链接（`href="#"` 或无 `onClick` 的按钮）
- 用随机数 `Math.random()` 生成演示数据

如果某项数据在第一轮尚无法获取（如结算数据），则：
- 不展示对应的卡片或页签
- 在页面说明中标注"本项数据暂未接入"

---

## 6. 需要复用的选择器

第一轮新增页面的**所有统计数字**必须通过以下现有选择器或从基础 Mock 集合计算：

| 来源 | 函数/集合 |
| --- | --- |
| Mock 基础集合 | `clues`, `results`, `scenarios`, `entities`, `formalRules`, `candidateRules`, `comparisonRefs`, `regulatoryDocuments`, `businessTerms`, `caseExperiences` |
| 基选择器 | `getClues()`, `getResults()`, `getEntities()`, `getScenarios()` |
| 深化选择器 | `getDashboardView()`, `sortCluesByUrgency()`, `sortEntitiesByPriority()` |

### 需要新增的最小派生选择器

第一轮允许在 `src/mocks/selectors-deepened.ts` 中新增以下**纯派生函数**：

```typescript
// 业务办理看板
getTaskBoardStats()     — 返回 inProgressCount, verifyingCount, pendingRecognitionCount, warningDisposalCount
getPriorityTaskItems()  — 返回前5条优先事项（超期→临期→严重预警→数据更新→待认定→待处置）
getStageDistribution()  — 办理阶段分布
getDeadlineBreakdown()  — 正常/临期/超期分布

// 预警处置
getWarningDispositionStats()  — 返回 activeWarningCount, severeCount, pendingDisposalCount, inDisposalCount
getWarningItems()              — 预警事项列表（monitoringLevel: '一般'|'严重'）
getDisposalItems()             — 处置事项列表（stage: '已认定待处置'|'处置中' 或 disposal.status）
getCompletedDisposalItems()    — 已完成事项列表
```

这些函数**只筛选和聚合**现有 `clues` 数据，不创建新对象。

---

## 7. 测试要求

### 7.1 必须新增的测试

```text
1. navigation.test.ts 更新：
   - 导航组从4组更新为5组
   - 路由从12条增至14条
   - 新增路由可访问验证
   - 旧 /rules-knowledge 仍可访问
   
2. 导航名称一致性测试：
   - 面包屑与实际页面标题一致
   - 导航项与目标页面 h1 一致
```

### 7.2 必须保持通过的测试

```text
- domain.test.ts（10测试）— 领域类型不变
- business-invariants.test.ts（25测试）— 业务不变量不变
- core-chain.test.ts（28测试）— 核心业务链不变
- entity-chain.test.ts（37测试）— 主体链不变
- round-final.test.ts（39测试）— 可能需要微调跨页面链接
- search-params.test.ts（12测试）— URL参数不变
```

### 7.3 测试修改原则

- 不删除任何现有测试
- 不降低任何测试的断言强度
- 如因导航名称变化导致测试失败，更新测试中的名称引用
- 新增测试使用与现有测试相同的模式

---

## 8. 验收标准

### 8.1 工程检查

```bash
pnpm typecheck   # 必须通过
pnpm lint        # 必须通过
pnpm test        # 必须全部通过（含新增测试）
pnpm build       # 必须成功（如网络可达）
```

### 8.2 路由检查

- [ ] 14条路由全部可访问（12条旧路由 + 4条新增 - 1条过渡 = 14条去重路由）
- [ ] `/task-board` 返回200
- [ ] `/warning-disposition` 返回200
- [ ] `/rules-baselines` 返回200
- [ ] `/knowledge-archives` 返回200
- [ ] `/rules-knowledge` 仍可访问（过渡页）
- [ ] 无效路由显示"未找到"状态

### 8.3 导航检查

- [ ] 左侧导航显示5个一级目录
- [ ] 11个二级入口名称与设计稿一致
- [ ] active 状态正确（当前页面对应的导航项高亮）
- [ ] `/dashboard` 为默认首页
- [ ] 导航组展开/折叠正常

### 8.4 业务边界检查

- [ ] 未新增任何领域类型（`grep "export interface" src/domains/types.ts` 数量不变）
- [ ] 未新增任何 Mock fixture 文件
- [ ] 未出现"预警编号"、"预警主体"、"办理任务"、"事项编号"等新概念
- [ ] 禁止事项扫描通过（无"风险评分"、"高风险主体"、"违规概率"等文字）
- [ ] 4个核心数字卡片数字来自选择器而非硬编码

### 8.5 兼容性检查

- [ ] `/rules-knowledge` 旧深链接仍可工作
- [ ] `/rules-knowledge?tab=formal-rules` 等带参数链接不报错
- [ ] 旧书签和深链接不出现404

---

## 9. Git 提交建议

### 提交结构

```text
第一轮建议分为 2-3 个提交：

提交1：导航配置重构
  feat(prototype): extract unified navigation config and update shell
  - 新建 src/config/navigation.ts
  - 更新 layout.tsx 和 SideNavigation.tsx
  - 更新 navigation.test.ts
  Co-Authored-By: Claude <noreply@anthropic.com>

提交2：新增页面入口和规则知识拆分
  feat(prototype): add task-board, warning-disposition, and split rules-knowledge
  - 新建 /task-board, /warning-disposition, /rules-baselines, /knowledge-archives
  - /rules-knowledge 过渡页
  - 新增任务看板和预警处置的最小选择器
  Co-Authored-By: Claude <noreply@anthropic.com>
```

### 回滚点

```text
回滚点：提交前的 HEAD（1875870）
回滚方式：git reset --hard 1875870

如需保留本轮分析文档：
  git revert <本轮提交>
```

---

## 10. 第一轮完成后的状态

第一轮完成后：

- ✅ 5组11项导航可交互
- ✅ 4个新增页面的骨架可访问
- ✅ 旧 `/rules-knowledge` 兼容
- ✅ 全部自动化检查通过
- ✅ 业务不变量保持

第一轮完成后**尚未完成**（留给后续轮次）：

- ❌ 驾驶舱核心数字从5减为4
- ❌ 各页面内部信息顺序调整
- ❌ 线索工作台首屏简化
- ❌ 预警处置详细列表视图
- ❌ 业务办理看板完整分布和进展
- ❌ 规则详情抽屉的结构调整
- ❌ 场景设计档案的完整实现
- ❌ 结算数据的接入
- ❌ 返回上下文增强（滚动恢复）

---

## 11. 风险与缓解

| 风险 | 缓解措施 |
| --- | --- |
| 导航配置双写导致不一致 | 第一轮即统一到 `src/config/navigation.ts` |
| 旧 `/rules-knowledge` 深链接断裂 | 过渡页保留原六页签 + 新增提示 |
| 新增页面变成纯占位页 | 明确最低业务内容要求（§4） |
| 选择器复制导致统计口径不一致 | 新增选择器从基础 Mock 集合计算，不复制数据 |

---

## 附录A：导航配置统一格式（建议）

```typescript
// src/config/navigation.ts
export interface NavChild {
  label: string
  href: string
  icon: string // lucide icon name
}

export interface NavGroup {
  label: string
  icon: string
  children: NavChild[]
}

export const NAVIGATION: NavGroup[] = [
  {
    label: '综合监测',
    icon: 'LayoutDashboard',
    children: [
      { label: '风险监测驾驶舱', href: '/dashboard', icon: 'LayoutDashboard' },
      { label: '业务办理看板', href: '/task-board', icon: 'ClipboardList' },
      { label: '重点主体监测', href: '/market-entities', icon: 'Building2' },
    ],
  },
  {
    label: '风险识别',
    icon: 'Eye',
    children: [
      { label: '风险场景目录', href: '/scenarios', icon: 'FileSearch' },
      { label: '风险监测结果', href: '/monitoring-results', icon: 'FileText' },
    ],
  },
  {
    label: '线索预警',
    icon: 'AlertTriangle',
    children: [
      { label: '线索工作台', href: '/clues', icon: 'AlertTriangle' },
      { label: '预警处置', href: '/warning-disposition', icon: 'ShieldAlert' },
    ],
  },
  {
    label: '数据运行',
    icon: 'Database',
    children: [
      { label: '监测数据', href: '/monitoring-data', icon: 'Database' },
      { label: '数据运行监测', href: '/data-operations', icon: 'Activity' },
    ],
  },
  {
    label: '规则知识',
    icon: 'BookOpen',
    children: [
      { label: '规则阈值与行为基线', href: '/rules-baselines', icon: 'Scale' },
      { label: '监管资料与案例档案', href: '/knowledge-archives', icon: 'Archive' },
    ],
  },
]
```

---

## 附录B：新增选择器最小签名

```typescript
// 在 src/mocks/selectors-deepened.ts 中新增

/** 业务办理看板 — 从 clues 集合计算，不创建新类型 */
export function getTaskBoardStats(): {
  inProgressCount: number          // stage !== '已办结'
  verifyingCount: number           // stage === '待核实' | '核实中'
  pendingRecognitionCount: number  // stage === '待认定'
  warningDisposalCount: number     // monitoringLevel in ('一般','严重') 或 stage含处置
}

export function getPriorityTaskItems(limit?: number): AbnormalBehaviorClue[]
// 排序：超期 → 临期(24h) → 数据更新待复核 → 严重预警 → 待认定 → 已认定待处置 → 监管转办 → 长时间无进展

export function getStageDistribution(): { stage: ClueStage; count: number }[]

export function getDeadlineBreakdown(): { normal: number; nearing: number; overdue: number }

/** 预警处置 — 从 clues 集合筛选，不创建新对象 */
export function getWarningDispositionStats(): {
  activeWarningCount: number       // monitoringLevel in ('一般','严重') && stage !== '已办结'
  severeCount: number              // monitoringLevel === '严重' && stage !== '已办结'
  pendingDisposalCount: number     // stage === '已认定待处置'
  inDisposalCount: number          // stage === '处置中' || disposal.status in ('待执行','执行中','待验证')
}
```
