import type {
  DataIssue,
  MonitoringResult,
  FormalRule,
  CandidateRule,
  ComparisonReference,
  RegulatoryDocument,
  BusinessTerm,
  CaseExperience,
  AbnormalBehaviorClue,
  ClueStage,
  RiskDomain,
} from '@/domains/types'
import type { TimeRange } from '@/config/filter-options'
import { dataIssues } from './fixtures/data-issues'
import { results } from './fixtures/results'
import { clues } from './fixtures/clues'
import { scenarios } from './fixtures/scenarios'
import { formalRules, candidateRules, comparisonRefs } from './fixtures/rules'
import { regulatoryDocuments, businessTerms, caseExperiences } from './fixtures/knowledge'
import {
  getScenarioById,
  getResultById,
  getClueById,
  getEntityDerivedStats,
  getEntitiesByFilter,
  sortEntitiesByPriority,
  sortCluesByUrgency,
  type EntityListFilter,
} from './selectors'
import { getTimeRangeBounds, RISK_DOMAINS } from '@/config/filter-options'

// ============================================================
// P07 数据运行监测 — 深化选择器
// 所有统计来自 dataIssues fixture 与场景/结果/线索关联，
// 不包含页面硬编码。同一根因多场景只建立一项主问题。
// ============================================================

export interface DataIssueQuery {
  tab?: 'current' | 'history'
  type?: string
  impactLevel?: string
  status?: string
  affectedScenarioId?: string
  affectsClue?: '1' | '0'
  owner?: string
  dataCategory?: string
  dateFrom?: string
  dateTo?: string
  keyword?: string
  timeRange?: TimeRange
}

/** 当前问题：尚未完成业务影响处理（status !== 已完成） */
export function getCurrentDataIssues(filter?: DataIssueQuery): DataIssue[] {
  const list = dataIssues.filter(d => d.status !== '已完成')
  return applyIssueFilter(list, filter)
}

/** 历史问题：必须完成 恢复→影响确认→重算→线索检查→业务复核 后才进入 */
export function getHistoricalDataIssues(filter?: DataIssueQuery): DataIssue[] {
  const list = dataIssues.filter(d => d.status === '已完成')
  return applyIssueFilter(list, filter)
}

function applyIssueFilter(list: DataIssue[], filter?: DataIssueQuery): DataIssue[] {
  let out = [...list]
  if (!filter) return out
  if (filter.type) out = out.filter(d => d.type === filter.type)
  if (filter.impactLevel) out = out.filter(d => d.impactLevel === filter.impactLevel)
  if (filter.status) out = out.filter(d => d.status === filter.status)
  if (filter.affectedScenarioId) out = out.filter(d => d.affectedScenarioIds.includes(filter.affectedScenarioId!))
  if (filter.dataCategory) out = out.filter(d => d.dataCategory === filter.dataCategory)
  if (filter.owner) out = out.filter(d => d.assignee.includes(filter.owner!))
  if (filter.affectsClue === '1') out = out.filter(d => d.affectedClueIds.length > 0)
  if (filter.affectsClue === '0') out = out.filter(d => d.affectedClueIds.length === 0)
  if (filter.dateFrom) out = out.filter(d => d.discoveryTime >= filter.dateFrom!)
  if (filter.dateTo) out = out.filter(d => d.discoveryTime <= filter.dateTo!)
  if (filter.keyword) {
    const q = filter.keyword.toLowerCase()
    out = out.filter(d => {
      const scenarioNames = d.affectedScenarioIds
        .map(id => getScenarioById(id)?.name ?? id)
        .join('')
      const affectedIds = [...d.affectedResultIds, ...d.affectedClueIds].join('')
      return (
        d.id.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q) ||
        d.type.toLowerCase().includes(q) ||
        (d.affectedTradeActivity ?? '').toLowerCase().includes(q) ||
        (d.dataCategory ?? '').toLowerCase().includes(q) ||
        scenarioNames.toLowerCase().includes(q) ||
        affectedIds.toLowerCase().includes(q)
      )
    })
  }
  return out
}

/** P07 顶部统计：只反映数据与运行影响，不与市场风险或异常行为统计混合 */
export function getDataIssueStats(filter?: DataIssueQuery) {
  const current = getCurrentDataIssues(filter)

  const affectedScenarioIds = new Set<string>()
  const unmonitorableScenarios = new Set<string>()
  const partialScenarios = new Set<string>()
  for (const d of current) {
    for (const sid of d.affectedScenarioIds) {
      affectedScenarioIds.add(sid)
      const s = getScenarioById(sid)
      if (s?.runStatus === '暂不可监测') unmonitorableScenarios.add(sid)
      if (s?.runStatus === '部分受影响') partialScenarios.add(sid)
    }
  }

  // 待重算结果：受影响且尚未完成重算的结果（排除“尚未形成结果”的待形成数）
  let pendingRecalc = 0
  for (const d of current) {
    if (d.resultImpacts) {
      pendingRecalc += d.resultImpacts.filter(ri => !ri.hasRecalculated).length
    } else if (d.recovery?.recalcDone) {
      // 已重算
    } else {
      pendingRecalc += d.affectedResultIds.length
    }
  }

  // 待重新核实线索：受影响且在办/待重新核实的线索
  const pendingReverifyClues = new Set<string>()
  for (const d of current) {
    for (const cid of d.affectedClueIds) {
      const c = getClueById(cid)
      if (c && c.stage !== '已办结') pendingReverifyClues.add(cid)
    }
  }

  const todayNew = current.filter(d => d.discoveryTime.startsWith('2026-08-02')).length

  return {
    currentTotal: current.length,
    affectedScenarioCount: affectedScenarioIds.size,
    partialScenarioCount: partialScenarios.size,
    unmonitorableScenarioCount: unmonitorableScenarios.size,
    pendingRecalcResultCount: pendingRecalc,
    pendingReverifyClueCount: pendingReverifyClues.size,
    todayNewCount: todayNew,
  }
}

