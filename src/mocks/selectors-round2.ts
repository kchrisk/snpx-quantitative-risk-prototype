// ============================================================
// 第二轮 日常入口与列表页 选择器层
// 只筛选/聚合现有 Mock 业务对象，不修改输入、不写回、不新增业务对象。
// 所有跨页面数字必须通过本文件选择器派生，页面不得硬编码不一致数字。
// 排序只用于业务查看顺序，不构成风险排名。
// ============================================================

import type {
  AbnormalBehaviorClue,
  MonitoringResult,
  MonitoringScenario,
} from '@/domains/types'
import type { TimeRange } from '@/config/filter-options'
import { results } from './fixtures/results'
import { clues } from './fixtures/clues'
import { dataIssues } from './fixtures/data-issues'
import {
  getClues,
  getScenarios,
  getScenarioById,
  getEntitiesByFilter,
  type EnrichedEntity,
} from './selectors'
import { queryCandidateRules } from './selectors-deepened'
import { getTimeRangeBounds } from '@/config/filter-options'
import { getRiskCategoryForScenario, type RiskCategory } from '@/config/risk-categories'

// ============================================================
// 一、重点主体监测（P03）
// ============================================================

/** 是否符合“重点关注主体”判定：近期涉及正式结果/在办线索/预警处置/多场景等，不代表风险评级 */
function isFocusEntity(e: EnrichedEntity, range: TimeRange): boolean {
  const active = getClues({ entityId: e.id, tab: 'active' })
  if (active.length > 0) return true
  if (e.activeOverdueClueCount > 0 || e.activeNearingClueCount > 0) return true
  if (active.some(c => c.monitoringLevel === '一般' || c.monitoringLevel === '严重')) return true
  if (active.some(c => c.dataUpdateNotice)) return true
  if (active.some(c => c.source === '监管转办')) return true
  if (e.involvedScenarioCount >= 2) return true
  const bounds = getTimeRangeBounds(range)
  return results.some(
    r =>
      r.entityId === e.id &&
      r.resultNature === '正式结果' &&
      r.judgement === '达到线索生成条件' &&
      r.formationTime >= bounds.from &&
      r.formationTime <= bounds.to,
  )
}

/** 获取重点关注主体集合（按范围派生） */
export function getFocusEntities(range: TimeRange = '近7天'): EnrichedEntity[] {
  return getEntitiesByFilter({ timeRange: range }).filter(e => isFocusEntity(e, range))
}

export interface EntityFocusRow extends EnrichedEntity {
  isFocus: boolean
  /** 每个主体只展示一个最主要关注原因 */
  focusReason: string
  /** 近期达到线索条件结果数（正式） */
  reachConditionCount: number
  /** 在办线索各阶段（去重） */
  activeClueStages: string[]
  hasFormalWarning: boolean
  hasDataReverify: boolean
  /** 近期市场活动摘要 */
  activityText: string
}

/** 主体列表当前关注事项：只返回优先级最高的一项原因 */
export function resolveEntityRowAttention(e: EnrichedEntity, range: TimeRange): string {
  const active = getClues({ entityId: e.id, tab: 'active' })
  const overdue = active.filter(c => c.deadlineStatus === '已超期')
  if (overdue.length > 0) return `${overdue.length}条在办事项已超期`
  const severe = active.find(c => c.monitoringLevel === '严重')
  if (severe) return '存在正式严重预警线索'
  const reverify = active.find(c => c.dataUpdateNotice)
  if (reverify) return '来源数据更新，相关线索待重新核实'
  const nearing = active.filter(c => c.deadlineStatus === '临期')
  if (nearing.length > 0) return `${nearing.length}条在办事项即将到期`
  const pendingDisposal = active.find(c => c.stage === '已认定待处置')
  if (pendingDisposal) return '已认定，待制定分类处置措施'
  if (e.involvedScenarioCount >= 2) return `涉及${e.involvedScenarioCount}个风险监测场景`
  const bounds = getTimeRangeBounds(range)
  const reach = results.filter(
    r => r.entityId === e.id && r.resultNature === '正式结果' && r.judgement === '达到线索生成条件' && r.formationTime >= bounds.from && r.formationTime <= bounds.to,
  ).length
  if (reach > 0) return `近期${reach}条结果达到线索条件`
  if (active.length > 0) return `${active.length}条在办异常行为线索`
  if (e.recentResultCount > 0) return `近期形成${e.recentResultCount}条正式监测结果`
  if (e.marketStatus !== '正常参与') return '市场参与状态非正常参与'
  if (e.dataStatus !== '数据完整') return '部分数据待补充，可能影响关联分析'
  return '正常参与，暂无监测事项'
}

