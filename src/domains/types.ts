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
  /** 主体名称变更历史（主体ID保持稳定，不因名称变化拆分画像） */
  nameHistory?: EntityNameHistory[]
  /** 关联其他主体ID（用于 D04 关联关系页签与其他主体详情跳转） */
  relatedEntityIds?: string[]
  /** 数据状态补充说明：缺少什么、影响什么、不影响什么 */
  importantDataNote?: string
  /** 法定代表人或负责人 */
  legalRepresentative?: string
  /** 市场参与状态生效时间（用于暂停/退出展示） */
  marketStatusEffectiveTime?: string
}

export interface MonitoringDataRecord {
  id: string
  category: '主体与账号' | '交易申报' | '成交与出清' | '系统访问' | '市场运行参考'
  operationTime: string
  entityId: string
  entityName: string
  operationType: string
  detailSummary: string
  /** 业务状态（已提交、已撤回、出清完成等），与数据质量状态分离 */
  businessStatus: string
  /** 数据质量状态（完整、部分字段缺失、已修正等），与业务状态分离 */
  dataQuality: string
  sourceSystem: string
  syncTime: string
  version: number
  associatedResultIds: string[]
  associatedClueIds: string[]
  previousRecordId?: string
  nextRecordId?: string
  rawFields: Record<string, string>
  // ---- 深化字段（P06 列表/详情）----
  /** 操作账号或凭证（交易申报/系统访问） */
  operationAccount?: string
  /** 所属交易活动（如 日前交易、中长期交易） */
  tradeActivity?: string
  direction?: '买入' | '卖出' | '—'
  /** 结构化展示值，列表优先使用（价格/电量/时段） */
  price?: string
  quantity?: string
  timeSlot?: string
  /** 交易对手主体名称（成交与出清） */
  counterpartyName?: string
  /** 数据版本历史：保留旧版本，只有一个当前版本 */
  versions?: DataVersionRecord[]
  /** 记录与结果/线索的支持关系（说明该记录支持什么监测事实或核实结论） */
  recordRelations?: RecordSupportRelation[]
  /** 技术来源信息，默认折叠展示 */
  technicalInfo?: Record<string, string>
  /** 敏感字段名列表（脱敏演示） */
  maskedFields?: string[]
}

export interface DataVersionRecord {
  version: number
  syncTime: string
  sourceSystem: string
  changedFields: Record<string, string>
  correctionReason?: string
  correctionSource?: string
  isCurrent: boolean
}

export interface RecordSupportRelation {
  resultId?: string
  clueId?: string
  /** 该记录支持的具体监测事实或核实结论，如“第3次有效撤回” */
  supports: string
}

export type ResultImpactType =
  | '尚未形成结果'
  | '已形成但辅助说明变化'
  | '关键数值变化，需要生成新版本'
  | '判断结果变化'
  | '已生成线索，需要重新核实'

export interface IssueScenarioImpact {
  scenarioId: string
  /** 该场景受影响的判断 */
  affectedJudgement: string
  /** 该场景仍可完成的判断 */
  stillAvailable: string
}

export interface IssueResultImpact {
  resultId: string
  impactType: ResultImpactType
  originalJudgement?: string
  currentImpact: string
  hasRecalculated: boolean
  recalculatedJudgement?: string
  needsBusinessReview: boolean
}

export interface IssueClueImpact {
  clueId: string
  affectedFacts: string
  impactLevel: '部分受影响' | '待确认影响'
  /** 是否需要暂停当前判断 */
  needsPause: boolean
  /** 是否需要补充核实 */
  needsReverify: boolean
  processingStatus: string
}

export interface IssueRecovery {
  dataRestored: boolean
  recalcDone: boolean
  businessReviewDone: boolean
  restoreTime?: string
  recalcTime?: string
  reviewTime?: string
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
  /** 数据分类（P07 筛选：数据主题/来源分类） */
  dataCategory?: string
  /** 尚未形成的（待形成）结果数量，区别于“待重算”结果 */
  pendingResultCount?: number
  /** 受影响场景逐项说明 */
  scenarioImpacts?: IssueScenarioImpact[]
  /** 受影响结果逐项说明（含重算前后对比） */
  resultImpacts?: IssueResultImpact[]
  /** 受影响线索逐项说明 */
  clueImpacts?: IssueClueImpact[]
  /** 恢复、重算与业务复核状态 */
  recovery?: IssueRecovery
  /** 技术信息（P07 折叠区展示） */
  technicalInfo?: Record<string, string>
  /** 预计或要求完成时间 */
  expectedResolutionTime?: string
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
  /** 条件组合关系（同时满足 / 任一满足 / 加权累计） */
  conditionsRelation?: string
  /** 规则完整公式或技术表达（P08 折叠区展示） */
  formula?: string
  /** 办理中需要进一步核实的合理情形（区别于规则明确排除情形） */
  verificationReasonableScenarios?: string[]
  /** 规则版本记录（用于 D02→P08 历史版本追溯） */
  versionHistory?: { version: string; effectiveDate: string; status: string; majorChange: string }[]
  /** 来源制度条款定位 */
  clauseRefs?: { documentId: string; clauseId?: string; clauseTitle: string }[]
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
  /** 使用限制说明（固定提示“不能替代正式规则”之外的具体限制） */
  useLimitation?: string
  /** 是否影响正式规则判断 */
  affectsFormalJudgement?: string
  /** 是否只影响解释和排序 */
  affectsExplanationOnly?: string
  /** 关联数据问题（跳转 P07） */
  affectedDataIssueId?: string
}