/** P07 默认排序：业务影响优先，不得按技术错误代码或报错数量排序 */
export function sortDataIssuesByBusinessImpact(list: DataIssue[]): DataIssue[] {
  const activeClueIds = new Set(clues.filter(c => c.stage !== '已办结').map(c => c.id))
  const REF = '2026-08-02T18:10:00+08:00'
  const score = (d: DataIssue): number => {
    const affectsActiveClue = d.affectedClueIds.some(id => activeClueIds.has(id))
    if (affectsActiveClue) return 0
    if (d.impactLevel === '暂不可监测') return 1
    if ((d.resultImpacts?.length ?? 0) > 0 || d.affectedResultIds.length > 0) return 2
    if (d.impactLevel === '部分受影响') return 3
    return 4
  }
  return [...list].sort((a, b) => {
    const sa = score(a)
    const sb = score(b)
    if (sa !== sb) return sa - sb
    const aPastDue = a.expectedResolutionTime && a.expectedResolutionTime <= REF ? 0 : 1
    const bPastDue = b.expectedResolutionTime && b.expectedResolutionTime <= REF ? 0 : 1
    if (aPastDue !== bPastDue) return aPastDue - bPastDue
    return b.discoveryTime.localeCompare(a.discoveryTime)
  })
}

export interface IssueScenarioView {
  scenarioId: string
  scenarioName: string
  runStatus: string
  affectedJudgement: string
  stillAvailable: string
}

export function getIssueAffectedScenarios(issue: DataIssue): IssueScenarioView[] {
  return issue.affectedScenarioIds.map(sid => {
    const s = getScenarioById(sid)
    const imp = issue.scenarioImpacts?.find(x => x.scenarioId === sid)
    return {
      scenarioId: sid,
      scenarioName: s?.name ?? sid,
      runStatus: s?.runStatus ?? '—',
      affectedJudgement: imp?.affectedJudgement ?? '—',
      stillAvailable: imp?.stillAvailable ?? '—',
    }
  })
}

export interface IssueResultView {
  resultId: string
  scenarioId: string
  scenarioName: string
  judgement?: string
  impactType: string
  originalJudgement?: string
  currentImpact: string
  hasRecalculated: boolean
  recalculatedJudgement?: string
  needsBusinessReview: boolean
}

export function getIssueAffectedResults(issue: DataIssue): IssueResultView[] {
  return Array.from(new Set(issue.affectedResultIds)).map(rid => {
    const r = getResultById(rid)
    const imp = issue.resultImpacts?.find(x => x.resultId === rid)
    return {
      resultId: rid,
      scenarioId: r?.scenarioId ?? '—',
      scenarioName: r?.scenarioName ?? '—',
      judgement: r?.judgement,
      impactType: imp?.impactType ?? '关键数值变化，需要生成新版本',
      originalJudgement: imp?.originalJudgement ?? r?.judgement,
      currentImpact: imp?.currentImpact ?? '基于来源数据变化需重新计算',
      hasRecalculated: imp?.hasRecalculated ?? false,
      recalculatedJudgement: imp?.recalculatedJudgement,
      needsBusinessReview: imp?.needsBusinessReview ?? false,
    }
  })
}

export interface IssueClueView {
  clueId: string
  stage: string
  factSummary: string
  affectedFacts: string
  impactLevel: string
  needsPause: boolean
  needsReverify: boolean
  processingStatus: string
}

export function getIssueAffectedClues(issue: DataIssue): IssueClueView[] {
  return issue.affectedClueIds.map(cid => {
    const c = getClueById(cid)
    const imp = issue.clueImpacts?.find(x => x.clueId === cid)
    return {
      clueId: cid,
      stage: c?.stage ?? '—',
      factSummary: c?.factSummary ?? '—',
      affectedFacts: imp?.affectedFacts ?? '来源数据更新，需重新核实相关事实',
      impactLevel: imp?.impactLevel ?? '部分受影响',
      needsPause: imp?.needsPause ?? false,
      needsReverify: imp?.needsReverify ?? true,
      processingStatus: imp?.processingStatus ?? '待重新核实',
    }
  })
}

/** P07 核心影响链：数据问题→影响的数据→指标→场景→结果→是否影响线索 */
export interface ImpactChainNode {
  label: string
  type: 'issue' | 'data' | 'metric' | 'scenario' | 'result' | 'clue'
  href?: string
}

export function getIssueImpactChain(issue: DataIssue): ImpactChainNode[] {
  const nodes: ImpactChainNode[] = []
  nodes.push({ label: issue.summary, type: 'issue' })
  nodes.push({ label: issue.affectedTradeActivity ?? '受影响数据', type: 'data' })
  for (const s of getIssueAffectedScenarios(issue)) {
    nodes.push({ label: `${s.scenarioId}：${s.affectedJudgement}`, type: 'scenario', href: `/scenarios/${s.scenarioId}` })
  }
  for (const r of getIssueAffectedResults(issue)) {
    nodes.push({ label: `${r.resultId}（${r.impactType}）`, type: 'result', href: `/monitoring-results/${r.resultId}` })
  }
  for (const c of getIssueAffectedClues(issue)) {
    nodes.push({ label: `${c.clueId}：${c.processingStatus}`, type: 'clue', href: `/clues/${c.clueId}` })
  }
  return nodes
}

/** 问题完成检查：数据恢复 → 影响范围确认 → 结果重算 → 线索检查 → 业务复核 */
export function getIssueCompletionChecklist(issue: DataIssue) {
  const r = issue.recovery
  const dataRestored = r?.dataRestored ?? false
  const impactConfirmed = issue.affectedScenarioIds.length > 0
  const recalcDone = r?.recalcDone ?? false
  const cluesChecked = issue.affectedClueIds.length === 0 || (r?.businessReviewDone ?? false)
  const businessReviewed = r?.businessReviewDone ?? false
  return {
    dataRestored,
    impactConfirmed,
    recalcDone,
    cluesChecked,
    businessReviewed,
    complete: dataRestored && impactConfirmed && recalcDone && cluesChecked && businessReviewed,
  }
}

// ============================================================
// P08 规则与知识 — 深化选择器
// 正式规则与待核准口径集合严格隔离；比较参考、案例不进入正式统计。
// ============================================================

export interface KnowledgeFilter {
  riskDomain?: string
  scenarioId?: string
  status?: string
  keyword?: string
}

function scenarioInRiskDomain(scenarioId: string, riskDomain?: string): boolean {
  if (!riskDomain) return true
  return getScenarioById(scenarioId)?.riskDomain === riskDomain
}

