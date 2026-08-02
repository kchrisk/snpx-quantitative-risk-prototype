// ============================================================
// 全站统一筛选选项配置
// 供 P02 / P03 / P04 及其详情页共享，避免同类筛选逻辑在多处重复。
// 选项值必须与 domains/types.ts 中的业务枚举保持一致。
// ============================================================

export const RISK_DOMAINS = [
  '交易申报与达成',
  '主体身份与网络关联',
  '成交与出清',
  '技术访问与系统安全',
  '其他',
] as const

export const RULE_STATUSES = ['已生效', '待核准', '未启用'] as const

export const RUN_STATUSES = ['正常', '部分受影响', '暂不可监测'] as const

export const RESULT_JUDGEMENTS = [
  '达到线索生成条件',
  '关注结果',
  '留存结果',
  '试算命中',
] as const

export const RESULT_DESTINATIONS = [
  '已生成异常行为线索',
  '持续关注中',
  '待查看',
  '已查看并留存',
  '试算无正式去向',
  '数据修正后已更新',
] as const

export const DATA_STATUSES = ['数据完整', '部分数据受影响', '关键数据缺失'] as const

export const CLUE_STAGES = [
  '待核实',
  '核实中',
  '待认定',
  '已认定待处置',
  '处置中',
  '已办结',
] as const

export const CLUE_SOURCES = ['系统监测', '投诉举报', '监管转办', '其他正式来源'] as const

export const MONITORING_LEVELS = [
  '一般',
  '严重',
  '首次发现',
  '重复发生',
  '待专业影响核查',
  '提示函后再次发生',
  '无',
] as const

export const DEADLINE_STATUSES = ['正常', '临期', '已超期'] as const

export const RECOGNITION_RESULTS = [
  '认定为异常行为',
  '不认定为异常行为',
  '暂无法认定',
  '尚未认定',
] as const

export const TIME_RANGES = ['近7天', '近30天'] as const

export type TimeRange = (typeof TIME_RANGES)[number]

/** 固定原型基准时间：近7天 / 近30天的起止日期（含当日） */
export function getTimeRangeBounds(range: TimeRange): { from: string; to: string } {
  // 原型固定当前日期 2026-08-02，不调用真实时间
  if (range === '近30天') {
    return { from: '2026-07-04T00:00:00+08:00', to: '2026-08-02T23:59:59+08:00' }
  }
  return { from: '2026-07-27T00:00:00+08:00', to: '2026-08-02T23:59:59+08:00' }
}

/** P02 场景排序选项 */
export const SCENARIO_SORTS = [
  { value: 'priority', label: '默认优先顺序' },
  { value: 'domain', label: '风险域' },
  { value: 'name', label: '场景名称' },
] as const

/** P03 结果排序选项（不引入风险评分排序） */
export const RESULT_SORTS = [
  { value: 'time', label: '形成时间倒序' },
  { value: 'scenario', label: '风险监测场景' },
  { value: 'judgement', label: '判断结果' },
  { value: 'destination', label: '当前去向' },
] as const

/** P04 线索排序选项 */
export const CLUE_SORTS = [
  { value: 'urgency', label: '办理紧迫性' },
  { value: 'time', label: '形成时间' },
  { value: 'deadline', label: '办理期限' },
  { value: 'scenario', label: '风险监测场景' },
  { value: 'assignee', label: '负责人' },
  { value: 'level', label: '监测等级/场景阶段' },
] as const
