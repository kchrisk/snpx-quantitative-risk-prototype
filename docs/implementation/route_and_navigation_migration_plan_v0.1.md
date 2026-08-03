# 路由和导航迁移方案 v0.1

## 1. 当前路由表

| 当前路由 | 页面名称 | 页面文件 | 导航组 |
| --- | --- | --- | --- |
| `/` | 重定向 | `src/app/page.tsx` | —（重定向到 `/dashboard`） |
| `/dashboard` | P01 风险监测驾驶舱 | `src/app/(main)/dashboard/page.tsx` | 总体情况 |
| `/scenarios` | P02 风险监测场景 | `src/app/(main)/scenarios/page.tsx` | 监测分析 |
| `/scenarios/[scenarioId]` | D01 风险监测场景详情 | `src/app/(main)/scenarios/[scenarioId]/page.tsx` | —（详情） |
| `/monitoring-results` | P03 风险监测结果 | `src/app/(main)/monitoring-results/page.tsx` | 监测分析 |
| `/monitoring-results/[resultId]` | D02 风险监测结果详情 | `src/app/(main)/monitoring-results/[resultId]/page.tsx` | —（详情） |
| `/clues` | P04 异常行为线索 | `src/app/(main)/clues/page.tsx` | 线索办理 |
| `/clues/[clueId]` | D03 异常行为线索详情 | `src/app/(main)/clues/[clueId]/page.tsx` | —（详情） |
| `/market-entities` | P05 市场主体画像 | `src/app/(main)/market-entities/page.tsx` | 综合查询 |
| `/market-entities/[entityId]` | D04 市场主体详情 | `src/app/(main)/market-entities/[entityId]/page.tsx` | —（详情） |
| `/monitoring-data` | P06 监测数据 | `src/app/(main)/monitoring-data/page.tsx` | 综合查询 |
| `/data-operations` | P07 数据运行监测 | `src/app/(main)/data-operations/page.tsx` | 综合查询 |
| `/rules-knowledge` | P08 规则与知识 | `src/app/(main)/rules-knowledge/page.tsx` | 综合查询 |

---

## 2. 新版路由方案

| 新版路由 | 页面名称 | 旧路由 | 处理方式 | query 参数 |
| --- | --- | --- | --- | --- |
| `/dashboard` | 风险监测驾驶舱 | `/dashboard` | **保留** | `timeRange`, `riskDomain` |
| `/task-board` | 业务办理看板 | — | **新增** | `riskDomain`, `scenarioId`, `stage`, `assignee` |
| `/market-entities` | 重点主体监测 | `/market-entities` | **保留**（改标题） | `focus`, `entityType`, `status`, `scenarioId` |
| `/scenarios` | 风险场景目录 | `/scenarios` | **保留**（改标题） | `riskDomain`, `ruleStatus`, `runStatus`, `keyword` |
| `/scenarios/[scenarioId]` | 风险监测场景详情 | `/scenarios/[scenarioId]` | **保留** | `source`（来源页面） |
| `/monitoring-results` | 风险监测结果 | `/monitoring-results` | **保留** | `resultType`, `scenarioId`, `entityId`, `judgement`, `timeRange` |
| `/monitoring-results/[resultId]` | 风险监测结果详情 | `/monitoring-results/[resultId]` | **保留** | `source` |
| `/clues` | 线索工作台 | `/clues` | **保留**（改标题） | `tab`, `stage`, `scenarioId`, `monitoringLevel`, `assignee`, `deadlineStatus` |
| `/clues/[clueId]` | 异常行为线索详情 | `/clues/[clueId]` | **保留** | `source`, `section`（定位区域） |
| `/warning-disposition` | 预警处置 | — | **新增** | `tab`, `scenarioId`, `level`, `status`, `keyword` |
| `/monitoring-data` | 监测数据 | `/monitoring-data` | **保留** | `category`, `resultId`, `clueId`, `entityId`, `timeRange` |
| `/data-operations` | 数据运行监测 | `/data-operations` | **保留** | `tab`, `type`, `impactLevel`, `status`, `scenarioId` |
| `/rules-baselines` | 规则阈值与行为基线 | —（从 `/rules-knowledge` 拆分） | **新增** | `tab`, `scenarioId`, `purpose`, `status`, `ruleId`, `ruleVersion` |
| `/knowledge-archives` | 监管资料与案例档案 | —（从 `/rules-knowledge` 拆分） | **新增** | `tab`, `level`, `status`, `scenarioId`, `keyword`, `clauseId` |
| `/rules-knowledge` | （兼容重定向） | `/rules-knowledge` | **兼容重定向** | 全部原参数转发 |

