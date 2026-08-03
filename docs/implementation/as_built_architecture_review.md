# 实际建成架构反向核验报告

## 文档定位

本文档从当前实际代码（TypeScript类型、Mock数据、选择器、路由、页面组件、测试）反向生成，逐一对比0.3产品架构和12份页面设计稿，报告实际建成的架构、偏差和修复建议。

核验基准提交：`70f0a79 test(prototype): establish low-fidelity traceability and acceptance baseline`

核验日期：2026-08-03

---

## 1. 实际页面职责表

### 一级页面（P01—P08）

| 页面 | 路由 | 实际职责 | 核心输入 | 核心输出 | 上游页面 | 下游页面 | 是否符合0.3 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P01 风险监测驾驶舱 | `/dashboard` | 汇总监测可信度、正式结果、在办线索、期限、涉及主体；展示趋势、分布、优先事项；提供全部下钻入口 | 时间范围（默认近7天）、风险域筛选 | getDashboardView返回的core/health/alerts/trends/entities/dataIssues | 默认首页 | P02/P03/P04/P05/P07 | ✅ 符合 |
| P02 风险监测场景 | `/scenarios` | 浏览18个场景及规则状态、运行情况、近期结果/线索数 | 风险域、运行情况、规则状态、关键词、时间范围 | 筛选后场景列表+顶部统计 | P01/P07 | D01/P03/P04/P07 | ✅ 符合 |
| P03 风险监测结果 | `/monitoring-results` | 查询正式结果与试算结果（独立页签），展示形成时间、场景、监测对象、事实摘要、判断结果、去向 | resultType(formal/trial)、场景、主体、判断结果、去向、时间 | 结果列表+页签统计 | P01/P02/D01/D04/P07 | D02/D01/D04/D03 | ✅ 符合 |
| P04 异常行为线索 | `/clues` | 统一查找和进入办理（在办/已办结页签）；展示线索、主体、场景、监测等级、办理阶段、负责人、期限、进展 | tab(active/closed)、办理阶段、场景、监测等级、负责人、期限、来源、关键词 | 线索列表+快速筛选+统计 | P01/P02/D01/D02/D04/P07 | D03/D02/D01/D04 | ✅ 符合 |
| P05 市场主体画像 | `/market-entities` | 从主体角度汇总市场活动、监测结果、线索和关联情况 | 主体类型、参与状态、市场、场景、是否有结果/线索、关键词 | 主体列表+顶部统计 | P01 | D04/P03/P04 | ✅ 符合 |
| P06 监测数据 | `/monitoring-data` | 查询原始业务记录（五类页签）+证据追溯+申报链还原 | category(5类)、resultId/clueId/entityId来源、时间、主体、操作类型 | 记录列表+记录详情抽屉 | D02/D03/D04 | D02/D03/D04/D01/P07 | ✅ 符合 |
| P07 数据运行监测 | `/data-operations` | 说明数据/计算问题、影响链、恢复、重算、线索复核 | tab(current/history)、问题类型、影响程度、处理状态、场景、是否影响线索 | 问题列表+顶部统计+详情 | P01/P02/D01 | D01/D02/D03/D04/P06 | ✅ 符合 |
| P08 规则与知识 | `/rules-knowledge` | 查询正式规则、待核准口径、比较参考、监管制度、业务口径、案例经验（六页签） | tab(6类)、场景、规则用途、状态、关键词 | 规则列表+详情+统计 | D01/D02/D03 | D01/D02 | ✅ 符合 |

### 详情页面（D01—D04）