export function queryFormalRules(filter?: KnowledgeFilter): FormalRule[] {
  let list = [...formalRules]
  if (filter?.scenarioId) list = list.filter(r => r.scenarioId === filter.scenarioId)
  if (filter?.riskDomain) list = list.filter(r => scenarioInRiskDomain(r.scenarioId, filter.riskDomain))
  if (filter?.status) list = list.filter(r => r.status === filter.status)
  if (filter?.keyword) {
    const q = filter.keyword.toLowerCase()
    list = list.filter(r =>
      r.name.toLowerCase().includes(q) ||
      r.id.toLowerCase().includes(q) ||
      r.sourceBasis.toLowerCase().includes(q) ||
      (getScenarioById(r.scenarioId)?.name ?? '').toLowerCase().includes(q),
    )
  }
  return list
}

export function getFormalRuleById(id: string): FormalRule | undefined {
  return formalRules.find(r => r.id === id)
}

export function queryCandidateRules(filter?: KnowledgeFilter): CandidateRule[] {
  let list = [...candidateRules]
  if (filter?.scenarioId) list = list.filter(r => r.scenarioId === filter.scenarioId)
  if (filter?.riskDomain) list = list.filter(r => scenarioInRiskDomain(r.scenarioId, filter.riskDomain))
  if (filter?.status) list = list.filter(r => r.stage === filter.status)
  if (filter?.keyword) {
    const q = filter.keyword.toLowerCase()
    list = list.filter(r =>
      r.name.toLowerCase().includes(q) ||
      r.id.toLowerCase().includes(q) ||
      r.purpose.toLowerCase().includes(q) ||
      (getScenarioById(r.scenarioId)?.name ?? '').toLowerCase().includes(q),
    )
  }
  return list
}

export function getCandidateRuleById(id: string): CandidateRule | undefined {
  return candidateRules.find(r => r.id === id)
}

export function queryComparisonRefs(filter?: KnowledgeFilter): ComparisonReference[] {
  let list = [...comparisonRefs]
  if (filter?.scenarioId) list = list.filter(r => r.scenarioId === filter.scenarioId)
  if (filter?.riskDomain) list = list.filter(r => scenarioInRiskDomain(r.scenarioId, filter.riskDomain))
  if (filter?.status) list = list.filter(r => r.status === filter.status)
  if (filter?.keyword) {
    const q = filter.keyword.toLowerCase()
    list = list.filter(r =>
      r.name.toLowerCase().includes(q) ||
      r.id.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q) ||
      (getScenarioById(r.scenarioId)?.name ?? '').toLowerCase().includes(q),
    )
  }
  return list
}

export function getComparisonRefById(id: string): ComparisonReference | undefined {
  return comparisonRefs.find(r => r.id === id)
}

export function queryRegulatoryDocuments(filter?: KnowledgeFilter): RegulatoryDocument[] {
  let list = [...regulatoryDocuments]
  if (filter?.scenarioId) list = list.filter(d => d.scenarioIds.includes(filter.scenarioId!))
  if (filter?.riskDomain) {
    list = list.filter(d => d.scenarioIds.some(sid => scenarioInRiskDomain(sid, filter.riskDomain)))
  }
  if (filter?.status) list = list.filter(d => d.status === filter.status)
  if (filter?.keyword) {
    const q = filter.keyword.toLowerCase()
    list = list.filter(d =>
      d.name.toLowerCase().includes(q) ||
      d.id.toLowerCase().includes(q) ||
      (d.content ?? '').toLowerCase().includes(q) ||
      (d.businessUnderstanding ?? '').toLowerCase().includes(q),
    )
  }
  return list
}

export function getRegulatoryDocumentById(id: string): RegulatoryDocument | undefined {
  return regulatoryDocuments.find(d => d.id === id)
}

export function getDocumentClauses(documentId: string) {
  return getRegulatoryDocumentById(documentId)?.clauses ?? []
}

export function getClauseById(documentId: string, clauseId: string) {
  return getRegulatoryDocumentById(documentId)?.clauses?.find(c => c.id === clauseId)
}

export function queryBusinessTerms(filter?: KnowledgeFilter): BusinessTerm[] {
  let list = [...businessTerms]
  if (filter?.scenarioId) list = list.filter(t => t.scenarioIds.includes(filter.scenarioId!))
  if (filter?.riskDomain) {
    list = list.filter(t => t.scenarioIds.some(sid => scenarioInRiskDomain(sid, filter.riskDomain)))
  }
  if (filter?.keyword) {
    const q = filter.keyword.toLowerCase()
    list = list.filter(t =>
      t.name.toLowerCase().includes(q) ||
      t.shortDefinition.toLowerCase().includes(q) ||
      t.detailedExplanation.toLowerCase().includes(q) ||
      (t.notToBeConfusedWith ?? '').toLowerCase().includes(q),
    )
  }
  return list
}

export function getBusinessTermById(id: string): BusinessTerm | undefined {
  return businessTerms.find(t => t.id === id)
}

export function queryCaseExperiences(filter?: KnowledgeFilter): CaseExperience[] {
  let list = [...caseExperiences]
  if (filter?.scenarioId) list = list.filter(c => c.scenarioId === filter.scenarioId)
  if (filter?.riskDomain) list = list.filter(c => scenarioInRiskDomain(c.scenarioId, filter.riskDomain))
  if (filter?.keyword) {
    const q = filter.keyword.toLowerCase()
    list = list.filter(c =>
      c.name.toLowerCase().includes(q) ||
      c.factSummary.toLowerCase().includes(q) ||
      c.referenceValue.toLowerCase().includes(q) ||
      (getScenarioById(c.scenarioId)?.name ?? '').toLowerCase().includes(q),
    )
  }
  return list
}

export function getCaseExperienceById(id: string): CaseExperience | undefined {
  return caseExperiences.find(c => c.id === id)
}

/** D02→P08：定位某结果形成时实际使用的规则版本（不自动打开最新版本） */
export interface RuleVersionRef {
  rule: FormalRule
  version: string
  effectiveDate: string
  status: string
  majorChange: string
  fromHistory: boolean
}

export function resolveRuleForResult(result: MonitoringResult): RuleVersionRef | undefined {
  if (!result.ruleVersion) return undefined
  const match = result.ruleVersion.match(/^(RL-[A-Z0-9-]+)\s*v?([0-9.]+)/)
  if (!match) return undefined
  const rule = formalRules.find(r => r.id === match[1])
  if (!rule) return undefined
  const version = match[2]
  const history = rule.versionHistory?.find(h => h.version === version)
  return {
    rule,
    version,
    effectiveDate: history?.effectiveDate ?? rule.effectiveDate,
    status: history?.status ?? rule.status,
    majorChange: history?.majorChange ?? '初始版本',
    fromHistory: Boolean(history),
  }
}

