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
export function getScenarios(): MonitoringScenario[] {
  return scenarios
}

export function getScenarioById(id: string): MonitoringScenario | undefined {
  return scenarios.find(s => s.id === id)
}

// ============================================================
// Results
// ============================================================
export interface ResultFilter {
  scenarioId?: string
  entityId?: string
  resultNature?: '正式结果' | '试算结果'
  judgement?: string
  dataStatus?: string
  associatedClueId?: string
  dateFrom?: string
  dateTo?: string
}

export function getResults(filter?: ResultFilter): MonitoringResult[] {
  let filtered = [...results]

  if (filter?.scenarioId) {
    filtered = filtered.filter(r => r.scenarioId === filter.scenarioId)
  }
  if (filter?.entityId) {
    filtered = filtered.filter(r => r.entityId === filter.entityId)
  }
  if (filter?.resultNature) {
    filtered = filtered.filter(r => r.resultNature === filter.resultNature)
  }
  if (filter?.judgement) {
    filtered = filtered.filter(r => r.judgement === filter.judgement)
  }
  if (filter?.dataStatus) {
    filtered = filtered.filter(r => r.dataStatus === filter.dataStatus)
  }
  if (filter?.associatedClueId) {
    filtered = filtered.filter(r => r.associatedClueId === filter.associatedClueId)
  }
  if (filter?.dateFrom) {
    filtered = filtered.filter(r => r.formationTime >= filter.dateFrom!)
  }
  if (filter?.dateTo) {
    filtered = filtered.filter(r => r.formationTime <= filter.dateTo!)
  }

  // Sort by formation time descending
  filtered.sort((a, b) => b.formationTime.localeCompare(a.formationTime))
  return filtered
}

export function getResultById(id: string): MonitoringResult | undefined {
  return results.find(r => r.id === id)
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
  dateFrom?: string
  dateTo?: string
}

export function getClues(filter?: ClueFilter): AbnormalBehaviorClue[] {
  let filtered = [...clues]

  if (filter?.scenarioId) {
    filtered = filtered.filter(c => c.scenarioId === filter.scenarioId)
  }
  if (filter?.entityId) {
    filtered = filtered.filter(c => c.entityId === filter.entityId)
  }
  if (filter?.stage) {
    filtered = filtered.filter(c => c.stage === filter.stage)
  }
  if (filter?.source) {
    filtered = filtered.filter(c => c.source === filter.source)
  }
  if (filter?.recognitionResult) {
    filtered = filtered.filter(c => c.recognitionResult === filter.recognitionResult)
  }
  if (filter?.deadlineStatus) {
    filtered = filtered.filter(c => c.deadlineStatus === filter.deadlineStatus)
  }
  if (filter?.dateFrom) {
    filtered = filtered.filter(c => c.formationTime >= filter.dateFrom!)
  }
  if (filter?.dateTo) {
    filtered = filtered.filter(c => c.formationTime <= filter.dateTo!)
  }

  filtered.sort((a, b) => b.formationTime.localeCompare(a.formationTime))
  return filtered
}