/** 制度具体条款（P08 监管制度：制度原文 / 业务理解 / 系统承接方式） */
export interface RegulatoryClause {
  id: string
  title: string
  originalText: string
  businessUnderstanding?: string
  systemImplementation?: string
  associatedRuleIds?: string[]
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
  /** 业务理解（与制度原文分开，不能替代原文） */
  businessUnderstanding?: string
  /** 系统承接方式 */
  systemImplementation?: string
  /** 具体条款（支持“制度 → 具体条款 → 关联正式规则 → 关联场景”） */
  clauses?: RegulatoryClause[]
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

// ---- Entity Deepening (P05 / D04 / P06) ----

/** 主体关系类型（D04 关联关系页签的组织维度） */
export type EntityRelationKind =
  | '主体—账号'
  | '主体—人员'
  | '主体—代理机构'
  | '主体—交易单元'
  | '主体—资源单元'
  | '主体—设备'
  | '主体—网络地址'
  | '主体—其他主体'

export interface EntityNameHistory {
  name: string
  changeTime: string
  reason?: string
}

/** 主体账号或接口凭证（P06 主体与账号页签 / D04 关联关系） */
export interface EntityAccount {
  id: string
  entityId: string
  entityName: string
  accountCode: string
  accountType: '交易账号' | '接口凭证' | '登录账号'
  operatorName: string
  agencyName?: string
  status: '有效' | '停用' | '注销' | '待核实'
  relationStatus: EntityRelationStatus
  effectiveTime: string
  expiryTime?: string
  sourceSystem: string
  permissionScope: string
  authorizedTasks: string[]
  maskedCredential?: string
  relatedDeviceIds: string[]
  relatedIpAddresses: string[]
}

/** 统一主体关系（覆盖主体—人员/代理/单元/设备/网络/其他主体，账号另有 EntityAccount） */
export interface EntityRelation {
  id: string
  entityId: string
  kind: EntityRelationKind
  targetId: string
  targetName: string
  status: EntityRelationStatus
  source: string
  effectiveTime: string
  expiryTime?: string
  /** 备案情况：已备案 / 未备案 / 备案中 */
  filingStatus: string
  associatedResultIds: string[]
  needsVerification: boolean
  note?: string
  /** 主体间关系专用：是否已确认代理或控制关系 */
  relationshipConfirmed?: boolean
}

/** 主体资料（D04 资料与记录页签） */
export interface EntityMaterial {
  id: string
  entityId: string
  fileName: string
  materialType: '注册材料' | '市场准入材料' | '代理和授权材料' | '账号备案材料' | '历史变更材料'
  source: string
  effectiveTime: string
  expiryTime?: string
  isCurrentValid: boolean
  uploadTime: string
  version: number
  note?: string
}

/** 主体重要记录（D04 资料与记录页签） */
export interface EntityImportantRecord {
  id: string
  entityId: string
  time: string
  recordType:
    | '注册信息变化'
    | '市场参与状态变化'
    | '账号变化'
    | '代理关系变化'
    | '重要数据修正'
    | '风险监测结果形成'
    | '异常行为线索形成'
    | '异常行为线索办结'
  summary: string
  relatedId?: string
}

/** 主体画像聚合：由选择器从结果/线索/记录/关系实时计算 */
export interface EntityProfile {
  entityId: string
  /** 近7天参与交易活动次数（由申报/成交记录计算） */
  recentTradeActivityCount: number
  lastTradeTime?: string
  lastSubmissionTime?: string
  lastTradeResultTime?: string
  lastSystemAccessTime?: string
  activeAccountCount: number
  relationCount: number
  relatedEntityCount: number
  /** 在办线索：是否存在超期 / 临期 */
  overdueClueCount: number
  nearingDeadlineClueCount: number
  /** 近7天/近30天正式结果（试算不计入） */
  formalResult7d: number
  formalResult30d: number
  /** 达到线索生成条件 / 关注结果 */
  reachConditionCount: number
  followUpCount: number
  /** 持续性、重复性、跨场景事实摘要（来自已有结果聚合，不新建结果） */
  persistenceFacts: string[]
  /** 当前最重要事项（按优先级只取一项） */
  topAttention?: { type: string; text: string; linkHref?: string }
  /** 最近一次行为变化摘要 */
  behaviorChanges: string[]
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
