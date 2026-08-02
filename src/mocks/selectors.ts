import type {
  MonitoringScenario,
  MonitoringResult,
  AbnormalBehaviorClue,
  MarketEntity,
  MonitoringDataRecord,
  DataIssue,
  FormalRule,
  CandidateRule,
  ComparisonReference,
  DashboardStats,
} from '@/domains/types'
import { scenarios } from './fixtures/scenarios'
import { results } from './fixtures/results'
import { clues } from './fixtures/clues'
import { entities } from './fixtures/entities'
import { dataRecords } from './fixtures/data-records'
import { dataIssues } from './fixtures/data-issues'
import { formalRules, candidateRules, comparisonRefs } from './fixtures/rules'
import { regulatoryDocuments, businessTerms, caseExperiences } from './fixtures/knowledge'

// ============================================================
// Scenarios
// ============================================================
export interface ScenarioFilter {
  riskDomain?: string
  runStatus?: string
  ruleStatus?: string
  keyword?: string
}

export function getScenarios(filter?: ScenarioFilter): MonitoringScenario[] {
  let filtered = [...scenarios]
  if (filter?.riskDomain) filtered = filtered.filter(s => s.riskDomain === filter.riskDomain)
  if (filter?.runStatus) filtered = filtered.filter(s => s.runStatus === filter.runStatus)
  if (filter?.ruleStatus) filtered = filtered.filter(s => s.ruleStatus === filter.ruleStatus)
  if (filter?.keyword) {
    const q = filter.keyword.toLowerCase()
    filtered = filtered.filter(
      s => s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q),
    )
  }
  return filtered
}

export function getScenarioById(id: string): MonitoringScenario | undefined {
  return scenarios.find(s => s.id === id)
}

/** 场景查看优先级：暂不可监测 → 部分受影响 → 正常且有在办线索 → 其他正常 → 待核准 → 未启用 */
export function sortScenariosByPriority(list: MonitoringScenario[]): MonitoringScenario[] {
  const score = (s: MonitoringScenario): number => {
    if (s.runStatus === '暂不可监测') return 0
    if (s.runStatus === '部分受影响') return 1
    if (s.runStatus === '正常' && s.activeClueCount > 0) return 2
    if (s.runStatus === '正常') return 3
    if (s.ruleStatus === '待核准') return 4
    return 5
  }
  return [...list].sort((a, b) => {
    const sa = score(a)
    const sb = score(b)
    if (sa !== sb) return sa - sb
    return a.id.localeCompare(b.id)
  })
}

export function getScenarioStats(filter?: ScenarioFilter) {
  const list = getScenarios(filter)
  return {
    total: list.length,
    normal: list.filter(s => s.runStatus === '正常').length,
    affected: list.filter(s => s.runStatus === '部分受影响').length,
    unmonitorable: list.filter(s => s.runStatus === '暂不可监测').length,
    pendingRule: list.filter(s => s.ruleStatus === '待核准').length,
    disabled: list.filter(s => s.ruleStatus === '未启用').length,
  }
}

// ============================================================
// Results
// ============================================================
export interface ResultFilter {
  scenarioId?: string
  entityId?: string
  resultNature?: '正式结果' | '试算结果'
  riskDomain?: string
  judgement?: string
  destination?: string
  dataStatus?: string
  associatedClueId?: string
  monitorObject?: string
  keyword?: string
  dateFrom?: string
  dateTo?: string
  /** 只返回当前有效版本（排除被新版本替代的旧版本） */
  currentVersionOnly?: boolean
}

export function getResults(filter?: ResultFilter): MonitoringResult[] {
  let filtered = [...results]

  if (filter?.scenarioId) filtered = filtered.filter(r => r.scenarioId === filter.scenarioId)
  if (filter?.entityId) filtered = filtered.filter(r => r.entityId === filter.entityId)
  if (filter?.resultNature) filtered = filtered.filter(r => r.resultNature === filter.resultNature)
  if (filter?.riskDomain) {
    filtered = filtered.filter(r => {
      const s = getScenarioById(r.scenarioId)
      return s?.riskDomain === filter.riskDomain
    })
  }
  if (filter?.judgement) filtered = filtered.filter(r => r.judgement === filter.judgement)
  if (filter?.destination) filtered = filtered.filter(r => r.destination === filter.destination)
  if (filter?.dataStatus) filtered = filtered.filter(r => r.dataStatus === filter.dataStatus)
  if (filter?.associatedClueId) filtered = filtered.filter(r => r.associatedClueId === filter.associatedClueId)
  if (filter?.monitorObject) {
    const q = filter.monitorObject.toLowerCase()
    filtered = filtered.filter(r => r.monitorObject.toLowerCase().includes(q))
  }
  if (filter?.keyword) {
    const q = filter.keyword.toLowerCase()
    filtered = filtered.filter(
      r =>
        r.factSummary.toLowerCase().includes(q) ||
        r.monitorObject.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.scenarioName.toLowerCase().includes(q),
    )
  }
  if (filter?.dateFrom) filtered = filtered.filter(r => r.formationTime >= filter.dateFrom!)
  if (filter?.dateTo) filtered = filtered.filter(r => r.formationTime <= filter.dateTo!)

  // 默认只展示当前有效版本
  if (filter?.currentVersionOnly !== false) {
    const supersededIds = new Set(filtered.map(r => r.previousVersionId).filter(Boolean))
    filtered = filtered.filter(r => !supersededIds.has(r.id))
  }

  filtered.sort((a, b) => b.formationTime.localeCompare(a.formationTime))
  return filtered
}

