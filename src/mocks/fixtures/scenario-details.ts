import type { MonitoringScenario } from '@/domains/types'
import { getFormalRules, getCandidateRules, getComparisonRefs } from '../selectors'

// ============================================================
// D01 场景详情解释数据
// 仅用于解释场景监测什么、如何判断、何时生成线索，
// 不包含规则编辑、阈值修改或审批功能。
// ============================================================

export interface ScenarioDetail {
  /** 监测逻辑步骤 */
  logicSteps: string[]
  /** 线索生成条件（逐项） */
  clueConditions: { item: string; requirement: string; status: string }[]
  /** 需要核实的合理情形 */
  reasonableScenarios: string[]
  /** 比较参考说明 */
  comparisonSummary: string[]
  /** 数据要求（业务名称） */
  dataRequirements: string[]
  /** 数据状态 */
  dataStatus: { keyData: string; auxData: string; impact: string }
  /** 待确认问题（待核准场景） */
  pendingIssues?: string
}

const DETAILS: Record<string, ScenarioDetail> = {
  'R2-S10': {
    logicSteps: [
      '获取申报和撤回记录',
      '还原关门前操作过程',
      '计算撤回次数和调价幅度',
      '核对适用范围和数据完整性',
      '按已生效规则判断',
      '形成监测结果',
      '达到线索生成条件时生成异常行为线索',
    ],
    clueConditions: [
      { item: '监测时间范围', requirement: '关门前规定时间窗口', status: '已明确' },
      { item: '有效撤回次数', requirement: '≥4次', status: '已生效' },
      { item: '最大调价幅度', requirement: '≥30%', status: '已生效' },
      { item: '条件组合关系', requirement: '时间、次数和幅度共同判断', status: '已生效' },
      { item: '数据条件', requirement: '关键申报记录完整', status: '已明确' },
    ],
    reasonableScenarios: [
      '交易规则或系统参数临时调整',
      '系统异常导致重复提交',
      '经营主体根据公开市场信息正常调整申报',
      '撤回记录是否属于有效申报',
      '其他经核实成立的业务原因',
    ],
    comparisonSummary: ['主体自身关门前撤回历史基准', '同场其他主体关门前行为', '近期市场整体变化'],
    dataRequirements: ['主体与交易账号', '申报、修改和撤回记录', '交易关门时间', '申报价格和电量', '交易活动及申报方向', '系统操作记录'],
    dataStatus: { keyData: '关键申报记录完整', auxData: '部分市场背景信息缺失', impact: '不影响撤回次数与调价幅度判断，可能影响操作原因解释' },
  },
  'R2-S03': {
    logicSteps: [
      '获取主体组合申报记录',
      '还原十段报价与提交时间',
      '计算价格、时间和电量相似度',
      '核对主体代理与关联关系',
      '按待核准口径试算',
      '形成试算结果（不生成正式线索）',
    ],
    clueConditions: [
      { item: '价格相似度', requirement: '候选阈值 1%（待核准）', status: '待核准' },
      { item: '平均提交时间差', requirement: '候选阈值 5秒（待核准）', status: '待核准' },
      { item: '电量曲线相似度', requirement: '候选阈值（待核准）', status: '待核准' },
      { item: '已备案代理关系', requirement: '有合理解释时不计入趋同', status: '待确认' },
    ],
    reasonableScenarios: [
      '存在已备案的共同代理关系',
      '同类型主体基于公开信息形成的趋同报价',
      '共用一个交易辅助系统的合法情形',
      '时段负荷特性一致导致的报价趋同',
    ],
    comparisonSummary: ['同类主体申报趋同基准', '主体组合历史申报差异'],
    dataRequirements: ['主体组合十段报价', '申报提交时间', '申报电量曲线', '主体代理与关联关系'],
    dataStatus: { keyData: '部分主体十段报价不完整', auxData: '代理关系备案待确认', impact: '部分主体组合暂无法形成可靠试算结果' },
    pendingIssues: '价格相似度、提交时间差和电量相似度的候选阈值需更多历史数据验证，当前仅用于业务评审。',
  },
  'R3-S01': {
    logicSteps: [
      '获取主体成交记录',
      '获取同场市场均价',
      '计算偏离方向与幅度',
      '统计连续偏离天数',
      '核对关键数据完整性',
      '形成监测结果或转入数据运行监测',
    ],
    clueConditions: [
      { item: '偏离方向', requirement: '成交价高于或低于同场市场均价', status: '已明确' },
      { item: '偏离幅度', requirement: '≥10%', status: '已生效' },
      { item: '连续偏离天数', requirement: '≥5日', status: '已生效' },
      { item: '关键数据条件', requirement: '同场市场均价完整时方可判断', status: '数据延迟' },
    ],
    reasonableScenarios: [
      '电网故障或极端天气导致的正常价差',
      '节假日负荷特性变化',
      '主体机组特性导致的价格区间差异',
      '公开市场信息变化导致的成交价格调整',
    ],
    comparisonSummary: ['同场市场均价历史参考', '主体自身历史成交价'],
    dataRequirements: ['主体成交记录', '同场市场均价', '出清结果', '市场运行背景'],
    dataStatus: { keyData: '同场市场均价延迟', auxData: '主体成交记录完整', impact: '当前无法完成偏离度判断，受影响时间范围内不形成新正式结果' },
  },
  'R6-S05': {
    logicSteps: [
      '获取接口与凭证访问日志',
      '计算访问频率与时段分布',
      '识别权限范围外请求',
      '匹配已备案自动化任务',
      '按已生效规则判断',
      '形成监测结果',
      '必要时触发临时系统保护措施',
    ],
    clueConditions: [
      { item: '接口访问频率', requirement: '超正常频次阈值', status: '已生效' },
      { item: '越权请求', requirement: '发生越权请求', status: '已生效' },
      { item: '授权任务匹配', requirement: '未匹配已备案任务时加强判断', status: '已生效' },
    ],
    reasonableScenarios: [
      '匹配已备案的数据同步任务',
      '已授权自动化任务',
      '系统维护窗口期的合法访问',
      '公开接口的正常业务查询',
    ],
    comparisonSummary: ['接口正常访问行为基准', '同类接口访问频次'],
    dataRequirements: ['接口访问日志', '凭证与账号关系', '授权任务清单', '系统限流与保护记录'],
    dataStatus: { keyData: '访问日志完整', auxData: '部分账号归属待确认', impact: '不影响访问频率与越权请求判断，可能影响对象溯源' },
  },
}