详情路由（4个）保持不变。

---

## 3. 页面名称变化

| 旧名称 | 新名称 | 路由变化 |
| --- | --- | --- |
| 风险监测驾驶舱 | 风险监测驾驶舱 | 无 |
| 风险监测场景 | **风险场景目录** | 无（仅改标题） |
| 风险监测结果 | 风险监测结果 | 无 |
| 异常行为线索 | **线索工作台** | 无（仅改标题） |
| 市场主体画像 | **重点主体监测** | 无（仅改标题） |
| 监测数据 | 监测数据 | 无 |
| 数据运行监测 | 数据运行监测 | 无 |
| 规则与知识 | **拆分为两个页面** | 旧路由重定向 |

---

## 4. 导航结构迁移

### 4.1 当前导航（4组）

```text
总体情况 → 风险监测驾驶舱
监测分析 → 风险监测场景 / 风险监测结果
线索办理 → 异常行为线索
综合查询 → 市场主体画像 / 监测数据 / 数据运行监测 / 规则与知识
```

**代码位置**：
- `src/app/(main)/layout.tsx` — `NAV_GROUPS` 常量（第22-55行）
- `src/components/navigation/SideNavigation.tsx` — `navigationItems` 常量（第27-56行）

两份文件各自维护导航配置，需要同步更新。

### 4.2 新版导航（5组）

```text
一、综合监测
├─ 风险监测驾驶舱    /dashboard
├─ 业务办理看板      /task-board          ← 新增
└─ 重点主体监测      /market-entities     ← 改名

二、风险识别
├─ 风险场景目录      /scenarios           ← 改名
└─ 风险监测结果      /monitoring-results

三、线索预警
├─ 线索工作台        /clues               ← 改名
└─ 预警处置          /warning-disposition ← 新增

四、数据运行
├─ 监测数据          /monitoring-data
└─ 数据运行监测      /data-operations

五、规则知识
├─ 规则阈值与行为基线  /rules-baselines    ← 新增
└─ 监管资料与案例档案  /knowledge-archives  ← 新增
```

### 4.3 导航代码修改

需同时修改两处：

1. `src/app/(main)/layout.tsx` — `NAV_GROUPS`
2. `src/components/navigation/SideNavigation.tsx` — `navigationItems` + `childIconMap`

**建议统一为单一导航配置源**：在第一轮中将导航配置提取到 `src/config/navigation.ts`，两处组件引用同一配置，避免后续不一致。

---

## 5. 面包屑迁移

| 页面 | 当前面包屑 | 新版面包屑 | 变化 |
| --- | --- | --- | --- |
| 驾驶舱 | 总体情况 > 风险监测驾驶舱 | 综合监测 > 风险监测驾驶舱 | 导航组改名 |
| 业务办理看板 | — | 综合监测 > 业务办理看板 | 新增 |
| 重点主体监测 | 综合查询 > 市场主体画像 | 综合监测 > 重点主体监测 | 组改名+页改名 |
| 场景目录 | 监测分析 > 风险监测场景 | 风险识别 > 风险场景目录 | 组改名+页改名 |
| 监测结果 | 监测分析 > 风险监测结果 | 风险识别 > 风险监测结果 | 组改名 |
| 线索工作台 | 线索办理 > 异常行为线索 | 线索预警 > 线索工作台 | 组改名+页改名 |
| 预警处置 | — | 线索预警 > 预警处置 | 新增 |
| 监测数据 | 综合查询 > 监测数据 | 数据运行 > 监测数据 | 组改名 |
| 数据运行监测 | 综合查询 > 数据运行监测 | 数据运行 > 数据运行监测 | 组改名 |
| 规则阈值与行为基线 | 综合查询 > 规则与知识 | 规则知识 > 规则阈值与行为基线 | 组改名+页拆分 |
| 监管资料与案例档案 | — | 规则知识 > 监管资料与案例档案 | 新增 |

---

## 6. 旧路由兼容策略

### 6.1 `/rules-knowledge` 兼容

**策略**：兼容重定向，不在第一轮删除。

```text
/rules-knowledge  →  重定向到 /rules-baselines
                      并在页面顶部显示提示：
                      "规则与知识页面已拆分为「规则阈值与行为基线」和「监管资料与案例档案」。
                      当前位于规则阈值与行为基线。"
                      提供链接跳转到 /knowledge-archives
```

**实现方式**（Next.js App Router）：

选项A（推荐）：在 `src/app/(main)/rules-knowledge/page.tsx` 中使用 `redirect()` 进行服务端重定向。