/** P08 顶部统计（不把制度/案例/术语做成大屏） */
export function getKnowledgeStats() {
  return {
    formalRuleCount: formalRules.length,
    candidateRuleCount: candidateRules.length,
    associatedScenarioCount: new Set(formalRules.map(r => r.scenarioId)).size,
    pendingUpdateRuleCount: formalRules.filter(r => r.status === '即将失效' || r.status === '即将生效').length,
    versionChangedRuleCount: formalRules.filter(r => (r.versionHistory?.length ?? 0) > 1).length,
  }
}

// ============================================================
// P01 风险监测驾驶舱 — 深化选择器
// 所有数字从 results/clues/scenarios/dataIssues 派生，试算不计入。
// ============================================================

export interface DashboardView {
  dataUpdateInfo: {
    businessDataTo: string
    accessLogTo: string
    lastScenarioCalc: string
    timeRange: string
  }
  health: {
    total: number
    normal: number
    affected: number
    unmonitorable: number
    hasImpact: boolean
    note: string
  }
  core: {
    newFormalResults: number
    newFormalResultsChange: number
    reachConditionCount: number
    followUpCount: number
    newClues: number
    newCluesSystem: number
    newCluesOther: number
    newCluesWithLevel: number
    activeClues: number
    pendingVerify: number
    verifying: number
    otherStage: number
    nearingDeadline: number
    overdue: number
    involvedEntities: number
    entitiesWithActiveClues: number
    entitiesWithMultiScenarios: number
    /** 达到线索条件结果涉及的主体数与场景数 */
    reachEntities: number
    reachScenarios: number
  }
  factSummary: string
  attentionItems: {
    key: string
    /** 事项类型 */
    type: string
    /** 一句话事实 */
    text: string
    /** 关注原因/当前状态 */
    detail: string
    link: string
    linkText: string
  }[]
  trend: { date: string; label: string; results: number; clues: number; reachCondition: number }[]
  distribution: { domain: string; resultCount: number; clueCount: number; entityCount: number }[]
  clueStages: { label: string; count: number }[]
  deadlineInfo: { normal: number; nearing: number; overdue: number }
  levelInfo: { general: number; serious: number; applicableTotal: number }
  priorityClues: {
    id: string
    entity: string
    scenario: string
    level: string
    stage: string
    deadline: string
    deadlineStatus: string
    reason: string
  }[]
  recentEntities: {
    id: string
    name: string
    type: string
    resultCount: number
    scenarios: number
    clueCount: number
    summary: string
  }[]
  dataIssues: {
    id: string
    summary: string
    impact: string
    affectedScenarios: string
    pendingRecalc: number
    affectsClue: boolean
    status: string
  }[]
}

function dayLabel(dateStr: string): string {
  const d = dateStr.slice(5, 10) // MM-DD
  return `${Number(d.slice(0, 2))}/${Number(d.slice(3, 5))}`
}

export type DashboardScope = TimeRange | '最新完整监测日' | '今日'

/** 驾驶舱统计范围：最新完整监测日 = 2026-08-02（固定原型基准完整监测日）；今日同值 */
function dashboardBounds(scope: DashboardScope): {
  from: string
  to: string
  prevFrom: string
  prevTo: string
  trendFrom: string
  trendTo: string
} {
  if (scope === '最新完整监测日' || scope === '今日') {
    return {
      from: '2026-08-02T00:00:00+08:00',
      to: '2026-08-02T23:59:59+08:00',
      prevFrom: '2026-08-01T00:00:00+08:00',
      prevTo: '2026-08-01T23:59:59+08:00',
      // 结果趋势始终展示近7天变化（设计稿 §8.1）
      trendFrom: '2026-07-27T00:00:00+08:00',
      trendTo: '2026-08-02T23:59:59+08:00',
    }
  }
  const b = getTimeRangeBounds(scope)
  const prevDays = scope === '近7天' ? 7 : 30
  const prevEnd = new Date(b.from)
  prevEnd.setDate(prevEnd.getDate() - 1)
  const prevStart = new Date(prevEnd)
  prevStart.setDate(prevStart.getDate() - (prevDays - 1))
  const fmt = (d: Date) => d.toISOString().replace('T', 'T').slice(0, 10)
  return {
    from: b.from,
    to: b.to,
    prevFrom: `${fmt(prevStart)}T00:00:00+08:00`,
    prevTo: `${fmt(prevEnd)}T23:59:59+08:00`,
    trendFrom: b.from,
    trendTo: b.to,
  }
}