/** P03 默认排序：达到线索条件 → 新关注（待查看）→ 持续关注 → 其他，同档按形成时间倒序 */
export function sortResultsByPriority(list: MonitoringResult[]): MonitoringResult[] {
  const score = (r: MonitoringResult): number => {
    if (r.judgement === '达到线索生成条件') return 0
    if (r.judgement === '关注结果' && r.destination === '待查看') return 1
    if (r.judgement === '关注结果' && r.destination === '持续关注中') return 2
    return 3
  }
  return [...list].sort((a, b) => {
    const sa = score(a)
    const sb = score(b)
    if (sa !== sb) return sa - sb
    return b.formationTime.localeCompare(a.formationTime)
  })
}

export function getResultById(id: string): MonitoringResult | undefined {
  return results.find(r => r.id === id)
}

export function getResultStats(filter?: ResultFilter) {
  const list = getResults({ ...filter, currentVersionOnly: true })
  const total = list.length
  const todayCount = list.filter(r => r.formationTime.startsWith('2026-08-02')).length
  const reachCondition = list.filter(r => r.judgement === '达到线索生成条件').length
  const followUp = list.filter(r => r.judgement === '关注结果').length
  const trialHit = list.filter(r => r.judgement === '试算命中').length
  const entities = new Set(list.map(r => r.entityId).filter(Boolean)).size
  return { total, todayCount, reachCondition, followUp, trialHit, entities }
}

// ============================================================
// Clues
// ============================================================
export interface ClueFilter {
  scenarioId?: string
  entityId?: string
  stage?: string
  source?: string
  recognitionResult?: string
  deadlineStatus?: string
  monitoringLevel?: string
  assignee?: string
  keyword?: string
  dateFrom?: string
  dateTo?: string
  /** 'active' | 'closed' */
  tab?: 'active' | 'closed'
}

export function getClues(filter?: ClueFilter): AbnormalBehaviorClue[] {
  let filtered = [...clues]

  if (filter?.tab) {
    if (filter.tab === 'active') filtered = filtered.filter(c => c.stage !== '已办结')
    else filtered = filtered.filter(c => c.stage === '已办结')
  }
  if (filter?.scenarioId) filtered = filtered.filter(c => c.scenarioId === filter.scenarioId)
  if (filter?.entityId) filtered = filtered.filter(c => c.entityId === filter.entityId)
  if (filter?.stage) filtered = filtered.filter(c => c.stage === filter.stage)
  if (filter?.source) filtered = filtered.filter(c => c.source === filter.source)
  if (filter?.recognitionResult) filtered = filtered.filter(c => c.recognitionResult === filter.recognitionResult)
  if (filter?.deadlineStatus) filtered = filtered.filter(c => c.deadlineStatus === filter.deadlineStatus)
  if (filter?.monitoringLevel) filtered = filtered.filter(c => c.monitoringLevel === filter.monitoringLevel)
  if (filter?.assignee) filtered = filtered.filter(c => c.assignee === filter.assignee)
  if (filter?.keyword) {
    const q = filter.keyword.toLowerCase()
    filtered = filtered.filter(
      c =>
        c.id.toLowerCase().includes(q) ||
        c.entityName.toLowerCase().includes(q) ||
        c.scenarioName.toLowerCase().includes(q) ||
        c.factSummary.toLowerCase().includes(q),
    )
  }
  if (filter?.dateFrom) filtered = filtered.filter(c => c.formationTime >= filter.dateFrom!)
  if (filter?.dateTo) filtered = filtered.filter(c => c.formationTime <= filter.dateTo!)

  filtered.sort((a, b) => b.formationTime.localeCompare(a.formationTime))
  return filtered
}

