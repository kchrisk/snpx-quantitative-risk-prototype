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
  EntityAccount,
  EntityRelation,
  EntityMaterial,
  EntityImportantRecord,
  EntityProfile,
  EntityRelationKind,
} from '@/domains/types'
import { scenarios } from './fixtures/scenarios'
import { results } from './fixtures/results'
import { clues } from './fixtures/clues'
import { entities } from './fixtures/entities'
import { dataRecords } from './fixtures/data-records'
import { dataIssues } from './fixtures/data-issues'
import { formalRules, candidateRules, comparisonRefs } from './fixtures/rules'
import { regulatoryDocuments, businessTerms, caseExperiences } from './fixtures/knowledge'
import { entityAccounts, entityRelations, entityMaterials, entityImportantRecords } from './fixtures/entity-relations'
import { getTimeRangeBounds, type TimeRange } from '@/config/filter-options'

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

  // 派生统计统一从 results/clues 实时计算（近7天正式结果口径），
  // 保证 P01 驾驶舱与 P05 画像列表数字一致，不依赖主体 fixture 的手写计数。
  return filtered.map(e => enrichEntity(e, '近7天'))
}

export function getEntityById(id: string): MarketEntity | undefined {
  return entities.find(e => e.id === id)
}

// ============================================================
// Entity Accounts / Relations / Materials
// ============================================================
export function getEntityAccounts(entityId: string): EntityAccount[] {
  return entityAccounts.filter(a => a.entityId === entityId)
}

export function getEntityAccountById(id: string): EntityAccount | undefined {
  return entityAccounts.find(a => a.id === id)
}

export function getEntityRelations(
  entityId: string,
  kind?: EntityRelationKind,
): EntityRelation[] {
  let list = entityRelations.filter(r => r.entityId === entityId)
  if (kind) list = list.filter(r => r.kind === kind)
  return list
}

export function getEntityRelationById(id: string): EntityRelation | undefined {
  return entityRelations.find(r => r.id === id)
}

export function getEntityMaterials(entityId: string): EntityMaterial[] {
  return entityMaterials.filter(m => m.entityId === entityId)
}

export function getEntityImportantRecords(entityId: string): EntityImportantRecord[] {
  return entityImportantRecords
    .filter(r => r.entityId === entityId)
    .sort((a, b) => b.time.localeCompare(a.time))
}

/** 与当前主体相关的其他主体（去重） */
export function getRelatedEntities(entityId: string): MarketEntity[] {
  const relatedIds = new Set<string>()
  for (const r of getEntityRelations(entityId, '主体—其他主体')) relatedIds.add(r.targetId)
  for (const e of entities) {
    if (e.relatedEntityIds?.includes(entityId)) relatedIds.add(e.id)
  }
  return Array.from(relatedIds)
    .map(id => getEntityById(id))
    .filter((e): e is MarketEntity => Boolean(e))
}

// ============================================================
// Entity Derived Stats & Aggregation (P05 / D04)
// 顶部统计与列表数量均从 results / clues / dataRecords 实时计算，
// 试算结果不计入正式结果数量。
// ============================================================
export interface EntityDerivedStats {
  /** 时间范围内正式结果数量（当前有效版本，试算不计入） */
  recentResultCount: number
  involvedScenarioCount: number
  involvedScenarioIds: string[]
  activeClueCount: number
  historicalClueCount: number
  activeOverdueClueCount: number
  activeNearingClueCount: number
  /** 时间范围内业务记录（申报/成交/访问）活动次数 */
  recentTradeActivityCount: number
  lastTradeTime?: string
  lastSubmissionTime?: string
  lastTradeResultTime?: string
  lastSystemAccessTime?: string
}

