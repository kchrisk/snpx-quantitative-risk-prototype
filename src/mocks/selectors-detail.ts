// ============================================================
// 第三轮 核心详情页 选择器层
// 四个详情页（场景/结果/线索/主体）的当前状态、结论、唯一主要操作、
// 默认工作区与规则知识链接全部集中在本层派生。
// 只读聚合现有 Mock 业务对象：不修改输入、不写回、不新增业务对象、
// 不新增业务ID、不生成业务事实。状态判断集中在选择器，页面只负责呈现。
// ============================================================

import type {
  AbnormalBehaviorClue,
  MonitoringResult,
  MonitoringScenario,
  MarketEntity,
  RuleStatus,
  RunStatus,
} from '@/domains/types'
import type { TimeRange } from '@/config/filter-options'
import { getTimeRangeBounds } from '@/config/filter-options'
import { results } from './fixtures/results'
import { clues } from './fixtures/clues'
import {
  getScenarioById,
  getResults,
  getClues,
  getClueById,
  getEntityById,
  getEntityProfile,
  getEntityDerivedStats,
  getFormalRules,
  getCandidateRules,
  getComparisonRefs,
  getDataIssues,
  getEntityScenarioDistribution,
} from './selectors'
import { getScenarioDetail } from './fixtures/scenario-details'
import { resolveRuleForResult } from './selectors-deepened'
import { getCluePhaseStatuses, getRecognitionReadiness, canEnterRecognition } from '@/lib/clue-progress'
import { getResultRuleChecks, getResultEvidence } from '@/lib/result-explanation'

// ============================================================
// 通用：主操作 / 状态映射
// ============================================================

export interface PrimaryAction {
  label: string
  href?: string
  /** 线索详情：标识需要触发的演示工作区（核实/认定/处置） */
  trigger?: 'verification' | 'recognition' | 'disposal' | 'archive'
}

// ---------- 风险监测场景详情 ----------

export interface ScenarioRecentOverview {
  /** 最近一次运行时间（正式/试算） */
  lastRunTime: string
  /** 当前使用规则版本 */
  ruleVersion: string
  /** 正式结果数（当前有效版本） */
  formalCount: number
  /** 达到线索生成条件数 */
  clueConditionCount: number
  /** 试算结果数 */
  trialCount: number
  /** 试算命中数 */
  trialHitCount: number
  /** 数据影响摘要（存在数据问题时） */
  dataImpact: string | null
}

export interface ScenarioDetailView {
  scenario: MonitoringScenario
  ruleStatus: RuleStatus
  runStatus: RunStatus
  /** 当前一句话结论（由规则状态与运行状态派生） */
  conclusion: string
  /** 当前最重要提示（最多一个） */
  hint: string | null
  /** 唯一主要操作（随状态变化） */
  primaryAction: PrimaryAction
  recent: ScenarioRecentOverview
  /** 监测说明 / 线索条件 / 合理情形 / 数据要求（来自场景详情 fixture） */
  detail: ReturnType<typeof getScenarioDetail>
  /** 正式规则与待核准口径（用于“规则与口径”工作区，正式与试算分开） */
  formalRules: ReturnType<typeof getFormalRules>
  candidateRules: ReturnType<typeof getCandidateRules>
  comparisonRefs: ReturnType<typeof getComparisonRefs>
  /** 近期正式/试算结果（用于“近期结果”工作区） */
  recentFormalResults: MonitoringResult[]
  recentTrialResults: MonitoringResult[]
  /** 当前数据问题（用于“数据与运行”工作区） */
  activeIssues: ReturnType<typeof getDataIssues>
  /** 数据要求与当前可用性 */
  dataStatus: { keyData: string; auxData: string; impact: string }
  /** 规则知识链接：正式规则 → /rules-baselines，制度 → /knowledge-archives */
  ruleLinks: { formalRulesHref: string; candidateRulesHref: string; comparisonRefsHref: string; archiveHref: string }
  /** 场景相关事项摘要 */
  related: { formalCount: number; activeClueCount: number; entityCount: number; issueCount: number }
}