| 页面 | 路由 | 实际职责 | 核心输入 | 核心输出 | 上游页面 | 下游页面 | 是否符合0.3 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| D01 风险监测场景详情 | `/scenarios/[scenarioId]` | 解释场景监测什么、如何判断、何时生成线索、当前运行情况 | scenarioId | 场景说明+监测逻辑+规则依据+数据要求+近期运行 | P02 | P03/P04/P07/P08 | ✅ 符合 |
| D02 风险监测结果详情 | `/monitoring-results/[resultId]` | 解释具体事实、规则逐项核对、行为过程、比较参考、证据、当前去向 | resultId | 结果概览+关键事实+行为过程+规则核对+比较参考+证据+去向 | P03 | D03/D04/P06/P08 | ✅ 符合 |
| D03 异常行为线索详情 | `/clues/[clueId]` | 承载事实核实、认定记录、分类处置、报告执行和归档 | clueId | 线索概览+事实与证据+核实+认定+处置+全过程记录 | P04 | D02/D04/P06/P07/P08 | ✅ 符合 |
| D04 市场主体详情 | `/market-entities/[entityId]` | 展示主体基本信息、市场行为、风险监测、线索、关系和资料（六页签） | entityId+tab(6类) | 主体概览+市场行为+风险监测+线索+关联关系+资料记录 | P05 | D01/D02/D03/P06/P07 | ✅ 符合 |

### 职责边界检查结论

- ✅ **无重复页面**：12个页面每个有唯一职责，不存在两个页面做同一件事
- ✅ **无职责混淆**：监测结果、异常行为线索、异常行为认定在三个不同页面承载（D02/D03分离）
- ✅ **无职责越界**：驾驶舱不展示原始记录、场景列表不展示具体结果
- ✅ **无走样问题**：页面名称与功能一致，未发现标题正确但功能偏离的情况

---

## 2. 实际业务对象关系

### 2.1 主业务链

```
风险监测场景 (MonitoringScenario)
  id: "R2-S10" | ruleStatus: RuleStatus | runStatus: RunStatus
      │ 1—N (scenarioId)
      ▼
风险监测结果 (MonitoringResult)
  id: "JR-20260802-0017" | scenarioId: "R2-S10" | entityId: "ENT-0001"
  judgement: Judgement | destination: Destination | associatedClueId?
      │ 0—1 (associatedClueId / primaryResultId)
      ▼
异常行为线索 (AbnormalBehaviorClue)
  id: "XS-20260802-0003" | primaryResultId: "JR-20260802-0017"
  stage: ClueStage | recognitionResult: RecognitionResult
  monitoringLevel: MonitoringLevel
      │ 内部承载（非独立对象）
      ▼
事实核实 → 异常行为认定 → 分类处置
  (verificationTasks[]) (recognition) (disposal)
```

### 2.2 类型名称、主键与外键

| 业务对象 | TypeScript类型 | 主键 | 外键/关联字段 | 代表Mock ID | 实际使用页面 |
| --- | --- | --- | --- | --- | --- |
| 风险监测场景 | `MonitoringScenario` | `id` | — | `R2-S10` | P02, D01, P01, P07, P08 |
| 风险监测结果 | `MonitoringResult` | `id` | `scenarioId`, `entityId`, `associatedClueId`, `ruleVersion`, `previousVersionId` | `JR-20260802-0017` | P03, D02, P01, D04 |
| 异常行为线索 | `AbnormalBehaviorClue` | `id` | `entityId`, `scenarioId`, `primaryResultId`, `associatedResultIds[]`, `relatedClueIds[]` | `XS-20260802-0003` | P04, D03, P01, D04 |
| 市场主体 | `MarketEntity` | `id` | `relatedEntityIds[]` | `ENT-0001` | P05, D04, P01 |
| 监测数据记录 | `MonitoringDataRecord` | `id` | `entityId`, `associatedResultIds[]`, `associatedClueIds[]`, `previousRecordId`, `nextRecordId` | `ORD-20260802-0001` | P06, D02, D03 |
| 数据问题 | `DataIssue` | `id` | `affectedScenarioIds[]`, `affectedResultIds[]`, `affectedClueIds[]` | `DQ-20260802-0001` | P07, P01, D01 |
| 正式规则 | `FormalRule` | `id` | `scenarioId` | `RL-R2S10-001` | P08, D02, D01 |
| 待核准口径 | `CandidateRule` | `id` | `scenarioId` | `CR-R2S03-001` | P08 |
| 比较参考 | `ComparisonReference` | `id` | `scenarioId`, `affectedDataIssueId` | `REF-R3S01-001` | P08 |
| 监管制度 | `RegulatoryDocument` | `id` | `scenarioIds[]`, `associatedRuleIds[]` | `REG-001` | P08 |
| 业务口径 | `BusinessTerm` | `id` | `scenarioIds[]` | `TERM-010` | P08 |
| 案例经验 | `CaseExperience` | `id` | `scenarioId` | `CASE-001` | P08 |
| 主体账号 | `EntityAccount` | `id` | `entityId` | `ACC-0001` | P06, D04 |
| 主体关系 | `EntityRelation` | `id` | `entityId`, `targetId` | `REL-001` | D04 |
| 主体材料 | `EntityMaterial` | `id` | `entityId` | `MAT-001` | D04 |
| 主体重要记录 | `EntityImportantRecord` | `id` | `entityId`, `relatedId` | `REC-001` | D04 |