const FOCUS_VIEWS: Record<string, (e: EntityFocusRow, range: TimeRange) => boolean> = {
  'active-clues': e => e.activeClueCount > 0,
  'multi-scenario': e => e.involvedScenarioCount >= 2,
  'formal-warning': e => e.hasFormalWarning,
  deadline: e => e.activeOverdueClueCount > 0 || e.activeNearingClueCount > 0,
  reverify: e => e.hasDataReverify,
}

const ALL_ENTITY_VIEWS: Record<string, (e: EntityFocusRow, range: TimeRange) => boolean> = {
  'recent-activity': e => e.recentTradeActivityCount > 0,
  'recent-results': e => e.recentResultCount > 0,
  'active-clues': e => e.activeClueCount > 0,
  'no-matters': e => e.recentResultCount === 0 && e.activeClueCount === 0,
}

/** 主体列表行：含重点关注判定、关注原因与视图过滤 */
export function getEntityRows(
  tab: 'focus' | 'all',
  view: string,
  filter: { range?: TimeRange; keyword?: string; entityType?: string; marketStatus?: string; scenarioId?: string } = {},
): EntityFocusRow[] {
  const range = filter.range ?? '近7天'
  const base = getEntitiesByFilter({
    timeRange: range,
    type: filter.entityType,
    marketStatus: filter.marketStatus,
    scenarioId: filter.scenarioId,
  }).map(e => {
    const active = getClues({ entityId: e.id, tab: 'active' })
    const bounds = getTimeRangeBounds(range)
    return {
      ...e,
      isFocus: isFocusEntity(e, range),
      focusReason: resolveEntityRowAttention(e, range),
      reachConditionCount: results.filter(
        r => r.entityId === e.id && r.resultNature === '正式结果' && r.judgement === '达到线索生成条件' && r.formationTime >= bounds.from && r.formationTime <= bounds.to,
      ).length,
      activeClueStages: Array.from(new Set(active.map(c => c.stage))).sort(),
      hasFormalWarning: active.some(c => c.monitoringLevel === '一般' || c.monitoringLevel === '严重'),
      hasDataReverify: active.some(c => c.dataUpdateNotice),
      activityText:
        e.lastTradeTime
          ? `${e.markets.slice(0, 2).join('、') || '市场活动'}，最近交易${e.lastTradeTime.slice(5, 10)}`
          : '近期无市场交易活动',
    }
  })

  let out = base
  if (tab === 'focus') {
    out = out.filter(e => e.isFocus)
    if (view && FOCUS_VIEWS[view]) out = out.filter(e => FOCUS_VIEWS[view](e, range))
  } else {
    if (view && ALL_ENTITY_VIEWS[view]) out = out.filter(e => ALL_ENTITY_VIEWS[view](e, range))
  }
  if (filter.keyword) {
    const q = filter.keyword.toLowerCase()
    out = out.filter(e => e.name.toLowerCase().includes(q) || e.id.toLowerCase().includes(q) || e.registrationNumber.toLowerCase().includes(q))
  }
  return out
}

/** 重点关注主体排序：超期 → 严重预警 → 数据待复核 → 临期 → 已认定待处置 → 多场景 → 达到条件较多 → 其他 */
export function sortFocusEntities(list: EntityFocusRow[]): EntityFocusRow[] {
  const score = (e: EntityFocusRow): number => {
    if (e.activeOverdueClueCount > 0) return 0
    if (e.hasFormalWarning) return 1
    if (e.hasDataReverify) return 2
    if (e.activeNearingClueCount > 0) return 3
    if (e.activeClueStages.includes('已认定待处置')) return 4
    if (e.involvedScenarioCount >= 2) return 5
    if (e.reachConditionCount > 0) return 6
    return 7
  }
  return [...list].sort((a, b) => {
    const sa = score(a)
    const sb = score(b)
    if (sa !== sb) return sa - sb
    return a.id.localeCompare(b.id)
  })
}

/** 全部市场主体：按名称或统一业务顺序排列，不按风险高低 */
export function sortAllEntitiesByName(list: EntityFocusRow[]): EntityFocusRow[] {
  return [...list].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN') || a.id.localeCompare(b.id))
}