function scenarioConclusion(s: MonitoringScenario): { conclusion: string; hint: string | null } {
  if (s.ruleStatus === '未启用') {
    return {
      conclusion: '当前场景尚未启用，暂不参与正式监测或试算。',
      hint: null,
    }
  }
  if (s.ruleStatus === '待核准') {
    return {
      conclusion: '当前仅进行待核准口径试算，不形成正式监测结果和异常行为线索。',
      hint: '以下试算结果仅用于业务评审，不生成正式异常行为线索。',
    }
  }
  if (s.runStatus === '暂不可监测') {
    return {
      conclusion: '当前因关键数据不足暂不可监测，本期无法形成可靠的正式监测结果。',
      hint: '暂不可监测不等于未发现异常。',
    }
  }
  if (s.runStatus === '部分受影响') {
    return {
      conclusion: '当前使用正式规则正常运行，正式判断仍可完成，部分比较分析或辅助解释不完整。',
      hint: null,
    }
  }
  return {
    conclusion: '当前使用正式规则正常运行，可形成正式监测结果。',
    hint: null,
  }
}

function scenarioPrimaryAction(s: MonitoringScenario): PrimaryAction {
  if (s.ruleStatus === '未启用') return { label: '查看启用条件', href: '#scenario-intro' }
  if (s.ruleStatus === '待核准') {
    return { label: '查看试算结果', href: `/monitoring-results?resultType=trial&scenarioId=${s.id}` }
  }
  if (s.runStatus === '暂不可监测') {
    return { label: '查看数据问题', href: `/data-operations?scenarioId=${s.id}` }
  }
  return { label: '查看监测结果', href: `/monitoring-results?resultType=formal&scenarioId=${s.id}` }
}

export function getScenarioDetailView(scenarioId: string): ScenarioDetailView | null {
  const scenario = getScenarioById(scenarioId)
  if (!scenario) return null
  const detail = getScenarioDetail(scenario)
  const { conclusion, hint } = scenarioConclusion(scenario)

  const bounds = getTimeRangeBounds('近7天')
  const formal = getResults({ scenarioId, resultNature: '正式结果', dateFrom: bounds.from, dateTo: bounds.to, currentVersionOnly: true })
  const trial = getResults({ scenarioId, resultNature: '试算结果' })
  const activeClues = getClues({ scenarioId, tab: 'active' })
  const issues = getDataIssues({ affectedScenarioId: scenarioId })
  const activeIssues = issues.filter(d => d.status !== '已完成')

  const formalRules = getFormalRules(scenarioId)
  const candidateRules = getCandidateRules(scenarioId)
  const comparisonRefs = getComparisonRefs(scenarioId)
  const entityCount = new Set(formal.map(r => r.entityId).filter(Boolean)).size

  const ruleVersion = formalRules[0]?.version ?? candidateRules[0]?.trialVersion ?? '—'
  const ruleLinks = {
    formalRulesHref: `/rules-baselines?tab=formal-rules&scenarioId=${scenarioId}`,
    candidateRulesHref: `/rules-baselines?tab=candidate-rules&scenarioId=${scenarioId}`,
    comparisonRefsHref: `/rules-baselines?tab=comparison-refs&scenarioId=${scenarioId}`,
    archiveHref: `/knowledge-archives?tab=scenario-archives&scenarioId=${scenarioId}`,
  }

  return {
    scenario,
    ruleStatus: scenario.ruleStatus,
    runStatus: scenario.runStatus,
    conclusion,
    hint,
    primaryAction: scenarioPrimaryAction(scenario),
    recent: {
      lastRunTime: scenario.dataUpdateTime.slice(11, 16),
      ruleVersion,
      formalCount: formal.length,
      clueConditionCount: formal.filter(r => r.judgement === '达到线索生成条件').length,
      trialCount: trial.length,
      trialHitCount: trial.filter(r => r.judgement === '试算命中').length,
      dataImpact: activeIssues.length > 0 ? activeIssues[0].summary : null,
    },
    detail,
    formalRules,
    candidateRules,
    comparisonRefs,
    recentFormalResults: formal,
    recentTrialResults: trial,
    activeIssues,
    dataStatus: detail.dataStatus,
    ruleLinks,
    related: {
      formalCount: formal.length,
      activeClueCount: activeClues.length,
      entityCount,
      issueCount: activeIssues.length,
    },
  }
}