### 2.3 主体→账号/人员/设备/网络/代理关系

```text
MarketEntity (ENT-0001)
  → EntityAccount (ACC-0001..0003)：交易账号、接口凭证、登录账号
  → EntityRelation (REL-001..018)：
      主体—人员、主体—代理机构、主体—设备、
      主体—网络地址、主体—其他主体
```

### 2.4 原始监测数据→结果→线索

```text
MonitoringDataRecord (ORD-20260802-0001..0012)
  → associatedResultIds[] → MonitoringResult (JR-20260802-0017)
  → associatedClueIds[] → AbnormalBehaviorClue (XS-20260802-0003)
  → RecordSupportRelation：说明"支持什么事实"
```

### 2.5 数据问题→受影响指标→受影响场景→受影响结果→受影响线索

```text
DataIssue (DQ-20260802-0001)
  → scenarioImpacts[] → affectedScenarioIds[] → MonitoringScenario (R3-S01)
  → resultImpacts[]    → affectedResultIds[]   → MonitoringResult
  → clueImpacts[]     → affectedClueIds[]     → AbnormalBehaviorClue
```

### 2.6 监管制度→正式规则→场景→结果

```text
RegulatoryDocument (REG-001)
  → clauses[].associatedRuleIds[] → FormalRule (RL-R2S10-001)
  → associatedRuleIds[] → FormalRule
      → scenarioId → MonitoringScenario (R2-S10)
          → results (via selectors)
```

### 关系完整性结论

- ✅ 所有外键引用均在自动化测试中验证有效（`business-invariants.test.ts`跨对象引用完整性）
- ✅ 所有Mock ID遵循稳定前缀约定（JR-/XS-/ENT-/DQ-/RL-/CR-/REF-/REG-/TERM-/CASE-/ACC-/ORD-/TRD-/REQ-）
- ✅ 主体组合场景不创建虚拟主体（R2-S03中主体甲、主体乙为两个独立MarketEntity）

---

## 3. 实际状态流转

### 3.1 场景规则状态

| 对象 | 状态 | 允许进入的下一状态 | 页面 | 是否符合设计 |
| --- | --- | --- | --- | --- |
| MonitoringScenario.ruleStatus | `已生效` | —（稳定状态） | P02, D01 | ✅ |
| MonitoringScenario.ruleStatus | `待核准` | `已生效` | P02, D01 | ✅ |
| MonitoringScenario.ruleStatus | `未启用` | `待核准`或`已生效` | P02, D01 | ✅ |

### 3.2 场景运行情况

| 对象 | 状态 | 允许进入的下一状态 | 页面 | 是否符合设计 |
| --- | --- | --- | --- | --- |
| MonitoringScenario.runStatus | `正常` | `部分受影响`, `暂不可监测` | P02, D01, P01 | ✅ |
| MonitoringScenario.runStatus | `部分受影响` | `正常`, `暂不可监测` | P02, D01, P01 | ✅ |
| MonitoringScenario.runStatus | `暂不可监测` | `部分受影响`, `正常` | P02, D01, P01 | ✅ |

### 3.3 结果判断

| 对象 | 状态 | 含义 | 页面 | 是否符合设计 |
| --- | --- | --- | --- | --- |
| MonitoringResult.judgement | `达到线索生成条件` | 已满足正式规则规定的线索生成条件 | P03, D02, P01 | ✅ |
| MonitoringResult.judgement | `关注结果` | 未达线索条件但值得观察 | P03, D02, P01 | ✅ |
| MonitoringResult.judgement | `留存结果` | 保留备查，无需继续办理 | P03, D02 | ✅ |
| MonitoringResult.judgement | `试算命中` | 仅试算结果使用 | P03, D02 | ✅ |

