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

/** P05 主体类型（与 MarketEntity.type 保持一致） */
export const ENTITY_TYPES = [
  '发电企业',
  '售电公司',
  '电力用户',
  '新型经营主体',
  '聚合商',
  '储能主体',
  '独立辅助服务主体',
  '技术服务主体',
  '其他',
] as const

/** P05 市场参与状态 */
export const PARTICIPATION_STATUSES = ['正常参与', '暂停', '退出'] as const

/** P05 参与市场选项（以已有主体 markets 为准，去重后供筛选） */
export const MARKET_OPTIONS = [
  '日前电能量市场',
  '中长期市场',
  '调频辅助服务市场',
  '备用辅助服务市场',
  '零售市场',
  '绿电交易',
  '需求响应',
  '技术服务',
  '跨省跨区交易',
  '综合能源服务',
] as const

/** P05 主体排序选项（排序只表示查看顺序，不构成风险排名） */
export const ENTITY_SORTS = [
  { value: 'priority', label: '默认优先顺序' },
  { value: 'name', label: '主体名称' },
  { value: 'type', label: '主体类型' },
  { value: 'lastTrade', label: '最近交易时间' },
  { value: 'resultCount', label: '结果数量' },
  { value: 'clueCount', label: '在办线索数量' },
  { value: 'scenarioCount', label: '涉及场景数量' },
] as const

/** P06 监测数据六个分类：slug 用于 URL，label 用于展示与查询；结算数据为数据能力缺口 */
export const MONITORING_DATA_CATEGORIES = [
  { slug: 'accounts', label: '主体与账号' },
  { slug: 'submission', label: '交易申报' },
  { slug: 'trade', label: '成交与出清' },
  { slug: 'settlement', label: '结算数据' },
  { slug: 'access', label: '系统访问' },
  { slug: 'reference', label: '市场运行参考' },
] as const

export const CATEGORY_SLUG_TO_LABEL: Record<string, string> = Object.fromEntries(
  MONITORING_DATA_CATEGORIES.map(c => [c.slug, c.label]),
)

export const CATEGORY_LABEL_TO_SLUG: Record<string, string> = Object.fromEntries(
  MONITORING_DATA_CATEGORIES.map(c => [c.label, c.slug]),
)

/** D04 关联关系类型（与 EntityRelationKind 保持一致） */
export const RELATION_KINDS = [
  '主体—账号',
  '主体—人员',
  '主体—代理机构',
  '主体—交易单元',
  '主体—资源单元',
  '主体—设备',
  '主体—网络地址',
  '主体—其他主体',
] as const

/** 主体关系状态（统一五种状态） */
export const ENTITY_RELATION_STATUSES = ['已确认', '已备案', '待核实', '已失效', '存在争议'] as const

// ============================================================
// P07 数据运行监测 筛选选项
// ============================================================

export const DATA_ISSUE_TYPES = [
  '数据缺失',
  '数据延迟',
  '数据不完整',
  '数据冲突',
  '关系未关联',
  '计算失败',
  '规则运行异常',
  '数据修正',
] as const

export const IMPACT_LEVELS = ['部分受影响', '暂不可监测', '待确认影响'] as const

export const ISSUE_STATUSES = [
  '待处理',
  '处理中',
  '待确认影响',
  '已恢复待重算',
  '重算中',
  '待业务复核',
  '已完成',
] as const

export const DATA_CATEGORIES = [
  '交易申报',
  '成交与出清',
  '市场运行参考',
  '主体与账号',
  '系统访问',
  '计算任务',
  '规则运行',
] as const

// ============================================================
// P08 规则与知识 筛选选项
// ============================================================

export const FORMAL_RULE_STATUSES = ['已生效', '即将生效', '即将失效', '已被替代', '已停止使用'] as const

export const CANDIDATE_STAGES = [
  '业务设计',
  '数据核实',
  '历史试算',
  '业务评审',
  '审批中',
  '已批准待生效',
] as const

export const COMPARISON_STATUSES = ['可用', '部分数据受影响', '暂不可用', '正在更新', '已停止使用'] as const

export const DOCUMENT_STATUSES = ['现行有效', '已修订', '已废止', '尚未生效', '征求意见稿'] as const

export const RULE_PURPOSES = [
  '形成风险监测结果',
  '生成异常行为线索',
  '确定监测等级',
  '确定场景阶段',
  '分类处置参考',
  '业务范围判断',
] as const

/** P08 六页签的 URL slug 值 */
export const KNOWLEDGE_TAB_SLUGS = {
  'formal-rules': '正式规则',
  'candidate-rules': '待核准口径',
  'comparison-refs': '比较参考',
  regulations: '监管制度',
  'business-terms': '业务口径',
  'case-experiences': '案例经验',
} as const

export const KNOWLEDGE_TAB_VALUES = Object.keys(KNOWLEDGE_TAB_SLUGS)