// ---------- 风险监测结果详情 ----------

export interface ResultRuleLink {
  label: string
  href: string
}

export interface ResultClueState {
  id: string
  stage: string
  recognitionResult: string
  monitoringLevel: string
}

export interface ResultDataUpdate {
  hasPrevious: boolean
  previousVersionId?: string
  /** 数据更新说明 */
  note: string
}

export interface ResultDetailView {
  result: MonitoringResult
  isTrial: boolean
  /** 当前判断（正式/试算区分） */
  judgement: string
  /** 当前业务去向 */
  destination: string
  /** 当前结论（三句自然语言） */
  conclusion: string
  /** 当前最重要提示 */
  hint: string | null
  /** 唯一主要操作（随状态变化） */
  primaryAction: PrimaryAction
  /** 关键事实（3—6项） */
  keyFacts: { label: string; value: string }[]
  /** 规则条件核对 */
  ruleChecks: ReturnType<typeof getResultRuleChecks>
  ruleCheckSummary: string
  /** 后续核实事项 */
  verifyItems: string[]
  /** 关联线索状态 */
  clue: ResultClueState | null
  /** 正式规则 / 试算口径 / 制度 / 案例 链接 */
  ruleLinks: { formal: ResultRuleLink | null; candidate: ResultRuleLink | null; archives: ResultRuleLink; baselines: ResultRuleLink }
  /** 证据摘要 */
  evidence: ReturnType<typeof getResultEvidence>
  /** 数据与版本说明 */
  dataUpdate: ResultDataUpdate
}

function resultConclusion(r: MonitoringResult, isTrial: boolean): { conclusion: string; hint: string | null; judgement: string } {
  if (isTrial) {
    const hit = r.judgement === '试算命中'
    return {
      judgement: hit ? '试算命中' : '试算未命中',
      conclusion: `本结果由待核准口径试算形成，${hit ? '按候选条件计算后满足候选判断条件' : '按候选条件计算后未满足候选判断条件'}。当前无正式业务去向，仅用于数据核实与业务评审。`,
      hint: '试算结果，仅用于口径评审，不生成正式异常行为线索，不进入正式监测统计。',
    }
  }
  if (r.destination === '数据修正后已更新') {
    return {
      judgement: r.judgement,
      conclusion: `来源数据已修正，本结果已形成更新版本。${r.previousVersionId ? `原结果（${r.previousVersionId}）保留用于追溯，不覆盖。` : ''}判断结果保持为“${r.judgement}”。`,
      hint: '数据更新不会覆盖原结果，原版本仍保留用于追溯。',
    }
  }
  if (r.dataStatus === '关键数据缺失') {
    return {
      judgement: '暂无法形成可靠判断',
      conclusion: '当前因关键数据不足，无法形成可靠的正式判断。本结果不作为最终监测结论，需待数据补充后复核。',
      hint: '数据不足不等于未发现异常，也不等于未达到条件。',
    }
  }
  if (r.judgement === '达到线索生成条件') {
    const clueText = r.associatedClueId ? '已作为主监测结果生成异常行为线索。' : '已达到线索生成条件，当前等待确认后续去向。'
    return {
      judgement: '达到线索生成条件',
      conclusion: `系统监测到相关业务事实满足当前正式规则规定的线索生成条件，形成“达到线索生成条件”的正式监测结果。${clueText}后续事实核实和异常行为认定在线索详情中办理。`,
      hint: null,
    }
  }
  if (r.judgement === '关注结果') {
    return {
      judgement: '关注结果',
      conclusion: '当前事实未达到正式线索生成条件，但因持续性、集中性或比较情况值得继续观察，作为关注结果保留。关注结果不自动生成正式线索。',
      hint: null,
    }
  }
  return {
    judgement: '留存结果',
    conclusion: '当前结果不需要进入线索办理，保留作为后续监测和历史追溯资料。',
    hint: null,
  }
}