export function getEntityDerivedStats(
  entityId: string,
  range: TimeRange = '近7天',
): EntityDerivedStats {
  const bounds = getTimeRangeBounds(range)

  const entityResults = results.filter(r => r.entityId === entityId)
  const formal = entityResults
    .filter(r => r.resultNature === '正式结果')
    .filter(r => r.formationTime >= bounds.from && r.formationTime <= bounds.to)
  const superseded = new Set(formal.map(r => r.previousVersionId).filter(Boolean) as string[])
  const formalCurrent = formal.filter(r => !superseded.has(r.id))

  const involvedScenarioIds = Array.from(new Set(formalCurrent.map(r => r.scenarioId))).sort()
  const active = clues.filter(c => c.entityId === entityId && c.stage !== '已办结')
  const closed = clues.filter(c => c.entityId === entityId && c.stage === '已办结')

  const records = dataRecords
    .filter(r => r.entityId === entityId)
    .filter(r => r.operationTime >= bounds.from && r.operationTime <= bounds.to)

  const maxTime = (list: MonitoringDataRecord[]): string | undefined => {
    if (list.length === 0) return undefined
    return list.map(r => r.operationTime).sort().reverse()[0]
  }

  return {
    recentResultCount: formalCurrent.length,
    involvedScenarioCount: involvedScenarioIds.length,
    involvedScenarioIds,
    activeClueCount: active.length,
    historicalClueCount: closed.length,
    activeOverdueClueCount: active.filter(c => c.deadlineStatus === '已超期').length,
    activeNearingClueCount: active.filter(c => c.deadlineStatus === '临期').length,
    recentTradeActivityCount: records.length,
    lastTradeTime: maxTime(records),
    lastSubmissionTime: maxTime(records.filter(r => r.category === '交易申报')),
    lastTradeResultTime: maxTime(records.filter(r => r.category === '成交与出清')),
    lastSystemAccessTime: maxTime(records.filter(r => r.category === '系统访问')),
  }
}

export type EnrichedEntity = MarketEntity & EntityDerivedStats

function enrichEntity(e: MarketEntity, range: TimeRange): EnrichedEntity {
  return { ...e, ...getEntityDerivedStats(e.id, range) }
}

export interface EntityListFilter {
  type?: string
  marketStatus?: string
  market?: string
  scenarioId?: string
  hasResults?: '1' | '0'
  hasActiveClues?: '1' | '0'
  scenarioCount?: string
  dataStatus?: string
  keyword?: string
  timeRange?: TimeRange
}

/** P05 列表：真实作用于 fixtures 的筛选 + 派生统计 */
export function getEntitiesByFilter(filter?: EntityListFilter): EnrichedEntity[] {
  const range = filter?.timeRange ?? '近7天'

  const base = entities.filter(e => {
    if (filter?.type && e.type !== filter.type) return false
    if (filter?.marketStatus && e.marketStatus !== filter.marketStatus) return false
    if (filter?.dataStatus && e.dataStatus !== filter.dataStatus) return false
    if (filter?.market && !e.markets.includes(filter.market)) return false
    if (filter?.keyword) {
      const q = filter.keyword.toLowerCase()
      const accounts = getEntityAccounts(e.id)
      const rels = getEntityRelations(e.id)
      const hits =
        e.name.toLowerCase().includes(q) ||
        e.creditCode.toLowerCase().includes(q) ||
        e.registrationNumber.toLowerCase().includes(q) ||
        accounts.some(a => a.accountCode.toLowerCase().includes(q)) ||
        rels.some(
          r => r.kind === '主体—代理机构' && r.targetName.toLowerCase().includes(q),
        )
      if (!hits) return false
    }
    if (filter?.scenarioId) {
      const hasScenario = results.some(
        r => r.entityId === e.id && r.scenarioId === filter.scenarioId,
      )
      if (!hasScenario) return false
    }
    return true
  })

  const enriched = base.map(e => enrichEntity(e, range))

  return enriched.filter(e => {
    if (filter?.hasResults === '1' && e.recentResultCount === 0) return false
    if (filter?.hasResults === '0' && e.recentResultCount > 0) return false
    if (filter?.hasActiveClues === '1' && e.activeClueCount === 0) return false
    if (filter?.hasActiveClues === '0' && e.activeClueCount > 0) return false
    if (filter?.scenarioCount) {
      const n = Number(filter.scenarioCount)
      if (!Number.isNaN(n) && e.involvedScenarioCount < n) return false
    }
    return true
  })
}

