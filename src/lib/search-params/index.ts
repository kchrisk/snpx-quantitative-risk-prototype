import { RISK_CATEGORY_LABELS } from '@/config/risk-categories'
import {
  RISK_DOMAINS,
  RULE_STATUSES,
  RUN_STATUSES,
  RESULT_JUDGEMENTS,
  RESULT_DESTINATIONS,
  DATA_STATUSES,
  CLUE_STAGES,
  MONITORING_LEVELS,
  DEADLINE_STATUSES,
  CLUE_SOURCES,
  RECOGNITION_RESULTS,
  TIME_RANGES,
  ENTITY_TYPES,
  PARTICIPATION_STATUSES,
  MONITORING_DATA_CATEGORIES,
  DATA_ISSUE_TYPES,
  IMPACT_LEVELS,
  ISSUE_STATUSES,
  DATA_CATEGORIES,
  FORMAL_RULE_STATUSES,
  RULE_PURPOSES,
  KNOWLEDGE_TAB_VALUES,
  type TimeRange,
} from '@/config/filter-options'

// ============================================================
// 统一 URL 查询参数契约
// 页面筛选、页签、来源上下文均通过本模块解析 / 生成，
// 不在各页面重复编写解析逻辑。非法参数回退到安全默认值。
// ============================================================

/** 统一支持的查询参数集合（页面无关） */
export interface ListParams {
  timeRange?: TimeRange
  /** P01 驾驶舱监测时间：最新完整监测日 / 今日 / 近7天 / 近30天 */
  monitoringTime?: string
  riskDomain?: string
  scenarioId?: string
  ruleStatus?: string
  /** 场景运行情况 */
  operationStatus?: string
  /** P03 页签：formal 正式结果 / trial 试算结果 */
  resultType?: 'formal' | 'trial'
  judgement?: string
  destination?: string
  dataStatus?: string
  entityId?: string
  /** P03 正式结果：监测对象（主体/账号/接口名称） */
  monitorObject?: string
  /** P03 试算结果：试算版本（候选规则ID） */
  trialVersion?: string
  /** 线索办理阶段 */
  clueStage?: string
  /** 线索来源 */
  source?: string
  /** 已办结线索：认定结果 */
  recognition?: string
  /** 监测等级或场景阶段 */
  monitoringLevel?: string
  /** 办理期限状态：临期 / 已超期 / 正常 */
  deadlineStatus?: string
  /** 负责人 */
  owner?: string
  keyword?: string
  sort?: string
  /** 页签：P04 active/closed；D04 overview/…/records；P07 current/history；P08 六个知识页签 slug；预警处置 warnings/disposals/completed；监管资料 scenario-archives；P03 重点主体 focus/all */
  tab?:
    | 'active'
    | 'closed'
    | 'focus'
    | 'all'
    | 'overview'
    | 'market-behavior'
    | 'monitoring'
    | 'clues'
    | 'relationships'
    | 'records'
    | 'current'
    | 'history'
    | 'formal-rules'
    | 'candidate-rules'
    | 'comparison-refs'
    | 'regulations'
    | 'business-terms'
    | 'case-experiences'
    | 'warnings'
    | 'disposals'
    | 'completed'
    | 'scenario-archives'
  /** 常用业务视图（场景目录/监测结果/线索工作台/重点主体/预警处置共用）：写入 URL，刷新保持 */
  view?: string
  /** 来源上下文标识，如 from=scenario / from=result */
  from?: string
  /** P05 主体类型筛选 */
  entityType?: string
  /** P05 市场参与状态筛选 */
  participationStatus?: string
  /** P05 参与市场/交易品种筛选 */
  market?: string
  /** P05 是否形成风险监测结果：1 有 / 0 无 */
  hasResults?: '1' | '0'
  /** P05 是否存在在办异常行为线索：1 有 / 0 无 */
  hasActiveClues?: '1' | '0'
  /** P05 涉及场景数量（至少 N 个） */
  scenarioCount?: string
  /** P06 数据分类页签 slug */
  category?: string
  /** P06 记录详情定位 */
  recordId?: string
  /** D04 高亮定位的结果/线索/关系 */
  highlightId?: string
  /** 从 D04 进入 P06 时保留的主体页签，返回时恢复 */
  backTab?: string
  /** P06 交易申报：操作类型关键词 */
  opType?: string
  /** P06 记录业务状态筛选 */
  businessStatus?: string
  /** P06 主体与账号：主体类型筛选 */
  accountEntityType?: string
  /** P06 主体与账号：账号编码筛选 */
  accountCode?: string
  /** P06 主体与账号：操作人员筛选 */
  operatorName?: string
  /** P06 主体与账号：代理机构筛选 */
  agencyName?: string
  /** P06 主体与账号：关系状态筛选 */
  relationStatus?: string
  /** P06 来源：风险监测结果ID */
  resultId?: string
  /** P06 来源：异常行为线索ID */
  clueId?: string
  /** P07 数据问题类型 */
  issueType?: string
  /** P07 数据问题影响程度 */
  impactLevel?: string
  /** P07 数据问题处理状态 */
  processingStatus?: string
  /** P07 是否影响异常行为线索：1 有 / 0 无 */
  affectsClue?: '1' | '0'
  /** P07 问题详情定位 */
  issueId?: string
  /** P07 数据分类 */
  dataCategory?: string
  /** P08 内容类型（六页签内进一步细分） */
  contentType?: string
  /** P08 通用状态筛选 */
  status?: string
  /** P08 生效时间（近7天/近30天/近90天等） */
  effectiveTime?: string
  /** P08 正式规则详情定位 */
  ruleId?: string
  /** P08 监管制度详情定位 */
  documentId?: string
  /** P08 业务口径详情定位 */
  termId?: string
  /** P08 案例详情定位 */
  caseId?: string
  /** P08 比较参考详情定位 */
  refId?: string
  /** P08 规则版本定位 */
  ruleVersion?: string
  /** P08 制度条款定位 */
  clauseId?: string
  /** 线索详情定位区域（从预警处置等新入口进入时滚动定位） */
  section?: string
  /** 详情页工作区页签（场景/结果/线索详情共用），写入 URL 刷新可恢复 */
  ws?: string
}