function resultPrimaryAction(r: MonitoringResult, isTrial: boolean): PrimaryAction {
  if (isTrial) {
    return {
      label: '查看候选口径',
      href: `/rules-baselines?tab=candidate-rules&scenarioId=${r.scenarioId}${r.trialMeta ? `&ruleId=${r.trialMeta.ruleId}` : ''}`,
    }
  }
  if (r.destination === '数据修正后已更新') {
    return { label: '查看更新影响', href: '#data-version' }
  }
  if (r.associatedClueId) {
    return { label: '查看异常行为线索', href: `/clues/${r.associatedClueId}` }
  }
  if (r.judgement === '关注结果') {
    return { label: '纳入持续关注', trigger: 'verification' }
  }
  if (r.judgement === '留存结果') {
    return { label: '确认查看并留存', trigger: 'verification' }
  }
  return { label: '查看监测证据', href: '#evidence' }
}

export function getResultDetailView(resultId: string): ResultDetailView | null {
  const result = getResultByIdOrNull(resultId)
  if (!result) return null
  const isTrial = result.resultNature === '试算结果'
  const { conclusion, hint, judgement } = resultConclusion(result, isTrial)
  const ruleChecks = getResultRuleChecks(result)

  // 规则核对总结
  const ruleCheckSummary = isTrial
    ? '以下核对依据为待核准候选口径，仅用于试算分析，尚未正式生效。'
    : result.dataStatus === '关键数据缺失'
      ? '由于关键数据暂不可用，当前无法完成可靠的正式规则核对。'
      : result.judgement === '达到线索生成条件'
        ? '当前正式规则规定的线索生成条件均已满足。'
        : '当前未满足全部正式线索生成条件，本结果作为关注或留存结果保留。'

  // 关联线索状态
  const clue = result.associatedClueId ? getClueById(result.associatedClueId) ?? null : null
  const clueState: ResultClueState | null = clue
    ? { id: clue.id, stage: clue.stage, recognitionResult: clue.recognitionResult, monitoringLevel: clue.monitoringLevel }
    : null

  // 规则链接（正式规则 → /rules-baselines，制度/案例 → /knowledge-archives）
  const versionRef = resolveRuleForResult(result)
  const formalLink: ResultRuleLink | null = versionRef
    ? {
        label: `查看本次使用规则（${versionRef.rule.id} v${versionRef.version}）`,
        href: `/rules-baselines?tab=formal-rules&ruleId=${versionRef.rule.id}&ruleVersion=${versionRef.version}&scenarioId=${result.scenarioId}`,
      }
    : null
  const candidateLink: ResultRuleLink | null = result.trialMeta
    ? {
        label: `查看候选口径（${result.trialMeta.ruleId} ${result.trialMeta.trialVersion}）`,
        href: `/rules-baselines?tab=candidate-rules&ruleId=${result.trialMeta.ruleId}&scenarioId=${result.scenarioId}`,
      }
    : null

  const keyFacts = Object.entries(result.keyFacts).map(([label, value]) => ({ label, value }))

  const verifyItems = [
    '是否存在合理的市场信息或业务原因解释本次行为',
    '是否受到系统或交易参数临时调整影响',
    '相关记录是否均属有效申报/访问且可追溯',
  ]
  if (isTrial) verifyItems.push('候选参数与正式阈值的差异仅用于业务评审')

  const dataUpdate: ResultDataUpdate = {
    hasPrevious: Boolean(result.previousVersionId),
    previousVersionId: result.previousVersionId,
    note:
      result.previousVersionId
        ? `本结果由 ${result.previousVersionId} 在数据修正后更新而来，原结果保留用于追溯。`
        : result.dataStatus !== '数据完整'
          ? `当前数据状态为「${result.dataStatus}」，部分统计或比较分析可能不完整。`
          : '当前数据完整。',
  }

  return {
    result,
    isTrial,
    judgement,
    destination: result.destination,
    conclusion,
    hint,
    primaryAction: resultPrimaryAction(result, isTrial),
    keyFacts,
    ruleChecks,
    ruleCheckSummary,
    verifyItems,
    clue: clueState,
    ruleLinks: {
      formal: formalLink,
      candidate: candidateLink,
      baselines: { label: '规则阈值与行为基线', href: `/rules-baselines?scenarioId=${result.scenarioId}` },
      archives: {
        label: '监管资料与案例档案',
        href: `/knowledge-archives?scenarioId=${result.scenarioId}&tab=regulations`,
      },
    },
    evidence: getResultEvidence(result),
    dataUpdate,
  }
}