/** 顶部主体监测概况 */
export function getEntityMonitorSummary(range: TimeRange = '近7天') {
  const all = getEntitiesByFilter({ timeRange: range })
  const focus = all.filter(e => isFocusEntity(e, range))
  return {
    total: all.length,
    withFormalResults: all.filter(e => e.recentResultCount > 0).length,
    withActiveClues: all.filter(e => e.activeClueCount > 0).length,
    withMultiScenarios: all.filter(e => e.involvedScenarioCount >= 2).length,
    withDeadlineMatters: all.filter(e => e.activeOverdueClueCount > 0 || e.activeNearingClueCount > 0).length,
    focusCount: focus.length,
  }
}

// ============================================================
// 二、风险场景目录（P04）
// ============================================================

export interface ScenarioDirectoryRow {
  scenario: MonitoringScenario
  category?: RiskCategory
  ruleStatus: string
  runStatus: string
  /** 已生效场景：正式结果数（当前有效版本） */
  formalCount: number
  /** 达到线索条件结果数 */
  clueConditionCount: number
  /** 待核准场景：试算结果数 */
  trialCount: number
  /** 试算命中数 */
  trialHitCount: number
  /** 是否形成正式结果（已生效场景） */
  hasFormalResults: boolean
  activeClueCount: number
  /** 当前影响或办理情况摘要（只取最重要一项） */
  currentImpact: string
  /** 每行唯一主要操作 */
  primaryAction: { label: string; href: string }
}

function scenarioImpactSummary(s: MonitoringScenario, row: Omit<ScenarioDirectoryRow, 'currentImpact' | 'primaryAction'>): string {
  if (s.runStatus === '暂不可监测') {
    const issue = dataIssues.find(d => d.affectedScenarioIds.includes(s.id))
    return `影响：${issue?.summary ?? '关键数据缺失'}`
  }
  if (s.runStatus === '部分受影响') {
    const issue = dataIssues.find(d => d.affectedScenarioIds.includes(s.id))
    return `影响：${issue?.summary ?? '部分数据不完整'}`
  }
  if (s.ruleStatus === '未启用') return '尚未运行'
  const active = getClues({ scenarioId: s.id, tab: 'active' })
  const overdue = active.filter(c => c.deadlineStatus === '已超期')
  if (overdue.length > 0) return `在办线索${active.length}条（超期${overdue.length}条）`
  const severe = active.find(c => c.monitoringLevel === '严重')
  if (severe) return '存在正式严重预警线索'
  if (active.length > 0) return `在办线索：${active.length}条`
  if (s.ruleStatus === '待核准') return '试算待确认口径'
  if (row.hasFormalResults) return '近期有正式结果'
  return '—'
}

/** 场景目录行：规则状态与运行状态分开，正式与试算分开统计 */
export function getScenarioDirectoryRows(filter: { ruleStatus?: string; runStatus?: string; riskDomain?: string; category?: string; keyword?: string; range?: TimeRange } = {}): ScenarioDirectoryRow[] {
  const range = filter.range ?? '近7天'
  const bounds = getTimeRangeBounds(range)

  const rows = getScenarios().map(s => {
    const category = getRiskCategoryForScenario(s.id)
    const formal = results.filter(
      r => r.scenarioId === s.id && r.resultNature === '正式结果' && r.formationTime >= bounds.from && r.formationTime <= bounds.to,
    )
    const superseded = new Set(formal.map(r => r.previousVersionId).filter(Boolean) as string[])
    const formalCurrent = formal.filter(r => !superseded.has(r.id))
    const trial = results.filter(r => r.scenarioId === s.id && r.resultNature === '试算结果')
    const active = getClues({ scenarioId: s.id, tab: 'active' })

    const base = {
      scenario: s,
      category,
      ruleStatus: s.ruleStatus,
      runStatus: s.runStatus,
      formalCount: formalCurrent.length,
      clueConditionCount: formalCurrent.filter(r => r.judgement === '达到线索生成条件').length,
      trialCount: trial.length,
      trialHitCount: trial.filter(r => r.judgement === '试算命中').length,
      hasFormalResults: formalCurrent.length > 0,
      activeClueCount: active.length,
    }
    const impact = scenarioImpactSummary(s, base)

    let primaryAction: { label: string; href: string }
    if (s.ruleStatus === '待核准') {
      primaryAction = { label: '查看试算结果', href: `/monitoring-results?resultType=trial&scenarioId=${s.id}&timeRange=${range}` }
    } else if (s.ruleStatus === '未启用') {
      primaryAction = { label: '查看场景详情', href: `/scenarios/${s.id}` }
    } else if (s.runStatus === '暂不可监测') {
      primaryAction = { label: '查看数据问题', href: `/data-operations?scenarioId=${s.id}` }
    } else {
      primaryAction = { label: '查看监测结果', href: `/monitoring-results?resultType=formal&scenarioId=${s.id}&timeRange=${range}` }
    }

    return { ...base, currentImpact: impact, primaryAction }
  })

  return rows.filter(r => {
    if (filter.ruleStatus && r.ruleStatus !== filter.ruleStatus) return false
    if (filter.runStatus && r.runStatus !== filter.runStatus) return false
    if (filter.riskDomain && r.scenario.riskDomain !== filter.riskDomain) return false
    if (filter.category && r.category?.label !== filter.category) return false
    if (filter.keyword) {
      const q = filter.keyword.toLowerCase()
      if (!r.scenario.id.toLowerCase().includes(q) && !r.scenario.name.toLowerCase().includes(q) && !r.scenario.monitorTarget.toLowerCase().includes(q)) return false
    }
    return true
  })
}

