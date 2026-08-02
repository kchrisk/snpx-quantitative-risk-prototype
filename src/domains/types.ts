// ============================================================
// Domain Types — Shaanxi Electricity Market Risk Monitoring
// ============================================================

// ---- Enums / Union Types ----

export type RuleStatus = '已生效' | '待核准' | '未启用'

export type RunStatus = '正常' | '部分受影响' | '暂不可监测'

export type ResultNature = '正式结果' | '试算结果'

export type Judgement =
  | '达到线索生成条件'
  | '关注结果'
  | '留存结果'
  | '试算命中'

export type Destination =
  | '已生成异常行为线索'
  | '持续关注中'
  | '待查看'
  | '已查看并留存'
  | '试算无正式去向'
  | '数据修正后已更新'

export type ClueStage =
  | '待核实'
  | '核实中'
  | '待认定'
  | '已认定待处置'
  | '处置中'
  | '已办结'

export type RecognitionResult =
  | '认定为异常行为'
  | '不认定为异常行为'
  | '暂无法认定'
  | '尚未认定'

export type MonitoringLevel =
  | '一般'
  | '严重'
  | '首次发现'
  | '重复发生'
  | '待专业影响核查'
  | '提示函后再次发生'
  | '无'

export type ClueSource = '系统监测' | '投诉举报' | '监管转办' | '其他正式来源'

export type DataIssueType =
  | '数据缺失'
  | '数据延迟'
  | '数据不完整'
  | '数据冲突'
  | '关系未关联'
  | '计算失败'
  | '规则运行异常'
  | '数据修正'

export type ImpactLevel = '部分受影响' | '暂不可监测' | '待确认影响'

export type IssueStatus =
  | '待处理'
  | '处理中'
  | '待确认影响'
  | '已恢复待重算'
  | '重算中'
  | '待业务复核'
  | '已完成'

export type EntityType =
  | '发电企业'
  | '售电公司'
  | '电力用户'
  | '新型经营主体'
  | '聚合商'
  | '储能主体'
  | '独立辅助服务主体'
  | '技术服务主体'
  | '其他'

export type MarketParticipationStatus = '正常参与' | '暂停' | '退出'

export type EntityRelationStatus =
  | '已确认'
  | '已备案'
  | '待核实'
  | '已失效'
  | '存在争议'

export type DataStatus = '数据完整' | '部分数据受影响' | '关键数据缺失'

export type RiskDomain =
  | '交易申报与达成'
  | '成交与出清'
  | '技术访问与系统安全'
  | '主体身份与网络关联'
  | '其他'

// ---- Core Domain Objects ----

export interface MonitoringScenario {
  id: string
  name: string
  riskDomain: RiskDomain
  monitorTarget: string
  ruleStatus: RuleStatus
  runStatus: RunStatus
  description: string
  applicableScope: string
  dataUpdateTime: string
  recentResultCount: number
  activeClueCount: number
}

export interface MonitoringResult {
  id: string
  scenarioId: string
  scenarioName: string
  resultNature: ResultNature
  formationTime: string
  monitorObject: string
  monitorObjectType: string
  entityId?: string
  factSummary: string
  keyFacts: Record<string, string>
  judgement: Judgement
  destination: Destination
  dataStatus: DataStatus
  associatedClueId?: string
  ruleVersion: string
  scenarioVersion: string
  version: number
  previousVersionId?: string
  evidenceIds: string[]
  /** 场景专属行为解释数据，用于 D02 结果详情按场景渲染（事件序列/主体对比/持续趋势/访问安全） */
  behaviorData?: ScenarioBehaviorData
  /** 试算结果专用：使用的候选规则/试算参数说明 */
  trialMeta?: { ruleId: string; trialVersion: string; parameterNote: string }
}

/**
 * 场景专属行为数据：仅用于解释 D02 中“行为过程”区域。
 * 只描述监测事实，不包含风险评分、认定结论或处置意见。
 */
export type ScenarioBehaviorData =
  | {
      kind: '事件序列'
      /** 申报/修改/撤回/重新申报 等操作按时间排序 */
      timeline: { time: string; event: string; detail?: string }[]
      /** 关门时间位置，用于说明事件相对关门的先后 */
      closingTime?: string
      /** 是否可形成趋势图（如价格随时间变化） */
      priceSeries?: { time: string; price: number; unit: string }[]
    }
  | {
      kind: '主体对比'
      leftLabel: string
      rightLabel: string
      /** 十段报价等分段的并排对比 */
      segments: { seg: string; left: string; right: string; diff: string }[]
      timeDiff?: string
      quantityDiff?: string
      /** 已备案代理或关联关系说明 */
      relation?: string
    }
  | {
      kind: '持续趋势'
      series: { date: string; subject: number; market: number }[]
      unit: string
      direction: string
      deviation: string
    }
  | {
      kind: '访问安全'
      accessTimeline: { time: string; event: string; detail?: string }[]
      frequency: string
      unauthorizedCount: number
      taskMatch: string
      tempProtection: string[]
    }