function getResultByIdOrNull(id: string): MonitoringResult | undefined {
  return results.find(r => r.id === id)
}

// ---------- 异常行为线索详情 ----------

export type ClueWorkspace = 'overview' | 'verification' | 'recognition' | 'disposal' | 'evidence' | 'records' | 'related'

export interface ClueDetailView {
  clue: AbnormalBehaviorClue
  /** 监测等级或场景阶段（与办理阶段分开） */
  monitoringLevel: string
  /** 办理阶段 */
  stage: string
  /** 当前结论（按阶段与认定结果派生） */
  conclusion: string
  /** 当前最重要提示（最多一个） */
  hint: string | null
  /** 唯一主要操作（随阶段变化） */
  primaryAction: PrimaryAction | null
  /** 默认打开的工作区（随阶段变化） */
  defaultWorkspace: ClueWorkspace
  /** 办理阶段导航 */
  phases: ReturnType<typeof getCluePhaseStatuses>
  /** 认定前检查 */
  readiness: ReturnType<typeof getRecognitionReadiness>
  canRecognize: boolean
  /** 认定结果 */
  recognitionResult: string
  recognized: boolean
  notRecognized: boolean
  undecided: boolean
  /** 是否可进入正式分类处置（仅已认定为异常行为） */
  canDispose: boolean
  /** 是否已进入处置 */
  inDisposal: boolean
  /** 当前待办内容 */
  todo: string[]
  /** 完成当前阶段后进入什么阶段 */
  nextStageNote: string | null
}