/** 场景目录默认排序：暂不可监测 → 部分受影响 → 正式运行且近期有结果 → 正式运行无结果 → 待核准 → 未启用 */
export function sortScenariosForDirectory(list: ScenarioDirectoryRow[]): ScenarioDirectoryRow[] {
  const score = (r: ScenarioDirectoryRow): number => {
    if (r.runStatus === '暂不可监测') return 0
    if (r.runStatus === '部分受影响') return 1
    if (r.ruleStatus === '已生效' && r.hasFormalResults) return 2
    if (r.ruleStatus === '已生效') return 3
    if (r.ruleStatus === '待核准') return 4
    return 5
  }
  return [...list].sort((a, b) => {
    const sa = score(a)
    const sb = score(b)
    if (sa !== sb) return sa - sb
    return a.scenario.id.localeCompare(b.scenario.id)
  })
}

/** 场景目录顶部概况 */
export function getScenarioDirectorySummary() {
  const all = getScenarios()
  const affected = all.filter(s => s.runStatus === '部分受影响' || s.runStatus === '暂不可监测')
  return {
    total: all.length,
    formalRunning: all.filter(s => s.ruleStatus === '已生效' && s.runStatus === '正常').length,
    pendingRule: all.filter(s => s.ruleStatus === '待核准').length,
    disabled: all.filter(s => s.ruleStatus === '未启用').length,
    affectedCount: affected.length,
    unmonitorable: all.filter(s => s.runStatus === '暂不可监测').length,
    partial: all.filter(s => s.runStatus === '部分受影响').length,
  }
}

// ============================================================
// 三、风险监测结果（P05）
// ============================================================

export type FormalResultView = 'all' | 'clue-condition' | 'follow-up' | 'unread' | 'continuing' | 'data-update'
export type TrialResultView = 'all' | 'trial-hit' | 'pending-caliber' | 'data-insufficient'

export function applyFormalResultView(list: MonitoringResult[], view: FormalResultView): MonitoringResult[] {
  switch (view) {
    case 'clue-condition':
      return list.filter(r => r.judgement === '达到线索生成条件')
    case 'follow-up':
      return list.filter(r => r.judgement === '关注结果')
    case 'unread':
      return list.filter(r => r.destination === '待查看')
    case 'continuing':
      return list.filter(r => r.destination === '持续关注中')
    case 'data-update':
      return list.filter(r => r.destination === '数据修正后已更新' || r.dataStatus !== '数据完整' || Boolean(r.previousVersionId))
    default:
      return list
  }
}

/** 试算结果：数据不足 = 关键数据缺失；待确认口径 = 候选口径仍处业务评审/审批中 */
export function applyTrialResultView(list: MonitoringResult[], view: TrialResultView): MonitoringResult[] {
  switch (view) {
    case 'trial-hit':
      return list.filter(r => r.judgement === '试算命中')
    case 'data-insufficient':
      return list.filter(r => r.dataStatus === '关键数据缺失' || r.dataStatus === '部分数据受影响')
    case 'pending-caliber': {
      return list.filter(r => {
        const ruleId = r.trialMeta?.ruleId
        if (!ruleId) return false
        const rule = queryCandidateRules().find(c => c.id === ruleId)
        return Boolean(rule && (rule.stage === '业务评审' || rule.stage === '审批中'))
      })
    }
    default:
      return list
  }
}