### 3.4 结果当前去向

| 对象 | 状态 | 含义 | 页面 | 是否符合设计 |
| --- | --- | --- | --- | --- |
| MonitoringResult.destination | `已生成异常行为线索` | 触发线索生成 | P03, D02 | ✅ |
| MonitoringResult.destination | `持续关注中` | 纳入跟踪观察 | P03, D02 | ✅ |
| MonitoringResult.destination | `待查看` | 尚未人工查看 | P03, D02 | ✅ |
| MonitoringResult.destination | `已查看并留存` | 已查看并确认留存 | P03, D02 | ✅ |
| MonitoringResult.destination | `试算无正式去向` | 仅试算结果 | P03, D02 | ✅ |
| MonitoringResult.destination | `数据修正后已更新` | 因数据修正形成新版本 | P03, D02 | ✅ |

### 3.5 线索办理阶段

| 对象 | 状态 | 允许进入的下一状态 | 页面 | 是否符合设计 |
| --- | --- | --- | --- | --- |
| AbnormalBehaviorClue.stage | `待核实` | `核实中` | P04, D03 | ✅ |
| AbnormalBehaviorClue.stage | `核实中` | `待认定` | P04, D03 | ✅ |
| AbnormalBehaviorClue.stage | `待认定` | `已认定待处置`, `已办结`（不认定） | P04, D03 | ✅ |
| AbnormalBehaviorClue.stage | `已认定待处置` | `处置中` | P04, D03 | ✅ |
| AbnormalBehaviorClue.stage | `处置中` | `已办结` | P04, D03 | ✅ |
| AbnormalBehaviorClue.stage | `已办结` | —（终态） | P04, D03 | ✅ |

### 3.6 监测等级或场景阶段

| 对象 | 状态 | 含义 | 页面 | 是否符合设计 |
| --- | --- | --- | --- | --- |
| AbnormalBehaviorClue.monitoringLevel | `一般` | 正式规则规定的一般等级 | P04, D03, P01 | ✅ |
| AbnormalBehaviorClue.monitoringLevel | `严重` | 正式规则规定的严重等级 | P04, D03, P01 | ✅ |
| AbnormalBehaviorClue.monitoringLevel | `首次发现` | R2-S03等场景阶段 | P04, D03 | ✅ |
| AbnormalBehaviorClue.monitoringLevel | `重复发生` | R2-S03等场景阶段 | P04, D03 | ✅ |
| AbnormalBehaviorClue.monitoringLevel | `待专业影响核查` | R3-S07等场景阶段 | P04, D03 | ✅ |
| AbnormalBehaviorClue.monitoringLevel | `提示函后再次发生` | 场景阶段 | P04, D03 | ✅ |
| AbnormalBehaviorClue.monitoringLevel | `无` | 场景不设置等级 | P04, D03 | ✅ |

### 3.7 异常行为认定结果

| 对象 | 状态 | 允许的下一状态 | 页面 | 是否符合设计 |
| --- | --- | --- | --- | --- |
| AbnormalBehaviorClue.recognitionResult | `尚未认定` | `认定为异常行为`, `不认定为异常行为`, `暂无法认定` | P04, D03 | ✅ |
| AbnormalBehaviorClue.recognitionResult | `认定为异常行为` | —（进入分类处置） | P04, D03 | ✅ |
| AbnormalBehaviorClue.recognitionResult | `不认定为异常行为` | —（进入办结归档） | P04, D03 | ✅ |
| AbnormalBehaviorClue.recognitionResult | `暂无法认定` | 任何三种（附带下一步动作） | P04, D03 | ✅ |

### 3.8 数据问题处理状态

| 对象 | 状态 | 允许进入的下一状态 | 页面 | 是否符合设计 |
| --- | --- | --- | --- | --- |
| DataIssue.status | `待处理` | `处理中` | P07 | ✅ |
| DataIssue.status | `处理中` | `待确认影响`, `已恢复待重算` | P07 | ✅ |
| DataIssue.status | `待确认影响` | `处理中`, `已恢复待重算` | P07 | ✅ |
| DataIssue.status | `已恢复待重算` | `重算中` | P07 | ✅ |
| DataIssue.status | `重算中` | `待业务复核` | P07 | ✅ |
| DataIssue.status | `待业务复核` | `已完成` | P07 | ✅ |
| DataIssue.status | `已完成` | —（进入历史问题） | P07 | ✅ |