function clueConclusion(c: AbnormalBehaviorClue): { conclusion: string; hint: string | null; todo: string[]; nextStageNote: string | null } {
  const stage = c.stage
  if (stage === '已办结') {
    const base =
      c.recognitionResult === '认定为异常行为'
        ? '本线索已完成认定与分类处置并办结归档。'
        : c.recognitionResult === '不认定为异常行为'
          ? '本线索经核实不认定为异常行为，已办结归档。'
          : c.recognitionResult === '暂无法认定'
            ? '本线索暂无法形成认定结论，已按批准口径处理并持续关注。'
            : '本线索已办结归档。'
    return { conclusion: base, hint: null, todo: ['查看归档材料与全过程记录'], nextStageNote: null }
  }
  if (c.dataUpdateNotice) {
    return {
      conclusion: `来源数据已更新，本线索相关事实需要重新核实（${c.dataUpdateNotice.reVerifyFacts.join('、')}）。原有办理记录和认定意见未被自动修改。`,
      hint: '数据更新待复核：需重新核实受影响事实，不自动关闭线索或改写认定。',
      todo: ['重新核实受影响成交记录与事实', '确认是否影响当前结论', '必要时更新核实进展'],
      nextStageNote: null,
    }
  }
  if (stage === '待核实') {
    return {
      conclusion: '线索已生成，尚未开始事实核实。当前需要确认核实问题和证据范围。',
      hint: c.deadlineStatus === '已超期' ? '已超期，建议优先办理。' : c.deadlineStatus === '临期' ? '即将到期，请尽快开始核实。' : null,
      todo: ['确认关门前/相关行为的事实与证据', '核实合理交易或业务原因', '获取主体说明'],
      nextStageNote: '完成后进入“核实中”并记录核实进展。',
    }
  }
  if (stage === '核实中') {
    return {
      conclusion: '事实核实进行中，已掌握部分事实，仍需完成待核实问题。',
      hint: c.deadlineStatus === '已超期' ? '已超期，建议优先推进。' : c.deadlineStatus === '临期' ? '即将到期。' : null,
      todo: ['继续完成尚未完成的核实问题', '获取缺失材料或主体说明', '记录最新核实进展'],
      nextStageNote: null,
    }
  }
  if (stage === '待认定') {
    return {
      conclusion: '主要事实核实已完成，等待根据事实、规则依据和合理情形登记认定意见。',
      hint: null,
      todo: ['核对已确认关键事实', '根据事实与规则依据登记认定意见', '认定结果可为：认定为异常行为 / 不认定为异常行为 / 暂无法认定'],
      nextStageNote: null,
    }
  }
  if (stage === '已认定待处置') {
    return {
      conclusion: c.recognitionResult === '认定为异常行为' ? '本线索已认定为异常行为，需要根据认定事实和正式依据登记分类处置措施。' : '本线索已进入待处置阶段，需确认认定结果后登记处置措施。',
      hint: null,
      todo: ['根据认定事实登记分类处置措施', '明确责任人、计划时间与执行要求'],
      nextStageNote: null,
    }
  }
  // 处置中
  return {
    conclusion: '分类处置执行中，需要更新处置进展并跟踪整改与验证情况。',
    hint: c.deadlineStatus === '已超期' ? '处置已超期，建议优先推进。' : null,
    todo: ['更新处置执行进展', '跟踪整改材料与执行结果', '完成必要的验证'],
    nextStageNote: null,
  }
}

export function getCluePrimaryAction(c: AbnormalBehaviorClue): PrimaryAction | null {
  switch (c.stage) {
    case '待核实':
      return { label: '开始核实', trigger: 'verification' }
    case '核实中':
      return { label: '更新核实进展', trigger: 'verification' }
    case '待认定':
      return { label: '登记认定意见', trigger: 'recognition' }
    case '已认定待处置':
      return { label: '登记处置措施', trigger: 'disposal' }
    case '处置中':
      return { label: '更新处置进展', trigger: 'disposal' }
    case '已办结':
      return { label: '查看归档材料', trigger: 'archive' }
    default:
      return null
  }
}

export function getClueDefaultWorkspace(c: AbnormalBehaviorClue): ClueWorkspace {
  switch (c.stage) {
    case '待核实':
    case '核实中':
      return 'verification'
    case '待认定':
      return 'recognition'
    case '已认定待处置':
    case '处置中':
      return 'disposal'
    case '已办结':
      return 'records'
    default:
      return 'overview'
  }
}