/** 正式结果默认排序：数据更新 → 达到线索条件 → 关注且待查看 → 持续关注 → 其他待查看 → 已查看并留存 */
export function sortFormalResultsForViewing(list: MonitoringResult[]): MonitoringResult[] {
  const score = (r: MonitoringResult): number => {
    if (r.destination === '数据修正后已更新' || r.dataStatus !== '数据完整') return 0
    if (r.judgement === '达到线索生成条件') return 1
    if (r.judgement === '关注结果' && r.destination === '待查看') return 2
    if (r.destination === '持续关注中') return 3
    if (r.destination === '待查看') return 4
    return 5
  }
  return [...list].sort((a, b) => {
    const sa = score(a)
    const sb = score(b)
    if (sa !== sb) return sa - sb
    return b.formationTime.localeCompare(a.formationTime)
  })
}

/** 试算结果按业务评审需要排序：命中优先、其余按形成时间倒序 */
export function sortTrialResultsForViewing(list: MonitoringResult[]): MonitoringResult[] {
  return [...list].sort((a, b) => {
    if (a.judgement === '试算命中' && b.judgement !== '试算命中') return -1
    if (b.judgement === '试算命中' && a.judgement !== '试算命中') return 1
    return b.formationTime.localeCompare(a.formationTime)
  })
}

// ============================================================
// 四、线索工作台（P06）
// ============================================================

export type ActiveClueView =
  | 'all'
  | 'pending-verify'
  | 'verifying'
  | 'pending-recognition'
  | 'pending-disposal'
  | 'disposing'
  | 'nearing'
  | 'overdue'

export type ClosedClueView = 'all' | 'recognized' | 'not-recognized' | 'undetermined' | 'disposed'

export function applyActiveClueView(list: AbnormalBehaviorClue[], view: ActiveClueView): AbnormalBehaviorClue[] {
  switch (view) {
    case 'pending-verify':
      return list.filter(c => c.stage === '待核实')
    case 'verifying':
      return list.filter(c => c.stage === '核实中')
    case 'pending-recognition':
      return list.filter(c => c.stage === '待认定')
    case 'pending-disposal':
      return list.filter(c => c.stage === '已认定待处置')
    case 'disposing':
      return list.filter(c => c.stage === '处置中')
    case 'nearing':
      return list.filter(c => c.deadlineStatus === '临期')
    case 'overdue':
      return list.filter(c => c.deadlineStatus === '已超期')
    default:
      return list
  }
}

export function applyClosedClueView(list: AbnormalBehaviorClue[], view: ClosedClueView): AbnormalBehaviorClue[] {
  switch (view) {
    case 'recognized':
      return list.filter(c => c.recognitionResult === '认定为异常行为')
    case 'not-recognized':
      return list.filter(c => c.recognitionResult === '不认定为异常行为')
    case 'undetermined':
      return list.filter(c => c.recognitionResult === '暂无法认定')
    case 'disposed':
      return list.filter(c => c.disposal != null)
    default:
      return list
  }
}

/** 线索工作台在办默认排序：超期 → 即将到期 → 数据更新待复核 → 严重预警 → 待认定 → 已认定待处置 → 新生成待核实 → 其他 */
export function sortActiveCluesForWorkbench(list: AbnormalBehaviorClue[]): AbnormalBehaviorClue[] {
  const score = (c: AbnormalBehaviorClue): number => {
    if (c.deadlineStatus === '已超期') return 0
    if (c.deadlineStatus === '临期') return 1
    if (c.dataUpdateNotice) return 2
    if (c.monitoringLevel === '严重') return 3
    if (c.stage === '待认定') return 4
    if (c.stage === '已认定待处置') return 5
    if (c.stage === '待核实') return 6
    return 7
  }
  return [...list].sort((a, b) => {
    const sa = score(a)
    const sb = score(b)
    if (sa !== sb) return sa - sb
    return a.deadline.localeCompare(b.deadline) || b.formationTime.localeCompare(a.formationTime)
  })
}