/** P05 顶部统计：随筛选条件变化，从 fixtures 实时计算 */
export function getEntityListStats(filter?: EntityListFilter) {
  const range = filter?.timeRange ?? '近7天'
  const bounds = getTimeRangeBounds(range)

  const list = getEntitiesByFilter({ ...filter, hasResults: undefined, hasActiveClues: undefined })
  const total = list.length

  const activeRecordEntityIds = new Set(
    dataRecords
      .filter(r => r.entityId && r.operationTime >= bounds.from && r.operationTime <= bounds.to)
      .map(r => r.entityId),
  )
  const withActivity = list.filter(e => activeRecordEntityIds.has(e.id)).length
  const withResults = list.filter(e => e.recentResultCount > 0).length
  const withActiveClues = list.filter(e => e.activeClueCount > 0).length
  const multiScenario = list.filter(e => e.involvedScenarioCount >= 3).length

  return { total, withActivity, withResults, withActiveClues, multiScenario }
}

/**
 * P05 默认排序：存在已超期在办线索 → 存在其他在办线索 → 近期涉及多个场景
 * → 近期新增结果 → 其他正常参与主体。排序只表示查看顺序，不构成风险排名。
 */
export function sortEntitiesByPriority(list: EnrichedEntity[]): EnrichedEntity[] {
  const score = (e: EnrichedEntity): number => {
    if (e.activeOverdueClueCount > 0) return 0
    if (e.activeClueCount > 0) return 1
    if (e.involvedScenarioCount >= 3) return 2
    if (e.recentResultCount > 0) return 3
    return 4
  }
  return [...list].sort((a, b) => {
    const sa = score(a)
    const sb = score(b)
    if (sa !== sb) return sa - sb
    return a.id.localeCompare(b.id)
  })
}

// ============================================================
// Entity Profile (D04) & Behavior Aggregation
// ============================================================

/** 近7天 vs 近30天申报行为：修改/撤回/申报次数与日均比较 */
export function getEntityBehaviorChanges(entityId: string, range: TimeRange = '近7天'): string[] {
  const days = range === '近30天' ? 30 : 7
  const bounds = getTimeRangeBounds(range)
  const monthBounds = getTimeRangeBounds('近30天')

  const countOps = (from: string, to: string, types: string[]): number =>
    dataRecords.filter(
      r =>
        r.entityId === entityId &&
        r.category === '交易申报' &&
        r.operationTime >= from &&
        r.operationTime <= to &&
        types.some(t => r.operationType.includes(t)),
    ).length

  const changes: string[] = []

  const submit7 = countOps(bounds.from, bounds.to, ['初始', '重新申报'])
  const modify7 = countOps(bounds.from, bounds.to, ['修改'])
  const withdraw7 = countOps(bounds.from, bounds.to, ['撤单', '撤回'])

  if (modify7 >= 3) {
    const modify30 = countOps(monthBounds.from, monthBounds.to, ['修改'])
    const avg30 = Math.round((modify30 / 30) * 10) / 10
    const avg7 = Math.round((modify7 / days) * 10) / 10
    if (avg7 > avg30) {
      changes.push(`近${days}天日均申报修改次数为${avg7}次，高于近30日平均值${avg30}次。`)
    }
  }
  if (withdraw7 >= 3) changes.push(`近${days}天撤回次数为${withdraw7}次，撤回行为较频繁。`)
  if (submit7 >= 10) changes.push(`近${days}天累计申报操作${submit7}次。`)

  const entity = getEntityById(entityId)
  if (entity?.behaviorChangeSummary) changes.push(entity.behaviorChangeSummary)

  return changes
}