export function getClueDetailView(clue: AbnormalBehaviorClue): ClueDetailView {
  const { conclusion, hint, todo, nextStageNote } = clueConclusion(clue)
  const phases = getCluePhaseStatuses(clue)
  const readiness = getRecognitionReadiness(clue)
  const canRecognize = canEnterRecognition(clue)
  const recognized = clue.recognitionResult === '认定为异常行为'
  const notRecognized = clue.recognitionResult === '不认定为异常行为'
  const undecided = clue.recognitionResult === '暂无法认定'
  const inDisposal = recognized && ['已认定待处置', '处置中', '已办结'].includes(clue.stage)

  return {
    clue,
    monitoringLevel: clue.monitoringLevel,
    stage: clue.stage,
    conclusion,
    hint,
    primaryAction: getCluePrimaryAction(clue),
    defaultWorkspace: getClueDefaultWorkspace(clue),
    phases,
    readiness,
    canRecognize,
    recognitionResult: clue.recognitionResult,
    recognized,
    notRecognized,
    undecided,
    // 正式处置必须以“认定为异常行为”为前提
    canDispose: recognized && ['已认定待处置', '处置中'].includes(clue.stage),
    inDisposal,
    todo,
    nextStageNote,
  }
}

// ---------- 市场主体详情 ----------

export interface EntityDetailView {
  entity: MarketEntity
  profile: ReturnType<typeof getEntityProfile>
  derived: ReturnType<typeof getEntityDerivedStats>
  /** 当前关注摘要（客观事实，不含风险评分） */
  attentionSummary: string
  /** 当前最重要事项 */
  topAttention: ReturnType<typeof getEntityProfile>['topAttention']
  /** 核心数字（4—5项，时间口径清楚） */
  core: {
    recentFormalResults: number
    reachConditionCount: number
    activeClueCount: number
    involvedScenarioCount: number
    overdueClueCount: number
    trialCount: number
  }
  /** 唯一主要操作（按当前最重要事项选择） */
  primaryAction: PrimaryAction
  /** 正式与试算结果分开 */
  formalResults: MonitoringResult[]
  trialResults: MonitoringResult[]
  /** 在办与已办结线索分开 */
  activeClues: AbnormalBehaviorClue[]
  closedClues: AbnormalBehaviorClue[]
  /** 涉及场景 */
  scenarioDistribution: ReturnType<typeof getEntityScenarioDistribution>
  /** 数据影响 */
  dataIssues: ReturnType<typeof getDataIssues>
  /** 数据状态说明 */
  dataNote: string | null
}

function entityAttentionText(e: MarketEntity, activeClues: AbnormalBehaviorClue[], formalResults: MonitoringResult[], involvedScenarioCount: number, range: TimeRange): string {
  if (activeClues.length > 0) {
    const overdue = activeClues.filter(c => c.deadlineStatus === '已超期')
    if (overdue.length > 0) return `当前存在 ${overdue.length} 条已超期在办线索，建议优先查看。`
    const severe = activeClues.find(c => c.monitoringLevel === '严重')
    if (severe) return '当前存在正式严重预警线索，尚处于事实核实阶段。'
    const reverify = activeClues.find(c => c.dataUpdateNotice)
    if (reverify) return '来源数据更新，相关线索需要重新核实。'
    const nearing = activeClues.filter(c => c.deadlineStatus === '临期')
    if (nearing.length > 0) return `当前存在 ${nearing.length} 条临近期限的在办线索。`
    return `当前存在 ${activeClues.length} 条在办异常行为线索。`
  }
  const bounds = getTimeRangeBounds(range)
  const reach = formalResults.filter(r => r.judgement === '达到线索生成条件' && r.formationTime >= bounds.from && r.formationTime <= bounds.to)
  if (reach.length > 0) return `近期形成 ${reach.length} 条达到线索生成条件的正式结果。`
  if (involvedScenarioCount >= 2) return `近期涉及 ${involvedScenarioCount} 个风险监测场景。`
  if (formalResults.length > 0) return `近期形成 ${formalResults.length} 条正式监测结果。`
  if (e.marketStatus !== '正常参与') return `市场参与状态为「${e.marketStatus}」，历史记录仍可查询。`
  if (e.dataStatus !== '数据完整') return '部分数据不完整，可能影响市场行为与关联分析。'
  return '近期正常参与市场，当前统计范围内暂无需要展示的正式监测结果或在办线索。'
}

