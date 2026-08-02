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
  /** P04 页签：active 在办 / closed 已办结 */
  tab?: 'active' | 'closed'
  /** 来源上下文标识，如 from=scenario / from=result */
  from?: string
}

const LIST_PARAM_KEYS: (keyof ListParams)[] = [
  'timeRange',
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
  'sort',
  'tab',
  'from',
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
  tab: ['active', 'closed'],
}

/** 自由文本参数：不校验枚举，但拒绝超长值 */
const FREE_KEYS: (keyof ListParams)[] = ['scenarioId', 'entityId', 'monitorObject', 'trialVersion', 'keyword', 'sort', 'from']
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
    } else if (key === 'tab' && (raw === 'active' || raw === 'closed')) {
      result.tab = raw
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