export interface AbnormalBehaviorClue {
  id: string
  formationTime: string
  source: ClueSource
  entityId: string
  entityName: string
  scenarioId: string
  scenarioName: string
  factSummary: string
  monitoringLevel: MonitoringLevel
  stage: ClueStage
  recognitionResult: RecognitionResult
  assignee: string
  deadline: string
  deadlineStatus: '正常' | '临期' | '已超期'
  latestProgress: string
  currentTask: string
  associatedResultIds: string[]
  primaryResultId: string
  relatedClueIds: string[]
  sourceMaterialRef?: string
  regulatoryTransferInfo?: string
  /** 已掌握的主要事实（结构化，用于 D03 事实与证据区） */
  facts?: { item: string; detail: string; evidence: string; status: string }[]
  /** 事实核实问题列表（用于 D03 核实进展与认定前检查） */
  verificationTasks?: {
    question: string
    assignee: string
    status: '未开始' | '核实中' | '已完成' | '等待材料'
    conclusion: string
    evidenceRef?: string
    nextStep?: string
  }[]
  /** 主体说明摘要 */
  entityStatement?: string
  /** 全过程记录时间线 */
  timeline?: { time: string; event: string }[]
  /** 认定记录（仅已进入认定的线索展示） */
  recognition?: { result: RecognitionResult; basis: string; personnel: string; date: string }
  /** 分类处置记录（仅认定为异常行为后展示） */
  disposal?: { measures: string[]; execution: string; status: string }
  /** 临时系统保护措施（与正式处置分开，主要用于 R6-S05 等访问类场景） */
  tempProtection?: { measures: string[]; note: string; reason: string; startTime: string }
  /** 来源数据更新提示（不自动关闭线索、不自动修改认定） */
  dataUpdateNotice?: { text: string; reVerifyFacts: string[] }
}

export type ClueProgressPhase =
  | '线索形成'
  | '事实核实'
  | '异常行为认定'
  | '分类处置'
  | '办结归档'

export type CluePhaseStatus = '已完成' | '进行中' | '未开始' | '不适用'

export interface MarketEntity {
  id: string
  name: string
  type: EntityType
  registrationNumber: string
  creditCode: string
  region: string
  marketStatus: MarketParticipationStatus
  registrationDate: string
  infoUpdateTime: string
  contactPerson?: string
  contactInfo?: string
  markets: string[]
  recentActivitySummary: string
  recentResultCount: number
  involvedScenarioCount: number
  activeClueCount: number
  historicalClueCount: number
  dataStatus: DataStatus
  behaviorChangeSummary?: string
}

export interface MonitoringDataRecord {
  id: string
  category: '主体与账号' | '交易申报' | '成交与出清' | '系统访问' | '市场运行参考'
  operationTime: string
  entityId: string
  entityName: string
  operationType: string
  detailSummary: string
  businessStatus: string
  dataQuality: string
  sourceSystem: string
  syncTime: string
  version: number
  associatedResultIds: string[]
  associatedClueIds: string[]
  previousRecordId?: string
  nextRecordId?: string
  rawFields: Record<string, string>
}

export interface DataIssue {
  id: string
  discoveryTime: string
  summary: string
  type: DataIssueType
  impactLevel: ImpactLevel
  status: IssueStatus
  affectedScenarioIds: string[]
  affectedResultIds: string[]
  affectedClueIds: string[]
  assignee: string
  latestProgress: string
  startTime: string
  endTime?: string
  affectedEntityCount: number
  affectedTradeActivity?: string
  impactDescription: string
  noImpactDescription: string
  processingHistory: { time: string; action: string; result: string }[]
}

export interface FormalRule {
  id: string
  name: string
  scenarioId: string
  purpose:
    | '形成风险监测结果'
    | '生成异常行为线索'
    | '确定监测等级'
    | '确定场景阶段'
    | '分类处置参考'
    | '业务范围判断'
  version: string
  effectiveDate: string
  status: '已生效' | '即将生效' | '即将失效' | '已被替代' | '已停止使用'
  sourceBasis: string
  applicability: string
  conditions: { item: string; requirement: string }[]
  exclusionScenarios: string[]
  resultDescription: string
}

export interface CandidateRule {
  id: string
  name: string
  scenarioId: string
  stage:
    | '业务设计'
    | '数据核实'
    | '历史试算'
    | '业务评审'
    | '审批中'
    | '已批准待生效'
  trialVersion: string
  pendingIssues: string
  lastUpdated: string
  purpose: string
  candidateThreshold?: string
  trialResults?: { period: string; resultCount: number; entityCount: number }
}

export interface ComparisonReference {
  id: string
  name: string
  scenarioId: string
  compareType:
    | '主体自身历史'
    | '同类主体'
    | '同场市场'
    | '正常时段'
    | '市场整体背景'
  timeRange: string
  primaryUse: string
  status: '可用' | '部分数据受影响' | '暂不可用' | '正在更新' | '已停止使用'
  dataUpdateTime: string
  description: string
}

export interface RegulatoryDocument {
  id: string
  name: string
  level: string
  issuingBody: string
  issueDate: string
  status: '现行有效' | '已修订' | '已废止' | '尚未生效' | '征求意见稿'
  scenarioIds: string[]
  associatedRuleIds: string[]
  content?: string
}

export interface BusinessTerm {
  id: string
  name: string
  shortDefinition: string
  detailedExplanation: string
  usedInPages: string
  scenarioIds: string[]
  notToBeConfusedWith: string
  source: string
  version: string
}

export interface CaseExperience {
  id: string
  name: string
  scenarioId: string
  factSummary: string
  recognitionResult: RecognitionResult
  disposalResult: string
  closeTime: string
  referenceValue: string
  background: string
  keyEvidence: string
  applicableExperience: string
  notDirectlyApplicable: string
}

// ---- Page-specific Aggregations (P01 Dashboard) ----

export interface DashboardStats {
  newFormalResults: number
  newFormalResultsChange: number
  newClues: number
  newCluesSystem: number
  newCluesOther: number
  activeClues: number
  pendingVerify: number
  verifying: number
  nearingDeadline: number
  overdue: number
  involvedEntities: number
  entitiesWithActiveClues: number
  entitiesWithMultiScenarios: number
  dataUpdateTime: string
  scenarioRunSummary: { total: number; normal: number; affected: number; unmonitorable: number }
}