/** 在办线索办理紧迫性排序：已超期 → 临期 → 严重/后续阶段 → 新生成未查看 → 其他，同档按形成时间倒序 */
export function sortCluesByUrgency(list: AbnormalBehaviorClue[]): AbnormalBehaviorClue[] {
  const score = (c: AbnormalBehaviorClue): number => {
    if (c.deadlineStatus === '已超期') return 0
    if (c.deadlineStatus === '临期') return 1
    if (c.monitoringLevel === '严重') return 2
    if (c.monitoringLevel === '重复发生' || c.monitoringLevel === '提示函后再次发生') return 3
    if (['待认定', '已认定待处置', '处置中'].includes(c.stage)) return 4
    if (c.stage === '待核实') return 5
    return 6
  }
  return [...list].sort((a, b) => {
    const sa = score(a)
    const sb = score(b)
    if (sa !== sb) return sa - sb
    return b.formationTime.localeCompare(a.formationTime)
  })
}

export function getClueById(id: string): AbnormalBehaviorClue | undefined {
  return clues.find(c => c.id === id)
}

export function getClueStats(filter?: ClueFilter) {
  const active = getClues({ ...filter, tab: 'active' })
  const closed = getClues({ ...filter, tab: 'closed' })
  return {
    activeTotal: active.length,
    closedTotal: closed.length,
    pendingVerify: active.filter(c => c.stage === '待核实').length,
    verifying: active.filter(c => c.stage === '核实中').length,
    pendingRecognition: active.filter(c => c.stage === '待认定').length,
    pendingDisposal: active.filter(c => ['已认定待处置', '处置中'].includes(c.stage)).length,
    nearingDeadline: active.filter(c => c.deadlineStatus === '临期').length,
    overdue: active.filter(c => c.deadlineStatus === '已超期').length,
  }
}

// ============================================================
// Entities
// ============================================================
export interface EntityFilter {
  type?: string
  marketStatus?: string
  dataStatus?: string
  region?: string
  search?: string
}

export function getEntities(filter?: EntityFilter): MarketEntity[] {
  let filtered = [...entities]

  if (filter?.type) filtered = filtered.filter(e => e.type === filter.type)
  if (filter?.marketStatus) filtered = filtered.filter(e => e.marketStatus === filter.marketStatus)
  if (filter?.dataStatus) filtered = filtered.filter(e => e.dataStatus === filter.dataStatus)
  if (filter?.region) filtered = filtered.filter(e => e.region === filter.region)
  if (filter?.search) {
    const q = filter.search.toLowerCase()
    filtered = filtered.filter(
      e =>
        e.name.toLowerCase().includes(q) ||
        e.id.toLowerCase().includes(q) ||
        e.registrationNumber.toLowerCase().includes(q),
    )
  }

  filtered.sort((a, b) => a.id.localeCompare(b.id))
  return filtered
}

export function getEntityById(id: string): MarketEntity | undefined {
  return entities.find(e => e.id === id)
}

// ============================================================
// Data Records
// ============================================================
export interface DataRecordFilter {
  category?: string
  entityId?: string
  operationType?: string
  businessStatus?: string
  associatedResultId?: string
  associatedClueId?: string
  dateFrom?: string
  dateTo?: string
}

export function getDataRecords(filter?: DataRecordFilter): MonitoringDataRecord[] {
  let filtered = [...dataRecords]

  if (filter?.category) filtered = filtered.filter(r => r.category === filter.category)
  if (filter?.entityId) filtered = filtered.filter(r => r.entityId === filter.entityId)
  if (filter?.operationType) filtered = filtered.filter(r => r.operationType === filter.operationType)
  if (filter?.businessStatus) filtered = filtered.filter(r => r.businessStatus === filter.businessStatus)
  if (filter?.associatedResultId) filtered = filtered.filter(r => r.associatedResultIds.includes(filter.associatedResultId!))
  if (filter?.associatedClueId) filtered = filtered.filter(r => r.associatedClueIds.includes(filter.associatedClueId!))
  if (filter?.dateFrom) filtered = filtered.filter(r => r.operationTime >= filter.dateFrom!)
  if (filter?.dateTo) filtered = filtered.filter(r => r.operationTime <= filter.dateTo!)

  filtered.sort((a, b) => b.operationTime.localeCompare(a.operationTime))
  return filtered
}

export function getDataRecordById(id: string): MonitoringDataRecord | undefined {
  return dataRecords.find(r => r.id === id)
}

// ============================================================
// Data Issues
// ============================================================
export interface DataIssueFilter {
  type?: string
  status?: string
  impactLevel?: string
  affectedScenarioId?: string
  dateFrom?: string
  dateTo?: string
}