const LIST_PARAM_KEYS: (keyof ListParams)[] = [
  'timeRange',
  'monitoringTime',
  'riskDomain',
  'scenarioId',
  'ruleStatus',
  'operationStatus',
  'resultType',
  'judgement',
  'destination',
  'dataStatus',
  'entityId',
  'monitorObject',
  'trialVersion',
  'clueStage',
  'source',
  'recognition',
  'monitoringLevel',
  'deadlineStatus',
  'owner',
  'keyword',
  'view',
  'sort',
  'tab',
  'from',
  'entityType',
  'participationStatus',
  'market',
  'hasResults',
  'hasActiveClues',
  'scenarioCount',
  'category',
  'recordId',
  'highlightId',
  'backTab',
  'resultId',
  'clueId',
  'opType',
  'businessStatus',
  'accountEntityType',
  'accountCode',
  'operatorName',
  'agencyName',
  'relationStatus',
  'issueType',
  'impactLevel',
  'processingStatus',
  'affectsClue',
  'issueId',
  'dataCategory',
  'contentType',
  'status',
  'effectiveTime',
  'ruleId',
  'documentId',
  'termId',
  'caseId',
  'refId',
  'ruleVersion',
  'clauseId',
  'section',
  'ws',
]

type WhitelistMap = Partial<Record<keyof ListParams, readonly string[]>>

const WHITELISTS: WhitelistMap = {
  timeRange: TIME_RANGES,
  riskDomain: RISK_DOMAINS,
  ruleStatus: RULE_STATUSES,
  operationStatus: RUN_STATUSES,
  resultType: ['formal', 'trial'],
  judgement: RESULT_JUDGEMENTS,
  destination: RESULT_DESTINATIONS,
  dataStatus: DATA_STATUSES,
  clueStage: CLUE_STAGES,
  source: CLUE_SOURCES,
  recognition: RECOGNITION_RESULTS,
  monitoringLevel: MONITORING_LEVELS,
  deadlineStatus: DEADLINE_STATUSES,
  tab: [
    'active',
    'closed',
    'focus',
    'all',
    'overview',
    'market-behavior',
    'monitoring',
    'clues',
    'relationships',
    'records',
    'current',
    'history',
    ...KNOWLEDGE_TAB_VALUES,
    'warnings',
    'disposals',
    'completed',
    'scenario-archives',
  ],
  entityType: ENTITY_TYPES,
  participationStatus: PARTICIPATION_STATUSES,
  hasResults: ['1', '0'],
  hasActiveClues: ['1', '0'],
  category: [...MONITORING_DATA_CATEGORIES.map(c => c.slug), ...RISK_CATEGORY_LABELS],
  accountEntityType: ENTITY_TYPES,
  relationStatus: ['已确认', '已备案', '待核实', '已失效', '存在争议'],
  issueType: DATA_ISSUE_TYPES,
  impactLevel: IMPACT_LEVELS,
  processingStatus: ISSUE_STATUSES,
  affectsClue: ['1', '0'],
  dataCategory: DATA_CATEGORIES,
  contentType: [...DATA_ISSUE_TYPES, ...RULE_PURPOSES, ...FORMAL_RULE_STATUSES],
}