/** 持续性 / 重复性 / 跨场景事实：来自已有结果聚合，不新建结果 */
export function getEntityPersistenceFacts(entityId: string, range: TimeRange = '近30天'): string[] {
  const bounds = getTimeRangeBounds(range)
  const entityResults = results
    .filter(r => r.entityId === entityId && r.resultNature === '正式结果')
    .filter(r => r.formationTime >= bounds.from && r.formationTime <= bounds.to)
  const superseded = new Set(entityResults.map(r => r.previousVersionId).filter(Boolean) as string[])
  const current = entityResults.filter(r => !superseded.has(r.id))

  const facts: string[] = []

  // 重复性：同一场景在范围内形成多条结果
  const byScenario = new Map<string, MonitoringResult[]>()
  for (const r of current) {
    const arr = byScenario.get(r.scenarioId) ?? []
    arr.push(r)
    byScenario.set(r.scenarioId, arr)
  }
  for (const [scenarioId, list] of byScenario) {
    if (list.length >= 2) {
      const scene = getScenarioById(scenarioId)
      facts.push(`近${range === '近30天' ? 30 : 7}天内在“${scene?.name ?? scenarioId}”场景形成${list.length}条正式结果。`)
    }
  }

  // 持续性：同一场景在多个交易日内形成结果
  const byDay = (list: MonitoringResult[]) => Array.from(new Set(list.map(r => r.formationTime.slice(0, 10)))).length
  for (const [scenarioId, list] of byScenario) {
    if (byDay(list) >= 3 && list.length >= 2) {
      facts.push(`“${getScenarioById(scenarioId)?.name ?? scenarioId}”场景在${byDay(list)}个交易日内形成关注结果。`)
    }
  }

  // 跨场景：同一交易日形成多个场景结果
  const dayScenarios = new Map<string, Set<string>>()
  for (const r of current) {
    const day = r.formationTime.slice(0, 10)
    const set = dayScenarios.get(day) ?? new Set<string>()
    set.add(r.scenarioId)
    dayScenarios.set(day, set)
  }
  for (const [day, set] of dayScenarios) {
    if (set.size >= 2) {
      const names = Array.from(set)
        .map(id => getScenarioById(id)?.name ?? id)
        .slice(0, 3)
      facts.push(`同一交易日（${day}）同时涉及${names.join('和')}等多个场景。`)
    }
  }

  return Array.from(new Set(facts))
}

/** 当前最重要事项：只返回优先级最高的一项 */
export function resolveEntityTopAttention(entityId: string, range: TimeRange = '近7天'): EntityProfile['topAttention'] {
  const stats = getEntityDerivedStats(entityId, range)
  const active = clues
    .filter(c => c.entityId === entityId && c.stage !== '已办结')
    .sort((a, b) => b.formationTime.localeCompare(a.formationTime))

  // 1. 超期线索
  const overdue = active.find(c => c.deadlineStatus === '已超期')
  if (overdue) {
    return {
      type: '超期线索',
      text: `存在1条已超期在办异常行为线索（${overdue.id}），办理期限已过，处于${overdue.stage}阶段。`,
      linkHref: `/clues/${overdue.id}`,
    }
  }
  // 2. 临期线索
  const nearing = active.find(c => c.deadlineStatus === '临期')
  if (nearing) {
    return {
      type: '临期线索',
      text: `存在1条临近期限的在办异常行为线索（${nearing.id}），办理期限为${nearing.deadline}，处于${nearing.stage}阶段。`,
      linkHref: `/clues/${nearing.id}`,
    }
  }
  // 3. 其他在办线索
  if (active.length > 0) {
    const first = active[0]
    return {
      type: '在办线索',
      text: `当前存在${active.length}条在办异常行为线索，其中${first.id}处于${first.stage}阶段，办理期限为${first.deadline}。`,
      linkHref: `/clues/${first.id}`,
    }
  }
  // 4. 新形成且达到线索生成条件的结果
  const bounds = getTimeRangeBounds(range)
  const reach = results
    .filter(
      r =>
        r.entityId === entityId &&
        r.resultNature === '正式结果' &&
        r.judgement === '达到线索生成条件' &&
        r.formationTime >= bounds.from &&
        r.formationTime <= bounds.to,
    )
    .sort((a, b) => b.formationTime.localeCompare(a.formationTime))
  if (reach.length > 0) {
    const first = reach[0]
    return {
      type: '达到线索条件',
      text: `近期形成${reach.length}条达到线索生成条件的风险监测结果，最新一条为${first.id}。`,
      linkHref: `/monitoring-results/${first.id}`,
    }
  }
  // 5. 多场景或持续性结果
  if (stats.involvedScenarioCount >= 2) {
    return {
      type: '多场景结果',
      text: `近期在${stats.involvedScenarioCount}个风险监测场景形成${stats.recentResultCount}条正式结果。`,
    }
  }
  // 6. 明显行为变化
  const changes = getEntityBehaviorChanges(entityId, range)
  if (changes.length > 0) {
    return { type: '行为变化', text: changes[0] }
  }
  // 7. 暂无
  return { type: '暂无', text: '当前暂无需要优先办理的事项。' }
}