export function getDashboardView(scope: DashboardScope = '近7天', riskDomain?: string): DashboardView {
  const range = scope === '最新完整监测日' || scope === '今日' ? '近7天' : scope
  const { from: boundsFrom, to: boundsTo, prevFrom, prevTo, trendFrom, trendTo } = dashboardBounds(scope)
  const bounds = { from: boundsFrom, to: boundsTo }
  const prevBounds = { from: prevFrom, to: prevTo }
  const trendBounds = { from: trendFrom, to: trendTo }
  // 全局筛选：风险域（暂不可监测场景与数据问题不随筛选隐藏）
  const inRiskDomain = (scenarioId: string): boolean => {
    if (!riskDomain) return true
    return getScenarioById(scenarioId)?.riskDomain === riskDomain
  }

  // ---- 数据更新时间 ----
  const businessDataTo =
    scenarios.map(s => s.dataUpdateTime).sort().reverse()[0] ?? '2026-08-02T18:00:00+08:00'
  const lastScenarioCalc =
    results
      .filter(r => r.resultNature === '正式结果')
      .map(r => r.formationTime)
      .sort()
      .reverse()[0] ?? '2026-08-02T18:10:00+08:00'

  // ---- 正式结果（当前有效版本，试算不计入）----
  const formalResults = (from: string, to: string) =>
    results.filter(
      r =>
        r.resultNature === '正式结果' &&
        r.formationTime >= from &&
        r.formationTime <= to &&
        inRiskDomain(r.scenarioId),
    )
  const curFormal = formalResults(bounds.from, bounds.to)
  const superseded = new Set(curFormal.map(r => r.previousVersionId).filter(Boolean) as string[])
  const curFormalCurrent = curFormal.filter(r => !superseded.has(r.id))
  const prevFormal = formalResults(prevBounds.from, prevBounds.to)
  const prevSuperseded = new Set(prevFormal.map(r => r.previousVersionId).filter(Boolean) as string[])
  const prevFormalCurrent = prevFormal.filter(r => !prevSuperseded.has(r.id))

  const newFormalResults = curFormalCurrent.length
  const newFormalResultsChange = newFormalResults - prevFormalCurrent.length

  // ---- 线索 ----
  const curClues = clues.filter(
    c => c.formationTime >= bounds.from && c.formationTime <= bounds.to && inRiskDomain(c.scenarioId),
  )
  const activeClues = clues.filter(c => c.stage !== '已办结' && inRiskDomain(c.scenarioId))

  // ---- 涉及主体（近7天正式结果去重）----
  const involvedEntityIds = new Set(
    curFormalCurrent.map(r => r.entityId).filter((e): e is string => Boolean(e)),
  )
  const entitiesWithActiveClues = Array.from(involvedEntityIds).filter(id =>
    activeClues.some(c => c.entityId === id),
  ).length
  const entitiesWithMultiScenarios = Array.from(involvedEntityIds).filter(id => {
    const scenes = new Set(curFormalCurrent.filter(r => r.entityId === id).map(r => r.scenarioId))
    return scenes.size >= 3
  }).length

  // ---- 场景运行 ----
  const normalScenarios = scenarios.filter(s => s.runStatus === '正常')
  const affectedScenarios = scenarios.filter(s => s.runStatus === '部分受影响')
  const unmonitorableScenarios = scenarios.filter(s => s.runStatus === '暂不可监测')

  // ---- 当前重点关注（设计稿排序：暂不可监测场景 → 严重预警 → 超期/临期 → 数据更新待复核 → 新达到线索条件 → 多场景/持续发现）----
  const attentionItems: DashboardView['attentionItems'] = []
  const pushAttention = (
    item: Omit<DashboardView['attentionItems'][number], 'key'> & { key: string },
  ): void => {
    if (attentionItems.length >= 5) return
    attentionItems.push(item as DashboardView['attentionItems'][number])
  }

  const unmonitorableAttention = scenarios.filter(s => s.runStatus === '暂不可监测')
  if (unmonitorableAttention.length > 0) {
    const s = unmonitorableAttention[0]
    const issue = dataIssues.find(d => d.affectedScenarioIds.includes(s.id))
    pushAttention({
      key: 'unmonitorable',
      type: '场景运行问题',
      text: `${s.id}暂不可监测`,
      detail: `${issue?.summary ?? '关键数据缺失'}，本期相关正式结果尚未形成，不能据此判断未发现异常。`,
      link: issue ? `/data-operations?issueId=${issue.id}` : `/scenarios?operationStatus=暂不可监测`,
      linkText: '查看数据问题',
    })
  }
  const severeClues = activeClues.filter(c => c.monitoringLevel === '严重')
  if (severeClues.length > 0) {
    const first = severeClues[0]
    pushAttention({
      key: 'severe',
      type: '正式预警事项',
      text: `${first.scenarioName}存在${severeClues.length}条正式严重预警线索`,
      detail: `${first.id}当前处于${first.stage}阶段。严重预警用于确定查看优先级，不是异常行为认定。`,
      link: '/warning-disposition?tab=warnings',
      linkText: '查看预警处置',
    })
  }
  const activeOverdue = activeClues.filter(c => c.deadlineStatus === '已超期')
  if (activeOverdue.length > 0) {
    const first = activeOverdue[0]
    pushAttention({
      key: 'overdue',
      type: '办理超期',
      text: `${activeOverdue.length}条异常行为线索已经超期`,
      detail: `其中最新一条为${first.id}（${first.entityName}），当前处于${first.stage}阶段。`,
      link: '/clues?tab=active&deadlineStatus=已超期',
      linkText: '查看超期线索',
    })
  }
  const activeNearing = activeClues.filter(c => c.deadlineStatus === '临期')
  if (attentionItems.length < 4 && activeNearing.length > 0) {
    pushAttention({
      key: 'nearing',
      type: '办理临期',
      text: `${activeNearing.length}条异常行为线索即将到期`,
      detail: `其中最新一条为${activeNearing[0].id}，办理期限为${activeNearing[0].deadline}。`,
      link: '/clues?tab=active&deadlineStatus=临期',
      linkText: '查看临期线索',
    })
  }
  const reverifyClues = activeClues.filter(c => c.dataUpdateNotice)
  if (reverifyClues.length > 0) {
    pushAttention({
      key: 'reverify',
      type: '数据更新待复核',
      text: `${reverifyClues.length}条线索因来源数据更新待重新核实`,
      detail: `其中${reverifyClues[0].id}（${reverifyClues[0].entityName}）需重新核对相关事实。数据更新不自动关闭线索或改变认定。`,
      link: '/clues?tab=active',
      linkText: '查看待复核线索',
    })
  }
  const newReach = curFormalCurrent.filter(r => r.judgement === '达到线索生成条件')
  if (newReach.length > 0) {
    const latest = newReach[0]
    pushAttention({
      key: 'reach',
      type: '新监测发现',
      text: `${getScenarioById(latest.scenarioId)?.name ?? latest.scenarioName}新增${newReach.length}条达到线索条件的结果`,
      detail: `最新一条为${latest.id}（${latest.monitorObject}），是否已生成线索以当前去向为准。`,
      link: '/monitoring-results?resultType=formal&judgement=达到线索生成条件',
      linkText: '查看监测结果',
    })
  }
  if (attentionItems.length < 4) {
    const multiEntities = Array.from(new Set(curFormalCurrent.filter(r => r.entityId).map(r => r.entityId))).filter(id => {
      const scenes = new Set(curFormalCurrent.filter(r => r.entityId === id).map(r => r.scenarioId))
      return scenes.size >= 2
    })
    if (multiEntities.length > 0) {
      pushAttention({
        key: 'multi-entity',
        type: '多场景监测发现',
        text: `${multiEntities.length}家主体近期涉及多个风险监测场景`,
        detail: '多场景涉及仅表示同一主体近期出现在多个监测场景，不等于存在多项异常行为。',
        link: '/market-entities?tab=focus',
        linkText: '查看重点主体',
      })
    }
  }
  if (attentionItems.length === 0) {
    pushAttention({
      key: 'normal',
      type: '监测运行正常',
      text: '当前监测运行正常',
      detail: `${normalScenarios.length}个场景正常运行，近期未形成需要优先办理的事项。`,
      link: '/scenarios',
      linkText: '查看风险场景目录',
    })
  }

  // ---- 趋势（按日；最新完整监测日模式下展示近7天变化）----
  const trendFormal = results.filter(
    r =>
      r.resultNature === '正式结果' &&
      r.formationTime >= trendBounds.from &&
      r.formationTime <= trendBounds.to &&
      inRiskDomain(r.scenarioId),
  )
  const trendSuperseded = new Set(trendFormal.map(r => r.previousVersionId).filter(Boolean) as string[])
  const trendFormalCurrent = trendFormal.filter(r => !trendSuperseded.has(r.id))
  const trendClues = clues.filter(
    c => c.formationTime >= trendBounds.from && c.formationTime <= trendBounds.to && inRiskDomain(c.scenarioId),
  )
  const days = new Set<string>()
  for (const r of trendFormalCurrent) days.add(r.formationTime.slice(0, 10))
  for (const c of trendClues) days.add(c.formationTime.slice(0, 10))
  const dateList = Array.from(days).sort()
  const trend = dateList.map(date => ({
    date,
    label: dayLabel(date),
    results: trendFormalCurrent.filter(r => r.formationTime.startsWith(date)).length,
    clues: trendClues.filter(c => c.formationTime.startsWith(date)).length,
    reachCondition: trendFormalCurrent.filter(
      r => r.formationTime.startsWith(date) && r.judgement === '达到线索生成条件',
    ).length,
  }))

  // ---- 风险域分布 ----
  const distribution = RISK_DOMAINS
    .filter(d => d !== '其他' && (!riskDomain || d === riskDomain))
    .map(domain => {
      const domainScenarios = scenarios.filter(s => s.riskDomain === domain)
      const resultCount = curFormalCurrent.filter(r =>
        domainScenarios.some(s => s.id === r.scenarioId),
      ).length
      const clueCount = activeClues.filter(c =>
        domainScenarios.some(s => s.id === c.scenarioId),
      ).length
      const entityCount = new Set(
        curFormalCurrent.filter(r => domainScenarios.some(s => s.id === r.scenarioId)).map(r => r.entityId),
      ).size
      return { domain, resultCount, clueCount, entityCount }
    })
    .filter(d => d.resultCount > 0 || d.clueCount > 0)

  // ---- 办理阶段 ----
  const stageOrder = ['待核实', '核实中', '待认定', '已认定待处置', '处置中']
  const clueStages = stageOrder
    .map(label => ({ label, count: activeClues.filter(c => c.stage === label).length }))
    .filter(s => s.count > 0)

  const deadlineInfo = {
    normal: activeClues.filter(c => c.deadlineStatus === '正常').length,
    nearing: activeClues.filter(c => c.deadlineStatus === '临期').length,
    overdue: activeClues.filter(c => c.deadlineStatus === '已超期').length,
  }
  const leveled = activeClues.filter(c => c.monitoringLevel === '一般' || c.monitoringLevel === '严重')
  const levelInfo = {
    general: activeClues.filter(c => c.monitoringLevel === '一般').length,
    serious: activeClues.filter(c => c.monitoringLevel === '严重').length,
    applicableTotal: leveled.length,
  }

  // ---- 优先办理线索 ----
  const priorityClues = sortCluesByUrgency(activeClues)
    .slice(0, 5)
    .map(c => ({
      id: c.id,
      entity: c.entityName,
      scenario: c.scenarioName,
      level: c.monitoringLevel,
      stage: c.stage,
      deadline: c.deadline,
      deadlineStatus: c.deadlineStatus,
      reason: resolveCluePriorityReason(c),
    }))

  // ---- 近期涉及主体 ----
  const entityFilter: EntityListFilter = { timeRange: range }
  const involvedEntities = getEntitiesByFilter(entityFilter)
    .filter(e => involvedEntityIds.has(e.id))
  const sortedEntities = sortEntitiesByPriority(involvedEntities)
  const recentEntities = sortedEntities.slice(0, 5).map(e => {
    const stats = getEntityDerivedStats(e.id, range)
    const firstClue = clues
      .filter(c => c.entityId === e.id && c.stage !== '已办结')
      .sort((a, b) => b.formationTime.localeCompare(a.formationTime))[0]
    const reachClueCount = curFormalCurrent.filter(
      r => r.entityId === e.id && r.judgement === '达到线索生成条件',
    ).length
    const summary =
      firstClue
        ? `${range}形成${stats.recentResultCount}条正式风险监测结果，其中1条已生成异常行为线索，处于${firstClue.stage}阶段。`
        : reachClueCount > 0
          ? `${range}形成${stats.recentResultCount}条正式风险监测结果，其中${reachClueCount}条达到线索生成条件。`
          : `${range}涉及${stats.involvedScenarioCount}个风险监测场景，形成${stats.recentResultCount}条正式结果。`
    return {
      id: e.id,
      name: e.name,
      type: e.type,
      resultCount: stats.recentResultCount,
      scenarios: stats.involvedScenarioCount,
      clueCount: stats.activeClueCount,
      summary,
    }
  })

  // ---- 监测运行影响（最重要的数据问题）----
  const currentIssues = sortDataIssuesByBusinessImpact(dataIssues.filter(d => d.status !== '已完成'))
  const dataIssueList = currentIssues.slice(0, 3).map(d => {
    const affectedScenarios = d.affectedScenarioIds
      .map(id => getScenarioById(id)?.name ?? id)
      .join('、')
    const pendingRecalc =
      d.resultImpacts?.filter(ri => !ri.hasRecalculated).length ??
      (d.recovery?.recalcDone ? 0 : d.affectedResultIds.length)
    return {
      id: d.id,
      summary: d.summary,
      impact: d.impactDescription,
      affectedScenarios,
      pendingRecalc,
      affectsClue: d.affectedClueIds.length > 0,
      status: d.status,
    }
  })

  // ---- 首页事实摘要（固定模板，只陈述事实）----
  const topDomain = distribution.sort((a, b) => b.resultCount - a.resultCount)[0]?.domain
  const dataIssueNote =
    affectedScenarios.length + unmonitorableScenarios.length > 0
      ? `${affectedScenarios.length}个场景部分受影响、${unmonitorableScenarios.length}个场景暂不可监测，相关统计可能不完整。`
      : ''
  const scopeLabel = scope === '最新完整监测日' || scope === '今日' ? '最新完整监测日' : range
  const reachEntities = new Set(
    curFormalCurrent.filter(r => r.judgement === '达到线索生成条件').map(r => r.entityId).filter((e): e is string => Boolean(e)),
  ).size
  const reachScenarios = new Set(
    curFormalCurrent.filter(r => r.judgement === '达到线索生成条件').map(r => r.scenarioId),
  ).size
  const factSummary = `${scopeLabel}系统形成${newFormalResults}条正式风险监测结果，其中${curFormalCurrent.filter(r => r.judgement === '达到线索生成条件').length}条达到线索生成条件。当前共有${activeClues.length}条在办异常行为线索，${deadlineInfo.overdue}条已经超期。结果主要集中${topDomain ? `在“${topDomain}”类场景` : '于多个风险域'}。${dataIssueNote}`

  return {
    dataUpdateInfo: {
      businessDataTo: formatDisplayTime(businessDataTo),
      accessLogTo: '2026-08-02 18:05',
      lastScenarioCalc: formatDisplayTime(lastScenarioCalc),
      timeRange: scopeLabel,
    },
    health: {
      total: scenarios.length,
      normal: normalScenarios.length,
      affected: affectedScenarios.length,
      unmonitorable: unmonitorableScenarios.length,
      hasImpact: affectedScenarios.length + unmonitorableScenarios.length > 0,
      note:
        affectedScenarios.length + unmonitorableScenarios.length > 0
          ? `当前${normalScenarios.length}个场景正常运行，${affectedScenarios.length}个场景部分受影响${unmonitorableScenarios.length > 0 ? `，${unmonitorableScenarios.length}个场景暂不可监测` : ''}。部分结果可能不完整。`
          : `${scenarios.length}个风险监测场景均正常运行，当前数据更新至18:00。`,
    },
    core: {
      newFormalResults,
      newFormalResultsChange,
      reachConditionCount: curFormalCurrent.filter(r => r.judgement === '达到线索生成条件').length,
      followUpCount: curFormalCurrent.filter(r => r.judgement === '关注结果').length,
      newClues: curClues.length,
      newCluesSystem: curClues.filter(c => c.source === '系统监测').length,
      newCluesOther: curClues.filter(c => c.source !== '系统监测').length,
      newCluesWithLevel: curClues.filter(c => c.monitoringLevel === '一般' || c.monitoringLevel === '严重').length,
      activeClues: activeClues.length,
      pendingVerify: activeClues.filter(c => c.stage === '待核实').length,
      verifying: activeClues.filter(c => c.stage === '核实中').length,
      otherStage: activeClues.filter(c => !['待核实', '核实中'].includes(c.stage)).length,
      nearingDeadline: deadlineInfo.nearing,
      overdue: deadlineInfo.overdue,
      involvedEntities: involvedEntityIds.size,
      entitiesWithActiveClues,
      entitiesWithMultiScenarios,
      reachEntities,
      reachScenarios,
    },
    factSummary,
    attentionItems,
    trend,
    distribution,
    clueStages,
    deadlineInfo,
    levelInfo,
    priorityClues,
    recentEntities,
    dataIssues: dataIssueList,
  }
}