/** 获取场景详情；对未单独配置的场景从规则与场景描述生成通用解释 */
export function getScenarioDetail(scenario: MonitoringScenario): ScenarioDetail {
  const curated = DETAILS[scenario.id]
  if (curated) return curated

  const formal = getFormalRules(scenario.id)
  const candidate = getCandidateRules(scenario.id)
  const refs = getComparisonRefs(scenario.id)

  const conditions =
    formal[0]?.conditions.map(c => ({ item: c.item, requirement: c.requirement, status: '已生效' as const })) ??
    candidate.map(c => ({ item: c.name, requirement: c.candidateThreshold ?? '待核准', status: '待核准' as const }))

  return {
    logicSteps: [
      `获取${scenario.monitorTarget}相关数据`,
      '还原业务事实与过程',
      '计算监测指标',
      '核对适用范围和数据完整性',
      '按当前规则判断',
      '形成监测结果',
    ],
    clueConditions:
      conditions.length > 0
        ? conditions
        : [{ item: '线索生成条件', requirement: '以当前规则为准', status: '待确认' }],
    reasonableScenarios:
      formal[0]?.exclusionScenarios ?? ['是否存在经核实成立的合理业务原因', '是否受系统或参数临时调整影响'],
    comparisonSummary: refs.map(r => r.name),
    dataRequirements: [scenario.monitorTarget, '相关业务原始记录', '市场运行背景'],
    dataStatus: {
      keyData: scenario.runStatus === '暂不可监测' ? '关键数据缺失或延迟' : '关键数据完整',
      auxData: '辅助数据按需补充',
      impact: scenario.runStatus === '暂不可监测' ? '当前暂不可形成可靠结果' : '可支持当前判断',
    },
  }
}