/** 主体画像聚合：D04 第一屏与页签共用 */
export function getEntityProfile(entityId: string, range: TimeRange = '近7天'): EntityProfile {
  const stats = getEntityDerivedStats(entityId, range)
  const monthBounds = getTimeRangeBounds('近30天')

  const formal30 = results
    .filter(r => r.entityId === entityId && r.resultNature === '正式结果')
    .filter(r => r.formationTime >= monthBounds.from && r.formationTime <= monthBounds.to)
  const superseded = new Set(formal30.map(r => r.previousVersionId).filter(Boolean) as string[])
  const formal30Current = formal30.filter(r => !superseded.has(r.id))

  const accounts = getEntityAccounts(entityId)
  const relations = getEntityRelations(entityId)
  const related = getRelatedEntities(entityId)

  const reachCondition = results.filter(
    r => r.entityId === entityId && r.resultNature === '正式结果' && r.judgement === '达到线索生成条件',
  ).length
  const followUp = results.filter(
    r => r.entityId === entityId && r.resultNature === '正式结果' && r.judgement === '关注结果',
  ).length

  return {
    entityId,
    recentTradeActivityCount: stats.recentTradeActivityCount,
    lastTradeTime: stats.lastTradeTime,
    lastSubmissionTime: stats.lastSubmissionTime,
    lastTradeResultTime: stats.lastTradeResultTime,
    lastSystemAccessTime: stats.lastSystemAccessTime,
    activeAccountCount: accounts.filter(a => a.status === '有效').length,
    relationCount: relations.length,
    relatedEntityCount: related.length,
    overdueClueCount: stats.activeOverdueClueCount,
    nearingDeadlineClueCount: stats.activeNearingClueCount,
    formalResult7d: stats.recentResultCount,
    formalResult30d: formal30Current.length,
    reachConditionCount: reachCondition,
    followUpCount: followUp,
    persistenceFacts: getEntityPersistenceFacts(entityId, range),
    behaviorChanges: getEntityBehaviorChanges(entityId, range),
    topAttention: resolveEntityTopAttention(entityId, range),
  }
}

/** D04 风险监测页签：场景分布（正式结果，试算单独统计） */
export function getEntityScenarioDistribution(entityId: string, range: TimeRange = '近7天') {
  const bounds = getTimeRangeBounds(range)
  const list = results
    .filter(r => r.entityId === entityId && r.resultNature === '正式结果')
    .filter(r => r.formationTime >= bounds.from && r.formationTime <= bounds.to)
  const superseded = new Set(list.map(r => r.previousVersionId).filter(Boolean) as string[])
  const current = list.filter(r => !superseded.has(r.id))

  const byScenario = new Map<string, MonitoringResult[]>()
  for (const r of current) {
    const arr = byScenario.get(r.scenarioId) ?? []
    arr.push(r)
    byScenario.set(r.scenarioId, arr)
  }
  return Array.from(byScenario.entries())
    .map(([scenarioId, resultsList]) => {
      const latest = resultsList.sort((a, b) => b.formationTime.localeCompare(a.formationTime))[0]
      return {
        scenarioId,
        scenarioName: getScenarioById(scenarioId)?.name ?? scenarioId,
        resultCount: resultsList.length,
        latestTime: latest?.formationTime,
        destination: latest?.destination ?? '—',
        generatedClueCount: resultsList.filter(r => r.associatedClueId).length,
      }
    })
    .sort((a, b) => b.resultCount - a.resultCount || a.scenarioId.localeCompare(b.scenarioId))
}