function resolveCluePriorityReason(c: AbnormalBehaviorClue): string {
  if (c.deadlineStatus === '已超期') return '已超期，需优先办理'
  if (c.deadlineStatus === '临期') return '即将到期'
  if (c.monitoringLevel === '严重') return '正式严重预警'
  if (c.dataUpdateNotice) return '来源数据更新，待重新核实'
  if (c.source !== '系统监测') return '监管转办/投诉举报来源'
  return `涉及${c.associatedResultIds.length}条关联结果`
}

function formatDisplayTime(iso: string): string {
  return iso.replace('T', ' ').replace('+08:00', '').slice(0, 16)
}

// ============================================================
// 业务办理看板 / 预警处置 — 从线索集合派生的视图选择器（第一轮新增）
// 只筛选和聚合现有 clues 数据，不创建新对象、不写回 Mock。
// 正式预警等级仅统计规则正式定义一般/严重的线索，
// 不把首次发现、重复发生、提示函后再次发生、待专业影响核查换算成等级。
// ============================================================

/** 是否为规则正式定义一般/严重等级的线索 */
function hasFormalWarningLevel(c: AbnormalBehaviorClue): boolean {
  return c.monitoringLevel === '一般' || c.monitoringLevel === '严重'
}

/** 是否处于正式分类处置阶段 */
function isDisposalStage(c: AbnormalBehaviorClue): boolean {
  return c.stage === '已认定待处置' || c.stage === '处置中'
}