选项B：保留原页面作为过渡页，显示拆分提示和两个入口。

第一轮采用**选项B**（过渡页），第二轮改为选项A（直接重定向）。

### 6.2 内部链接替换

受影响内部链接（需在两轮内替换）：

| 文件 | 当前链接 | 替换为 |
| --- | --- | --- |
| `scenario-detail-view.tsx` | `href="/rules-knowledge?..."` | `href="/rules-baselines?..."` |
| `result-detail-view.tsx` | `href="/rules-knowledge?ruleId=..."` | `href="/rules-baselines?ruleId=..."` |
| `clue-detail-view.tsx` | `href="/rules-knowledge?..."` | 按上下文分发到 `/rules-baselines` 或 `/knowledge-archives` |
| 驾驶舱主体分布 | `href="/market-entities"` | 保持不变（路由不变） |

### 6.3 兼容分类

| 路由 | 处理方式 | 说明 |
| --- | --- | --- |
| `/dashboard` | 永久保留 | 默认首页 |
| `/scenarios` + `/[scenarioId]` | 永久保留 | 场景目录和详情 |
| `/monitoring-results` + `/[resultId]` | 永久保留 | 监测结果和详情 |
| `/clues` + `/[clueId]` | 永久保留 | 线索工作台和详情 |
| `/market-entities` + `/[entityId]` | 永久保留 | 主体监测和详情 |
| `/monitoring-data` | 永久保留 | 监测数据 |
| `/data-operations` | 永久保留 | 数据运行监测 |
| `/rules-knowledge` | **兼容重定向** | 过渡到两个新路由 |
| `/task-board` | 新增 | 业务办理看板 |
| `/warning-disposition` | 新增 | 预警处置 |
| `/rules-baselines` | 新增 | 规则阈值与行为基线 |
| `/knowledge-archives` | 新增 | 监管资料与案例档案 |

---

## 7. query 参数迁移

### 7.1 上下文传递参数（保持不变）

```text
source        — 来源页面标识
resultId      — 结果编号
clueId        — 线索编号
entityId      — 主体编号
scenarioId    — 场景编号
ruleId        — 规则编号
ruleVersion   — 规则版本
issueId       — 数据问题编号
```

### 7.2 新增参数

```text
section       — 线索详情定位区域（用于从预警处置跳转）
focus         — 重点主体判定（用于重点主体监测默认视图）
tab           — 页签选择（多处使用）
```

---

## 8. 返回上下文

| 场景 | 当前实现 | 新版要求 | 处理方式 |
| --- | --- | --- | --- |
| 列表→详情→返回 | URL 参数保留筛选条件 | 恢复原页签、视图、筛选、排序、页码、滚动位置 | `ContextBackLink` 组件已支持 URL 参数恢复；滚动位置需新增 |
| 驾驶舱→结果→返回 | 部分支持 | 恢复时间范围和风险域 | 现有实现基本满足 |
| 预警处置→线索详情→返回 | 无 | 恢复预警处置页签和筛选 | 新增 `source=warning-disposition` 上下文 |
| 业务办理看板→线索工作台→返回 | 无 | 恢复看板筛选 | 新增 |

---

## 9. 受影响测试

| 测试文件 | 受影响内容 | 修改类型 |
| --- | --- | --- |
| `navigation.test.ts` | 路由列表（从12条增至14条）、导航名称、active状态 | **必须更新** |
| `round-final.test.ts` | 跨页面一致性：新增页面需要加入统计一致性验证 | 新增断言 |
| `core-chain.test.ts` | 核心业务链：可能新增预警处置→线索详情的路径测试 | 新增断言 |
| `search-params.test.ts` | 新增路由的 URL 参数测试 | 新增断言 |

---

## 10. 迁移实施轮次

### 第一轮（本次建议范围）

```text
1. 统一导航配置为 src/config/navigation.ts
2. 更新 layout.tsx 和 SideNavigation.tsx 的导航结构
3. 新建 /task-board 路由（骨架）
4. 新建 /warning-disposition 路由（骨架）
5. 新建 /rules-baselines 路由（骨架）
6. 新建 /knowledge-archives 路由（骨架）
7. /rules-knowledge 过渡页（兼容重定向）
8. 更新 navigation.test.ts
```

### 第二轮

```text
1. 内部链接批量替换
2. /rules-knowledge 直接重定向
3. 面包屑全面更新
```

### 第三轮

```text
1. 返回上下文增强（滚动位置恢复）
2. 深链接验证
```