export function getDataIssues(filter?: DataIssueFilter): DataIssue[] {
  let filtered = [...dataIssues]

  if (filter?.type) filtered = filtered.filter(d => d.type === filter.type)
  if (filter?.status) filtered = filtered.filter(d => d.status === filter.status)
  if (filter?.impactLevel) filtered = filtered.filter(d => d.impactLevel === filter.impactLevel)
  if (filter?.affectedScenarioId) filtered = filtered.filter(d => d.affectedScenarioIds.includes(filter.affectedScenarioId!))
  if (filter?.dateFrom) filtered = filtered.filter(d => d.discoveryTime >= filter.dateFrom!)
  if (filter?.dateTo) filtered = filtered.filter(d => d.discoveryTime <= filter.dateTo!)

  filtered.sort((a, b) => b.discoveryTime.localeCompare(a.discoveryTime))
  return filtered
}

export function getDataIssueById(id: string): DataIssue | undefined {
  return dataIssues.find(d => d.id === id)
}

// ============================================================
// Rules
// ============================================================
export function getFormalRules(scenarioId?: string): FormalRule[] {
  if (scenarioId) {
    return formalRules.filter(r => r.scenarioId === scenarioId)
  }
  return formalRules
}

export function getCandidateRules(scenarioId?: string): CandidateRule[] {
  if (scenarioId) {
    return candidateRules.filter(r => r.scenarioId === scenarioId)
  }
  return candidateRules
}

export function getComparisonRefs(scenarioId?: string): ComparisonReference[] {
  if (scenarioId) {
    return comparisonRefs.filter(r => r.scenarioId === scenarioId)
  }
  return comparisonRefs
}

// ============================================================
// Knowledge
// ============================================================
export function getRegulatoryDocuments(scenarioId?: string) {
  if (scenarioId) {
    return regulatoryDocuments.filter(d => d.scenarioIds.includes(scenarioId))
  }
  return regulatoryDocuments
}

export function getBusinessTerms(scenarioId?: string) {
  if (scenarioId) {
    return businessTerms.filter(t => t.scenarioIds.includes(scenarioId))
  }
  return businessTerms
}

export function getCaseExperiences(scenarioId?: string) {
  if (scenarioId) {
    return caseExperiences.filter(c => c.scenarioId === scenarioId)
  }
  return caseExperiences
}

// ============================================================
// Dashboard Stats (P01)
// ============================================================
export function getDashboardStats(): DashboardStats {
  // All stats are deterministic, computed from fixed fixture data
  const referenceDate = '2026-08-02'

  const formalResults = results.filter(r => r.resultNature === '正式结果')
  const todayFormal = formalResults.filter(r => r.formationTime.startsWith(referenceDate))

  const activeClues = clues.filter(c => c.stage !== '已办结')
  const todayClues = clues.filter(c => c.formationTime.startsWith(referenceDate))

  const entitiesWithActiveClues = entities.filter(e => e.activeClueCount > 0)
  const entitiesWithMultiScenarios = entities.filter(e => e.involvedScenarioCount >= 3)

  const totalScenarios = scenarios.length
  const normalScenarios = scenarios.filter(s => s.runStatus === '正常')
  const affectedScenarios = scenarios.filter(s => s.runStatus === '部分受影响')
  const unmonitorableScenarios = scenarios.filter(s => s.runStatus === '暂不可监测')

  return {
    newFormalResults: todayFormal.length,
    newFormalResultsChange: 0,
    newClues: todayClues.length,
    newCluesSystem: todayClues.filter(c => c.source === '系统监测').length,
    newCluesOther: todayClues.filter(c => c.source !== '系统监测').length,
    activeClues: activeClues.length,
    pendingVerify: activeClues.filter(c => c.stage === '待核实').length,
    verifying: activeClues.filter(c => c.stage === '核实中').length,
    nearingDeadline: activeClues.filter(c => c.deadlineStatus === '临期').length,
    overdue: activeClues.filter(c => c.deadlineStatus === '已超期').length,
    involvedEntities: entitiesWithActiveClues.length + entitiesWithMultiScenarios.length,
    entitiesWithActiveClues: entitiesWithActiveClues.length,
    entitiesWithMultiScenarios: entitiesWithMultiScenarios.length,
    dataUpdateTime: '2026-08-02T18:10:00+08:00',
    scenarioRunSummary: {
      total: totalScenarios,
      normal: normalScenarios.length,
      affected: affectedScenarios.length,
      unmonitorable: unmonitorableScenarios.length,
    },
  }
}