/** 线索优先办理原因（业务语言，与办理阶段、等级、期限相互独立） */
export function getCluePriorityReason(c: AbnormalBehaviorClue): string {
  if (c.deadlineStatus === '已超期') return '已超期，需优先办理'
  if (c.deadlineStatus === '临期') return '即将到期'
  if (c.dataUpdateNotice) return '来源数据更新，待重新核实'
  if (c.monitoringLevel === '严重') return '正式严重预警'
  if (c.stage === '待认定') return '已完成主要事实核实，待认定'
  if (c.stage === '已认定待处置') return '已认定，待分类处置'
  if (c.stage === '处置中') return '处置执行中'
  if (c.source === '监管转办') return '监管转办来源'
  return '在办事项'
}

/** 业务办理看板优先顺序：超期 → 临期 → 数据更新待复核 → 严重预警 → 待认定 → 已认定待处置 → 其他 */
function taskBoardPriorityScore(c: AbnormalBehaviorClue): number {
  if (c.deadlineStatus === '已超期') return 0
  if (c.deadlineStatus === '临期') return 1
  if (c.dataUpdateNotice) return 2
  if (c.monitoringLevel === '严重') return 3
  if (c.stage === '待认定') return 4
  if (c.stage === '已认定待处置') return 5
  return 6
}

export interface TaskBoardStats {
  /** 在办线索（排除已办结） */
  inProgressCount: number
  /** 待核实 */
  pendingVerifyCount: number
  /** 核实中 */
  inVerificationCount: number
  /** 事实核实（待核实 + 核实中） */
  verifyingCount: number
  /** 待认定 */
  pendingRecognitionCount: number
  /** 预警与处置（正式等级或进入处置阶段，同一线索只计一次） */
  warningDisposalCount: number
  /** 已认定待处置 */
  pendingDisposalCount: number
  /** 处置中 */
  inDisposalCount: number
}