function entityPrimaryAction(e: MarketEntity, activeClues: AbnormalBehaviorClue[], formalResults: MonitoringResult[], range: TimeRange): PrimaryAction {
  const overdue = activeClues.find(c => c.deadlineStatus === '已超期')
  if (overdue) return { label: '查看在办线索', href: `/clues/${overdue.id}` }
  const severe = activeClues.find(c => c.monitoringLevel === '严重')
  if (severe) return { label: '查看在办线索', href: `/clues/${severe.id}` }
  const reverify = activeClues.find(c => c.dataUpdateNotice)
  if (reverify) return { label: '查看在办线索', href: `/clues/${reverify.id}` }
  const nearing = activeClues.find(c => c.deadlineStatus === '临期')
  if (nearing) return { label: '查看在办线索', href: `/clues/${nearing.id}` }
  const bounds = getTimeRangeBounds(range)
  const reach = formalResults.find(r => r.judgement === '达到线索生成条件' && r.formationTime >= bounds.from && r.formationTime <= bounds.to)
  if (reach) return { label: '查看近期结果', href: `/monitoring-results/${reach.id}` }
  if (activeClues.length > 0) return { label: '查看在办线索', href: `/clues/${activeClues[0].id}` }
  if (formalResults.length > 0) return { label: '查看近期结果', href: `/monitoring-results?entityId=${e.id}&resultType=formal` }
  return { label: '查看市场行为', href: `#market-behavior` }
}

export function getEntityDetailView(entityId: string, range: TimeRange = '近7天'): EntityDetailView | null {
  const entity = getEntityById(entityId)
  if (!entity) return null
  const profile = getEntityProfile(entityId, range)
  const derived = getEntityDerivedStats(entityId, range)
  const bounds = getTimeRangeBounds(range)
  const formalResults = getResults({ entityId, resultNature: '正式结果', dateFrom: bounds.from, dateTo: bounds.to, currentVersionOnly: true })
  const trialResults = getResults({ entityId, resultNature: '试算结果' })
  const activeClues = getClues({ entityId, tab: 'active' })
  const closedClues = getClues({ entityId, tab: 'closed' })
  const scenarioDistribution = getEntityScenarioDistribution(entityId, range)
  const issues = getDataIssues({}).filter(d => d.affectedResultIds.some(id => formalResults.some(r => r.id === id)) || d.affectedClueIds.some(id => activeClues.some(c => c.id === id)))
  const activeIssues = issues.filter(d => d.status !== '已完成')

  return {
    entity,
    profile,
    derived,
    attentionSummary: entityAttentionText(entity, activeClues, formalResults, derived.involvedScenarioCount, range),
    topAttention: profile.topAttention,
    core: {
      recentFormalResults: formalResults.length,
      reachConditionCount: profile.reachConditionCount,
      activeClueCount: derived.activeClueCount,
      involvedScenarioCount: derived.involvedScenarioCount,
      overdueClueCount: derived.activeOverdueClueCount,
      trialCount: trialResults.length,
    },
    primaryAction: entityPrimaryAction(entity, activeClues, formalResults, range),
    formalResults,
    trialResults,
    activeClues,
    closedClues,
    scenarioDistribution,
    dataIssues: activeIssues,
    dataNote: entity.importantDataNote ?? null,
  }
}

// ---------- 结果→线索跨页一致性辅助 ----------

/** 某结果关联线索的详情数据是否与线索详情同一对象（跨详情页一致性） */
export function getResultAssociatedClueId(resultId: string): string | null {
  const result = results.find(r => r.id === resultId)
  return result?.associatedClueId ?? null
}

/** 某主体在办线索集合（供主体详情/结果详情与线索工作台一致性断言） */
export function getEntityActiveClues(entityId: string): AbnormalBehaviorClue[] {
  return clues.filter(c => c.entityId === entityId && c.stage !== '已办结')
}