### 3.9 规则版本状态

| 对象 | 状态 | 含义 | 页面 | 是否符合设计 |
| --- | --- | --- | --- | --- |
| FormalRule.status | `已生效` | 当前正式使用 | P08 | ✅ |
| FormalRule.status | `即将生效` | 已批准未到期 | P08 | ✅ |
| FormalRule.status | `即将失效` | 已确定终止日期 | P08 | ✅ |
| FormalRule.status | `已被替代` | 新版本替代，历史可追溯 | P08 | ✅ |
| FormalRule.status | `已停止使用` | 不再参与监测 | P08 | ✅ |

### 状态设计检查结论

- ✅ 代码中的状态枚举全部来自设计文档，未自行创造
- ✅ 试算结果与正式结果状态隔离（通过`resultNature`字段和独立选择器集合）
- ✅ `暂无法认定`必须附带`nextStep`（已通过测试验证）
- ✅ 不认定异常后不进入分类处置（通过`getCluePhaseStatuses`实现）
- ✅ 数据恢复→重算→业务复核三阶段通过`getIssueCompletionChecklist`强制

---

## 4. 偏差清单

### A. 业务逻辑偏差

**无业务逻辑偏差发现。** 核心业务不变量全部通过自动化测试验证：

- 风险监测结果 ≠ 异常行为线索（独立对象、独立页面）
- 异常行为线索 ≠ 已认定异常行为（独立字段、独立阶段）
- 监测等级是线索属性，非独立对象（`monitoringLevel`字段在`AbnormalBehaviorClue`内）
- 正式结果与试算结果分开（`resultNature`字段，独立数据集合）
- 关键数据不足形成数据问题（`R3-S01暂不可监测`，不显示"未发现异常"）
- 同一事实跨场景只确定一条主承办线索（`primaryResultId`唯一性约束）
- 比较参考不替代正式规则（固定提示文案+测试验证）
- 禁止概念全部通过扫描（无"综合风险分"、"高风险主体"、"违规概率"等）

### B. 页面职责偏差

**无页面职责偏差发现。** 12个页面均符合设计规格：

- 每个页面承担唯一、明确的业务职责
- 不存在重复页面或重复业务对象
- 不存在页面承担不属于自己的职责
- 不存在页面名称正确但功能走样的情况

### C. 状态表达偏差

**无状态表达偏差发现。** 所有状态枚举值、中文标签、状态流转逻辑均忠实于设计文档。状态字段独立性已通过测试验证（监测等级、办理阶段、认定结果相互独立）。

### D. 跳转和上下文偏差

**无跳转偏差发现。** URL参数传递、筛选保留、返回源上下文均通过测试验证：
- `buildListQuery`/`parseListParams`保证了往返一致性
- 从详情返回列表时保留筛选参数（通过`ContextBackLink`组件）
- 从不同入口进入时自动带入对应筛选条件（`?resultId=`, `?clueId=`, `?scenarioId=`等）

### E. 文案理解偏差

**发现2项文案理解偏差，建议修复：**

**E-1. P02页面列表中"待核准"场景的试算结果展示**

- 当前实现：待核准场景在列表中展示`recentResultCount`，该数字包含了试算结果数量
- 文档要求：P02 §8要求"待核准场景可以展示试算情况，但不能把试算命中表述为正式异常行为线索"
- 是否影响用户理解：可能。如果列表只显示数字不说明性质，用户可能误认为试算结果=正式结果
- 是否必须在风格设计前修复：是
- 推荐最小修改范围：在P02场景列表的"近期监测结果"列中对`ruleStatus='待核准'`的场景增加"（试算）"标注

**E-2. P03试算结果页签的默认提示**