export function getClueById(id: string): AbnormalBehaviorClue | undefined {
  return clues.find(c => c.id === id)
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

  if (filter?.type) {
    filtered = filtered.filter(e => e.type === filter.type)
  }
  if (filter?.marketStatus) {
    filtered = filtered.filter(e => e.marketStatus === filter.marketStatus)
  }
  if (filter?.dataStatus) {
    filtered = filtered.filter(e => e.dataStatus === filter.dataStatus)
  }
  if (filter?.region) {
    filtered = filtered.filter(e => e.region === filter.region)
  }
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

  if (filter?.category) {
    filtered = filtered.filter(r => r.category === filter.category)
  }
  if (filter?.entityId) {
    filtered = filtered.filter(r => r.entityId === filter.entityId)
  }
  if (filter?.operationType) {
    filtered = filtered.filter(r => r.operationType === filter.operationType)
  }
  if (filter?.businessStatus) {
    filtered = filtered.filter(r => r.businessStatus === filter.businessStatus)
  }
  if (filter?.associatedResultId) {
    filtered = filtered.filter(r => r.associatedResultIds.includes(filter.associatedResultId!))
  }
  if (filter?.associatedClueId) {
    filtered = filtered.filter(r => r.associatedClueIds.includes(filter.associatedClueId!))
  }
  if (filter?.dateFrom) {
    filtered = filtered.filter(r => r.operationTime >= filter.dateFrom!)
  }
  if (filter?.dateTo) {
    filtered = filtered.filter(r => r.operationTime <= filter.dateTo!)
  }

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

  if (filter?.type) {
    filtered = filtered.filter(d => d.type === filter.type)
  }
  if (filter?.status) {
    filtered = filtered.filter(d => d.status === filter.status)
  }
  if (filter?.impactLevel) {
    filtered = filtered.filter(d => d.impactLevel === filter.impactLevel)
  }
  if (filter?.affectedScenarioId) {
    filtered = filtered.filter(d => d.affectedScenarioIds.includes(filter.affectedScenarioId!))
  }
  if (filter?.dateFrom) {
    filtered = filtered.filter(d => d.discoveryTime >= filter.dateFrom!)
  }
  if (filter?.dateTo) {
    filtered = filtered.filter(d => d.discoveryTime <= filter.dateTo!)
  }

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
export function getDashboardStats(timeRange?: 'today' | 'week' | 'month'): DashboardStats {
  // All stats are deterministic, computed from fixed fixture data
  const referenceDate = '2026-08-02'

  const formalResults = results.filter(r => r.resultNature === '正式结果')
  const trialResults = results.filter(r => r.resultNature === '试算结果')

  // New formal results (today)
  const todayFormal = formalResults.filter(r => r.formationTime.startsWith(referenceDate))
  // Yesterday for comparison
  const yesterdayFormal = formalResults.filter(r => r.formationTime.startsWith('2026-08-01'))

  const newFormalResults = todayFormal.length
  const newFormalResultsChange = yesterdayFormal.length > 0
    ? Math.round(((newFormalResults - yesterdayFormal.length) / yesterdayFormal.length) * 100)
    : 0

  // Clue stats
  const systemClues = clues.filter(c => c.source === '系统监测')
  const otherClues = clues.filter(c => c.source !== '系统监测')
  const todayClues = clues.filter(c => c.formationTime.startsWith(referenceDate))

  const activeClues = clues.filter(c => c.stage !== '已办结')
  const pendingVerify = activeClues.filter(c => c.stage === '待核实')
  const verifying = activeClues.filter(c => c.stage === '核实中')
  const nearingDeadline = activeClues.filter(c => c.deadlineStatus === '临期')
  const overdue = activeClues.filter(c => c.deadlineStatus === '已超期')

  // Entity stats
  const entitiesWithActiveClues = entities.filter(e => e.activeClueCount > 0)
  const entitiesWithMultiScenarios = entities.filter(e => e.involvedScenarioCount >= 3)

  // Scenario run summary
  const totalScenarios = scenarios.length
  const normalScenarios = scenarios.filter(s => s.runStatus === '正常')
  const affectedScenarios = scenarios.filter(s => s.runStatus === '部分受影响')
  const unmonitorableScenarios = scenarios.filter(s => s.runStatus === '暂不可监测')

  return {
    newFormalResults,
    newFormalResultsChange,
    newClues: todayClues.length,
    newCluesSystem: todayClues.filter(c => c.source === '系统监测').length,
    newCluesOther: todayClues.filter(c => c.source !== '系统监测').length,
    activeClues: activeClues.length,
    pendingVerify: pendingVerify.length,
    verifying: verifying.length,
    nearingDeadline: nearingDeadline.length,
    overdue: overdue.length,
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