/** 已办结线索：按办结时间倒序 */
export function sortClosedCluesByCloseTime(list: AbnormalBehaviorClue[]): AbnormalBehaviorClue[] {
  return [...list].sort((a, b) => b.deadline.localeCompare(a.deadline))
}

/** 线索在办常用视图统计 */
export function getActiveClueViewCounts() {
  const active = getClues({ tab: 'active' })
  return {
    all: active.length,
    'pending-verify': active.filter(c => c.stage === '待核实').length,
    verifying: active.filter(c => c.stage === '核实中').length,
    'pending-recognition': active.filter(c => c.stage === '待认定').length,
    'pending-disposal': active.filter(c => c.stage === '已认定待处置').length,
    disposing: active.filter(c => c.stage === '处置中').length,
    nearing: active.filter(c => c.deadlineStatus === '临期').length,
    overdue: active.filter(c => c.deadlineStatus === '已超期').length,
  }
}

export function getClosedClueViewCounts() {
  const closed = getClues({ tab: 'closed' })
  return {
    all: closed.length,
    recognized: closed.filter(c => c.recognitionResult === '认定为异常行为').length,
    'not-recognized': closed.filter(c => c.recognitionResult === '不认定为异常行为').length,
    undetermined: closed.filter(c => c.recognitionResult === '暂无法认定').length,
    disposed: closed.filter(c => c.disposal != null).length,
  }
}

// ============================================================
// 五、业务办理看板（P02）补充概况
// ============================================================

export interface SceneHandlingRow {
  scenarioId: string
  scenarioName: string
  activeCount: number
  overdueCount: number
  severeCount: number
  primaryStage: string
}

/** 场景办理分布：在办线索较多的前 5 个场景 */
export function getSceneHandlingDistribution(limit = 5): SceneHandlingRow[] {
  const active = getClues({ tab: 'active' })
  const byScene = new Map<string, AbnormalBehaviorClue[]>()
  for (const c of active) {
    const arr = byScene.get(c.scenarioId) ?? []
    arr.push(c)
    byScene.set(c.scenarioId, arr)
  }
  const rows: SceneHandlingRow[] = Array.from(byScene.entries()).map(([scenarioId, list]) => {
    const stageOrder = ['待核实', '核实中', '待认定', '已认定待处置', '处置中']
    const counts = stageOrder.map(stage => ({ stage, n: list.filter(c => c.stage === stage).length }))
    const primary = counts.filter(x => x.n > 0).sort((a, b) => b.n - a.n)[0]?.stage ?? '待核实'
    return {
      scenarioId,
      scenarioName: getScenarioById(scenarioId)?.name ?? scenarioId,
      activeCount: list.length,
      overdueCount: list.filter(c => c.deadlineStatus === '已超期').length,
      severeCount: list.filter(c => c.monitoringLevel === '严重').length,
      primaryStage: primary,
    }
  })
  return rows.sort((a, b) => b.activeCount - a.activeCount || a.scenarioId.localeCompare(b.scenarioId)).slice(0, limit)
}

export interface EntityHandlingRow {
  entityId: string
  entityName: string
  activeCount: number
  scenarioCount: number
  deadlineNote: string
  warningNote: string
}

/** 主体办理分布：存在多个在办事项、超期或正式预警的主体 */
export function getEntityHandlingDistribution(limit = 6): EntityHandlingRow[] {
  const active = getClues({ tab: 'active' })
  const byEntity = new Map<string, AbnormalBehaviorClue[]>()
  for (const c of active) {
    const arr = byEntity.get(c.entityId) ?? []
    arr.push(c)
    byEntity.set(c.entityId, arr)
  }
  const rows: EntityHandlingRow[] = Array.from(byEntity.entries())
    .map(([entityId, list]) => ({
      entityId,
      entityName: list[0].entityName,
      activeCount: list.length,
      scenarioCount: new Set(list.map(c => c.scenarioId)).size,
      deadlineNote:
        list.filter(c => c.deadlineStatus === '已超期').length > 0
          ? `超期${list.filter(c => c.deadlineStatus === '已超期').length}条`
          : list.filter(c => c.deadlineStatus === '临期').length > 0
            ? `临期${list.filter(c => c.deadlineStatus === '临期').length}条`
            : '正常',
      warningNote:
        list.filter(c => c.monitoringLevel === '严重').length > 0
          ? '严重'
          : list.filter(c => c.monitoringLevel === '一般').length > 0
            ? '一般'
            : '无',
    }))
  return rows
    .filter(r => r.activeCount > 1 || r.deadlineNote.startsWith('超期') || r.warningNote === '严重')
    .sort((a, b) => b.activeCount - a.activeCount || b.scenarioCount - a.scenarioCount)
    .slice(0, limit)
}