- 当前实现：试算页签顶部有固定提示说明"不生成正式异常行为线索"
- 文档要求：P03 §9.2明确要求"试算结果列表不得显示正式线索编号、正式预警等级、正式处置状态"
- 是否影响用户理解：否（已通过代码和SSR验证未显示这些字段）
- 是否必须在风格设计前修复：否
- 状态：已符合，无需修复

### F. 纯视觉复杂度问题

**发现以下纯视觉问题，建议在风格阶段处理：**

| 编号 | 问题 | 影响 | 建议 |
| --- | --- | --- | --- |
| F-1 | P01驾驶舱信息密度高，第一屏承载模块多 | 用户反馈"信息过多不易理解" | 风格阶段优化信息层级 |
| F-2 | D03线索详情长页面，五个阶段区域同时可见 | 新用户可能不知道从哪里开始 | 风格阶段优化页内导航与折叠 |
| F-3 | P08六个页签+每个页签有详情展开，认知负担高 | 首次进入可能困惑 | 风格阶段增强页签的视觉引导 |
| F-4 | D04六个页签+主体概览头部，多重信息层级 | 导航结构较深 | 风格阶段优化，不改变页签结构 |
| F-5 | 部分页面表格列较多（P03/P04/P05均有6-10列） | 1280px下可能需要横向滚动 | 风格阶段考虑列优先级与响应式 |
| F-6 | 状态标签颜色种类较多（四级状态色×多对象状态） | 颜色含义可能混淆 | 风格阶段统一色板与辅助图标 |

**以上F类问题均不升级为业务重构。** 建议在统一视觉风格阶段通过信息层级调整、折叠面板、页内导航和色彩系统统一处理。

---

## 5. 是否符合0.3架构结论

### 5.1 忠实度评估

| 评估维度 | 结论 | 证据 |
| --- | --- | --- |
| 业务主线 | **忠实** | 场景→结果→线索→核实→认定→处置 完整实现 |
| 核心业务对象（7个） | **忠实** | MonitoringScenario, MonitoringResult, AbnormalBehaviorClue, MarketEntity, FormalRule, MonitoringDataRecord, DataIssue全部实现 |
| 非独立对象设计 | **忠实** | 监测等级作为线索属性、认定作为线索阶段记录、处置作为线索阶段记录、持续关注作为结果跟踪 |
| 业务不变量（8条） | **忠实** | 全部通过自动化测试验证 |
| 状态体系 | **忠实** | 所有枚举值、状态流转、状态隔离均符合设计 |
| 页面职责（12页） | **忠实** | 每页职责唯一、清晰、无越界 |
| 导航结构 | **忠实** | 总体情况→监测分析→线索办理→综合查询 四级分组 |
| 统计口径 | **忠实** | 驾驶舱数字全部来自选择器计算，试算不计入正式统计 |
| 禁止概念 | **忠实** | 扫描通过，未出现任何禁止术语 |

### 5.2 总体结论

**实际建成代码忠实于0.3产品架构和12份页面设计稿。** 未发现业务逻辑偏差、页面职责偏差、状态表达偏差或跳转上下文偏差。发现的2项文案偏差均为展示层面的细微调整，不影响业务正确性。

**可以在视觉风格阶段前修复的问题：1项**（E-1：P02待核准场景试算结果标注）

**建议在风格阶段处理的问题：6项**（F-1至F-6：纯视觉复杂度问题）

---

## 6. 架构核验方法说明

本报告基于以下来源：

1. **代码静态分析**：完整读取 `src/domains/types.ts`（全部类型定义）、`src/mocks/selectors.ts`（全部选择器）、`src/config/`（导航/页面定义/筛选选项）、`src/lib/`（业务工具函数）
2. **自动化测试验证**：7个测试文件159项测试，覆盖业务不变量、核心业务链、实体关系链、统计一致性、禁止概念扫描
3. **页面规格对比**：逐一对照12份页面设计稿与实际路由和组件职责
4. **产品架构对比**：逐一对照0.3架构中的业务对象、状态、流程和约束

**未进行的内容**（按任务要求明确标注）：

- 未进行真实浏览器点击验收（环境限制，将在§四中生成操作步骤并标记"待人工执行"）
- 未重新设计架构（严格遵守"不重新设计产品架构"原则）
- 未增加新页面或业务对象