/** 自由文本参数：不校验枚举，但拒绝超长值 */
const FREE_KEYS: (keyof ListParams)[] = [
  'monitoringTime',
  'view',
  'scenarioId',
  'entityId',
  'monitorObject',
  'trialVersion',
  'keyword',
  'sort',
  'from',
  'market',
  'scenarioCount',
  'recordId',
  'highlightId',
  'backTab',
  'opType',
  'businessStatus',
  'accountCode',
  'operatorName',
  'agencyName',
  'resultId',
  'clueId',
  'status',
  'effectiveTime',
  'issueId',
  'ruleId',
  'documentId',
  'termId',
  'caseId',
  'refId',
  'ruleVersion',
  'clauseId',
  'section',
  'ws',
]

const MAX_LENGTH = 64

function isAllowed(key: keyof ListParams, value: string): boolean {
  const whitelist = WHITELISTS[key]
  if (whitelist) return whitelist.includes(value)
  if (FREE_KEYS.includes(key)) return value.length <= MAX_LENGTH
  return false
}

/** 将 URLSearchParams 解析为经过校验的 ListParams，非法参数回退到默认值（省略） */
export function parseListParams(search: URLSearchParams): ListParams {
  const result: ListParams = {}
  for (const key of LIST_PARAM_KEYS) {
    const raw = search.get(key)
    if (raw == null || raw === '') continue
    if (!isAllowed(key, raw)) continue
    // 类型收窄：已知枚举键
    if (key === 'resultType' && (raw === 'formal' || raw === 'trial')) {
      result.resultType = raw
    } else if (key === 'tab' && typeof raw === 'string') {
      // 页签值已通过 WHITELISTS 校验
      result.tab = raw as ListParams['tab']
    } else if (key === 'timeRange' && (raw === '近7天' || raw === '近30天')) {
      result.timeRange = raw
    } else {
      ;(result as Record<string, string>)[key] = raw
    }
  }
  return result
}

/** 由 ListParams 生成查询字符串（不含空值） */
export function buildListQuery(params: Partial<ListParams>): string {
  const search = new URLSearchParams()
  for (const key of LIST_PARAM_KEYS) {
    const value = params[key]
    if (value == null || value === '') continue
    search.set(key, String(value))
  }
  const s = search.toString()
  return s ? `?${s}` : ''
}

/** 在现有查询参数基础上更新单个参数；value 为空则删除该参数 */
export function updateParam(current: URLSearchParams, key: string, value?: string | null): string {
  const next = new URLSearchParams(current)
  if (value == null || value === '') {
    next.delete(key)
  } else {
    next.set(key, value)
  }
  const s = next.toString()
  return s ? `?${s}` : ''
}

/** 删除若干参数后生成查询字符串 */
export function removeParams(current: URLSearchParams, keys: string[]): string {
  const next = new URLSearchParams(current)
  for (const k of keys) next.delete(k)
  const s = next.toString()
  return s ? `?${s}` : ''
}

/** 从纯对象构造 URLSearchParams（用于直接跳转） */
export function toSearchParams(params: Partial<ListParams>): URLSearchParams {
  const search = new URLSearchParams()
  for (const key of LIST_PARAM_KEYS) {
    const value = params[key]
    if (value == null || value === '') continue
    search.set(key, String(value))
  }
  return search
}

/**
 * 从列表页进入详情页时携带来源与当前筛选上下文。
 * 返回时详情页通过 backParams 恢复原页签、视图与筛选。
 */
export function detailHrefWithContext(basePath: string, id: string, source: string, search: URLSearchParams): string {
  const next = new URLSearchParams(search)
  next.set('from', source)
  const s = next.toString()
  return `${basePath}/${id}${s ? `?${s}` : ''}`
}