export interface HandlingProgressRow {
  /** 归一化时间，用于排序 */
  sortKey: string
  /** 展示时间 */
  time: string
  clueId: string
  text: string
}

/** 最近办理进展：汇总现有线索最新业务进展 */
export function getRecentHandlingProgress(limit = 5): HandlingProgressRow[] {
  const rows: HandlingProgressRow[] = []
  for (const c of clues) {
    const last = c.timeline?.[c.timeline.length - 1]
    if (last) {
      rows.push({
        sortKey: normalizeTimelineTime(last.time),
        time: last.time,
        clueId: c.id,
        text: last.event,
      })
    }
  }
  return rows.sort((a, b) => b.sortKey.localeCompare(a.sortKey)).slice(0, limit)
}

/** 将 "8月2日 10:30" 归一化为可排序字符串 "2026-08-02T10:30" */
function normalizeTimelineTime(t: string): string {
  const m = t.match(/^(\d+)月(\d+)日\s*(\d{1,2}):(\d{2})$/)
  if (!m) return t
  const [, month, day, hh, mm] = m
  return `2026-${month.padStart(2, '0')}-${day.padStart(2, '0')}T${hh.padStart(2, '0')}:${mm}`
}

// ============================================================
// 六、预警处置（P07）补充：重点事项与最近处置进展
// ============================================================

/** 重点预警与处置事项排序：严重预警 → 处置超期 → 已认定待处置 → 临时保护待复核 → 整改待验证 → 数据更新待复核 → 其他 */
export function getWarningFocusItems(limit = 5): AbnormalBehaviorClue[] {
  const all = [...getWarningClues(), ...getDisposalClues()].filter(c => c.stage !== '已办结')
  const seen = new Set<string>()
  const uniq = all.filter(c => (seen.has(c.id) ? false : (seen.add(c.id), true)))
  const score = (c: AbnormalBehaviorClue): number => {
    if (c.monitoringLevel === '严重') return 0
    if (c.deadlineStatus === '已超期') return 1
    if (c.stage === '已认定待处置') return 2
    if (c.tempProtection) return 3
    if (c.disposal?.status === '待验证') return 4
    if (c.dataUpdateNotice) return 5
    return 6
  }
  return uniq.sort((a, b) => score(a) - score(b) || b.formationTime.localeCompare(a.formationTime)).slice(0, limit)
}

function getWarningClues(): AbnormalBehaviorClue[] {
  return clues.filter(c => c.stage !== '已办结' && (c.monitoringLevel === '一般' || c.monitoringLevel === '严重'))
}

function getDisposalClues(): AbnormalBehaviorClue[] {
  return clues.filter(
    c => c.stage !== '已办结' && c.recognitionResult === '认定为异常行为' && c.disposal != null && (c.stage === '已认定待处置' || c.stage === '处置中'),
  )
}

/** 预警处置最近进展 */
export function getRecentDisposalProgress(limit = 5): HandlingProgressRow[] {
  const rows: HandlingProgressRow[] = []
  const pool = [...getWarningClues(), ...getDisposalClues(), ...clues.filter(c => c.tempProtection != null)]
  for (const c of pool) {
    const last = c.timeline?.[c.timeline.length - 1]
    if (last) {
      rows.push({
        sortKey: normalizeTimelineTime(last.time),
        time: last.time,
        clueId: c.id,
        text: last.event,
      })
    }
  }
  return rows.sort((a, b) => b.sortKey.localeCompare(a.sortKey)).slice(0, limit)
}

/** 预警处置重点原因（每条一个主要提示） */
export function getWarningFocusReason(c: AbnormalBehaviorClue): string {
  if (c.monitoringLevel === '严重') return '正式严重预警'
  if (c.deadlineStatus === '已超期') return '处置超期'
  if (c.stage === '已认定待处置') return '已认定，待登记处置'
  if (c.tempProtection) return '临时保护措施待复核'
  if (c.disposal?.status === '待验证') return '整改待验证'
  if (c.dataUpdateNotice) return '数据更新待复核'
  return '在办预警事项'
}