/** D04 市场行为：按日聚合申报/修改/撤回/成交次数 */
export function getEntityDailyBehavior(entityId: string, range: TimeRange = '近7天') {
  const bounds = getTimeRangeBounds(range)
  const records = dataRecords
    .filter(r => r.entityId === entityId)
    .filter(r => r.operationTime >= bounds.from && r.operationTime <= bounds.to)

  const byDay = new Map<string, { submit: number; modify: number; withdraw: number; trade: number; access: number }>()
  for (const r of records) {
    const day = r.operationTime.slice(0, 10)
    const entry = byDay.get(day) ?? { submit: 0, modify: 0, withdraw: 0, trade: 0, access: 0 }
    if (r.category === '交易申报') {
      if (r.operationType.includes('修改')) entry.modify++
      else if (r.operationType.includes('撤') || r.operationType.includes('撤回')) entry.withdraw++
      else entry.submit++
    } else if (r.category === '成交与出清') entry.trade++
    else if (r.category === '系统访问') entry.access++
    byDay.set(day, entry)
  }
  return Array.from(byDay.entries())
    .map(([date, v]) => ({ date: date.slice(5), ...v }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

/** D04 市场行为：申报/修改/撤回/成交/访问 分类汇总 */
export function getEntityBehaviorSummary(entityId: string, range: TimeRange = '近7天') {
  const bounds = getTimeRangeBounds(range)
  const records = dataRecords
    .filter(r => r.entityId === entityId)
    .filter(r => r.operationTime >= bounds.from && r.operationTime <= bounds.to)

  const submission = records.filter(r => r.category === '交易申报')
  const trades = records.filter(r => r.category === '成交与出清')
  const access = records.filter(r => r.category === '系统访问')

  const submitCount = submission.filter(r => r.operationType.includes('初始') || r.operationType.includes('重新')).length
  const modifyCount = submission.filter(r => r.operationType.includes('修改')).length
  const withdrawCount = submission.filter(r => r.operationType.includes('撤') || r.operationType.includes('撤回')).length

  const priceValues = trades
    .map(r => r.price ?? r.rawFields['出清价'])
    .filter((v): v is string => Boolean(v) && v !== '—')
    .map(Number)
  const quantityValues = trades
    .map(r => r.quantity ?? r.rawFields['中标量'])
    .filter((v): v is string => Boolean(v) && !Number.isNaN(Number(v)))
    .map(Number)

  const counterparties = new Map<string, number>()
  for (const r of trades) {
    const name = r.counterpartyName ?? r.rawFields['交易对手'] ?? '市场出清'
    counterparties.set(name, (counterparties.get(name) ?? 0) + 1)
  }

  return {
    submitCount,
    modifyCount,
    withdrawCount,
    submissionQuantity: submission
      .map(r => r.quantity ?? r.rawFields['电量'])
      .filter((v): v is string => Boolean(v) && !Number.isNaN(Number(v)))
      .map(Number)
      .reduce((a, b) => a + b, 0),
    tradeCount: trades.length,
    tradeQuantity: quantityValues.reduce((a, b) => a + b, 0),
    avgPrice: priceValues.length ? Math.round((priceValues.reduce((a, b) => a + b, 0) / priceValues.length) * 10) / 10 : undefined,
    accessCount: access.length,
    failCount: access.filter(r => r.businessStatus.includes('异常') || r.businessStatus.includes('失败')).length,
    unauthorizedCount: access.filter(r => r.businessStatus.includes('越权') || r.businessStatus.includes('异常')).length,
    topCounterparties: Array.from(counterparties.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5),
  }
}

/** 市场运行参考：某主体所在市场的参考数据（同场均价等） */
export function getEntityMarketReferences(entityId: string, range: TimeRange = '近7天') {
  const entity = getEntityById(entityId)
  if (!entity) return []
  const bounds = getTimeRangeBounds(range)
  return dataRecords
    .filter(r => r.category === '市场运行参考')
    .filter(r => r.operationTime >= bounds.from && r.operationTime <= bounds.to)
    .filter(r => r.entityId === '' || r.entityId === entityId)
}

// ============================================================
// Record Chains (P06 申报操作链)
// ============================================================
export interface RecordChainNode {
  record: MonitoringDataRecord
  chainIndex: number
}

/** 将某主体的申报/成交记录按 previousRecordId/nextRecordId 串联为完整操作链 */
export function getEntityRecordChains(entityId: string, category: '交易申报' | '成交与出清' = '交易申报'): MonitoringDataRecord[][] {
  const list = dataRecords.filter(r => r.entityId === entityId && r.category === category)
  const byId = new Map(list.map(r => [r.id, r]))

  const chains: MonitoringDataRecord[][] = []
  const visited = new Set<string>()

  for (const rec of list) {
    if (visited.has(rec.id)) continue
    // 只从链头开始
    if (rec.previousRecordId && byId.has(rec.previousRecordId)) continue
    const chain: MonitoringDataRecord[] = []
    let cur: MonitoringDataRecord | undefined = rec
    while (cur && byId.has(cur.id)) {
      if (visited.has(cur.id)) break
      visited.add(cur.id)
      chain.push(cur)
      cur = cur.nextRecordId ? byId.get(cur.nextRecordId) : undefined
    }
    if (chain.length > 0) chains.push(chain)
  }
  return chains.sort((a, b) => (b[b.length - 1]?.operationTime ?? '').localeCompare(a[a.length - 1]?.operationTime ?? ''))
}

/** 查找包含指定记录的操作链 */
export function getRecordChainByRecordId(recordId: string): MonitoringDataRecord[] {
  const record = dataRecords.find(r => r.id === recordId)
  if (!record) return []
  for (const chain of getEntityRecordChains(record.entityId, record.category as '交易申报' | '成交与出清')) {
    if (chain.some(r => r.id === recordId)) return chain
  }
  return [record]
}

// ============================================================
// P06 分类查询
// ============================================================
export interface EntityAccountFilter {
  entityId?: string
  entityType?: string
  accountCode?: string
  operatorName?: string
  agencyName?: string
  relationStatus?: string
}

export function queryEntityAccounts(filter?: EntityAccountFilter): EntityAccount[] {
  let list = [...entityAccounts]
  if (filter?.entityId) list = list.filter(a => a.entityId === filter.entityId)
  if (filter?.accountCode) {
    const q = filter.accountCode.toLowerCase()
    list = list.filter(a => a.accountCode.toLowerCase().includes(q))
  }
  if (filter?.operatorName) list = list.filter(a => a.operatorName.includes(filter.operatorName!))
  if (filter?.agencyName) list = list.filter(a => (a.agencyName ?? '').includes(filter.agencyName!))
  if (filter?.relationStatus) list = list.filter(a => a.relationStatus === filter.relationStatus)
  if (filter?.entityType) {
    list = list.filter(a => entities.find(e => e.id === a.entityId)?.type === filter.entityType)
  }
  return list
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
  /** 关键词：匹配记录编号、主体、操作类型、摘要、账号 */
  keyword?: string
  /** 操作账号或凭证 */
  operationAccount?: string
  /** 指定主体ID集合（用于“主体与账号”分类跨账号查询） */
  entityIds?: string[]
}

export function getDataRecords(filter?: DataRecordFilter): MonitoringDataRecord[] {
  let filtered = [...dataRecords]

  if (filter?.category) filtered = filtered.filter(r => r.category === filter.category)
  if (filter?.entityId) filtered = filtered.filter(r => r.entityId === filter.entityId)
  if (filter?.entityIds && filter.entityIds.length > 0) {
    filtered = filtered.filter(r => r.entityId && filter.entityIds!.includes(r.entityId))
  }
  if (filter?.operationType) filtered = filtered.filter(r => r.operationType === filter.operationType)
  if (filter?.businessStatus) filtered = filtered.filter(r => r.businessStatus === filter.businessStatus)
  if (filter?.associatedResultId) filtered = filtered.filter(r => r.associatedResultIds.includes(filter.associatedResultId!))
  if (filter?.associatedClueId) filtered = filtered.filter(r => r.associatedClueIds.includes(filter.associatedClueId!))
  if (filter?.operationAccount) filtered = filtered.filter(r => (r.operationAccount ?? '').includes(filter.operationAccount!))
  if (filter?.keyword) {
    const q = filter.keyword.toLowerCase()
    filtered = filtered.filter(
      r =>
        r.id.toLowerCase().includes(q) ||
        r.entityName.toLowerCase().includes(q) ||
        r.operationType.toLowerCase().includes(q) ||
        r.detailSummary.toLowerCase().includes(q) ||
        (r.operationAccount ?? '').toLowerCase().includes(q),
    )
  }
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

  // 派生统计来自 getEntities()（近7天正式结果口径），与 P05 一致
  const allEntities = getEntities()
  const entitiesWithActiveClues = allEntities.filter(e => e.activeClueCount > 0)
  const entitiesWithMultiScenarios = allEntities.filter(e => e.involvedScenarioCount >= 3)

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