/** 业务办理看板顶部统计：全部从当前线索集合实时派生 */
export function getTaskBoardStats(): TaskBoardStats {
  const active = clues.filter(c => c.stage !== '已办结')
  const pendingVerify = active.filter(c => c.stage === '待核实').length
  const inVerification = active.filter(c => c.stage === '核实中').length
  return {
    inProgressCount: active.length,
    pendingVerifyCount: pendingVerify,
    inVerificationCount: inVerification,
    verifyingCount: pendingVerify + inVerification,
    pendingRecognitionCount: active.filter(c => c.stage === '待认定').length,
    warningDisposalCount: active.filter(c => hasFormalWarningLevel(c) || isDisposalStage(c)).length,
    pendingDisposalCount: active.filter(c => c.stage === '已认定待处置').length,
    inDisposalCount: active.filter(c => c.stage === '处置中').length,
  }
}

/** 优先办理事项：按已批准业务顺序派生，最多返回 limit 条 */
export function getPriorityTaskItems(limit = 5): AbnormalBehaviorClue[] {
  return clues
    .filter(c => c.stage !== '已办结')
    .sort((a, b) => {
      const scoreDiff = taskBoardPriorityScore(a) - taskBoardPriorityScore(b)
      if (scoreDiff !== 0) return scoreDiff
      return b.formationTime.localeCompare(a.formationTime)
    })
    .slice(0, limit)
}

/** 办理阶段分布（在办存量） */
export function getStageDistribution(): { stage: ClueStage; count: number }[] {
  const order: ClueStage[] = ['待核实', '核实中', '待认定', '已认定待处置', '处置中']
  return order
    .map(stage => ({ stage, count: clues.filter(c => c.stage === stage && c.stage !== '已办结').length }))
    .filter(x => x.count > 0)
}

/** 办理期限分布（在办存量） */
export function getDeadlineBreakdown(): { normal: number; nearing: number; overdue: number } {
  const active = clues.filter(c => c.stage !== '已办结')
  return {
    normal: active.filter(c => c.deadlineStatus === '正常').length,
    nearing: active.filter(c => c.deadlineStatus === '临期').length,
    overdue: active.filter(c => c.deadlineStatus === '已超期').length,
  }
}

/** 因来源数据更新待重新核实的在办线索数 */
export function getReverifyClueCount(): number {
  return clues.filter(c => c.stage !== '已办结' && c.dataUpdateNotice).length
}

export interface WarningDispositionStats {
  /** 在办预警事项（一般/严重且未办结） */
  activeWarningCount: number
  /** 严重预警 */
  severeCount: number
  /** 一般预警 */
  generalCount: number
  /** 已认定待处置 */
  pendingDisposalCount: number
  /** 处置执行中 */
  inDisposalCount: number
}

/** 预警处置顶部统计：只展示现有数据可可靠支持的数字 */
export function getWarningDispositionStats(): WarningDispositionStats {
  const active = clues.filter(c => c.stage !== '已办结')
  const warning = active.filter(hasFormalWarningLevel)
  return {
    activeWarningCount: warning.length,
    severeCount: warning.filter(c => c.monitoringLevel === '严重').length,
    generalCount: warning.filter(c => c.monitoringLevel === '一般').length,
    pendingDisposalCount: active.filter(c => c.stage === '已认定待处置').length,
    inDisposalCount: active.filter(c => c.stage === '处置中' || (c.disposal != null && ['待执行', '执行中', '待验证'].includes(c.disposal.status))).length,
  }
}

/** 预警事项：正式一般/严重等级且未办结的在办线索 */
export function getWarningItems(): AbnormalBehaviorClue[] {
  return sortCluesByUrgency(clues.filter(c => c.stage !== '已办结' && hasFormalWarningLevel(c)))
}

/** 处置事项：已认定为异常行为且进入正式分类处置阶段 */
export function getDisposalItems(): AbnormalBehaviorClue[] {
  return sortCluesByUrgency(
    clues.filter(
      c =>
        c.stage !== '已办结' &&
        c.recognitionResult === '认定为异常行为' &&
        c.disposal != null &&
        isDisposalStage(c),
    ),
  )
}

/** 已完成事项：已办结且认定为异常行为的分类处置记录 */
export function getCompletedDisposalItems(): AbnormalBehaviorClue[] {
  return clues
    .filter(c => c.stage === '已办结' && c.recognitionResult === '认定为异常行为' && c.disposal != null)
    .sort((a, b) => b.formationTime.localeCompare(a.formationTime))
}

/** 临时系统保护措施（仅已登记事实，不混入正式分类处置） */
export function getTempProtectionClues(): AbnormalBehaviorClue[] {
  return clues.filter(c => c.tempProtection != null)
}

// ============================================================
// 监管资料与案例档案 — 场景设计档案聚合视图（第一轮新增）
// 只聚合现有场景、正式规则、候选口径、比较参考、监管制度、案例数据，
// 不创建第二套场景，不新增档案状态字段。
// ============================================================

export interface ScenarioArchiveView {
  scenarioId: string
  scenarioName: string
  riskDomain: RiskDomain
  monitorTarget: string
  ruleStatus: string
  runStatus: string
  description: string
  dataUpdateTime: string
  formalRuleCount: number
  candidateRuleCount: number
  comparisonRefCount: number
  documentCount: number
  caseCount: number
}

/** 场景设计档案最小聚合：为每个场景汇总已具备的规则、基线与资料关系 */
export function getScenarioArchiveView(): ScenarioArchiveView[] {
  return scenarios.map(s => ({
    scenarioId: s.id,
    scenarioName: s.name,
    riskDomain: s.riskDomain,
    monitorTarget: s.monitorTarget,
    ruleStatus: s.ruleStatus,
    runStatus: s.runStatus,
    description: s.description,
    dataUpdateTime: s.dataUpdateTime,
    formalRuleCount: formalRules.filter(r => r.scenarioId === s.id).length,
    candidateRuleCount: candidateRules.filter(r => r.scenarioId === s.id).length,
    comparisonRefCount: comparisonRefs.filter(r => r.scenarioId === s.id).length,
    documentCount: regulatoryDocuments.filter(d => d.scenarioIds.includes(s.id)).length,
    caseCount: caseExperiences.filter(c => c.scenarioId === s.id).length,
  }))
}
