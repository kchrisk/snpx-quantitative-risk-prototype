// ============================================================
// 六类风险识别分类（风险场景目录与风险监测结果共用）
// 六类分类仅用于按业务行为理解一期 18 个场景，
// 不是新的风险域、不是新的业务对象、不创建六类独立页面。
// 场景与分类的映射是单一配置源，两个页面共享，不得分别维护两套映射。
// 具体场景清单以一期 18 个批准场景为准。
// ============================================================

export interface RiskCategory {
  /** 分类唯一标识（URL slug 用） */
  key: string
  /** 业务名称 */
  label: string
  /** 该分类包含的批准场景编号 */
  scenarioIds: string[]
  /** 一句话业务说明 */
  description: string
}

export const RISK_CATEGORIES: RiskCategory[] = [
  {
    key: 'declaration-rhythm',
    label: '申报节奏与撤回调价',
    scenarioIds: ['R2-S10', 'R2-S13', 'R2-S14', 'R2-S04', 'R2-S05'],
    description: '识别申报撤回、调价、高频申报及报价习惯变化等申报节奏类行为。',
  },
  {
    key: 'identity-network',
    label: '主体身份与网络关联',
    scenarioIds: ['R2-S01', 'R2-S02'],
    description: '识别账号冒用、相同网络设备申报等主体身份与网络关联事实。',
  },
  {
    key: 'multi-party-convergence',
    label: '多主体趋同与特定对手',
    scenarioIds: ['R2-S03', 'R2-S12', 'R3-S03', 'R2-S11'],
    description: '识别多主体申报高度趋同、特定交易对手集中与关联主体成交情况。',
  },
  {
    key: 'price-deviation',
    label: '价格偏离与异常成交',
    scenarioIds: ['R3-S01', 'R3-S02', 'R3-S08'],
    description: '识别成交价格偏离、拆分标的买卖与异常成交等价格偏离类行为。',
  },
  {
    key: 'withdrawal-clearing',
    label: '撤单及出清影响',
    scenarioIds: ['R3-S07'],
    description: '识别大比例撤单并可能影响出清结果的申报撤回行为。',
  },
  {
    key: 'technical-security',
    label: '技术访问与系统安全',
    scenarioIds: ['R6-S04', 'R6-S05', 'R6-S06'],
    description: '识别系统访问、接口调用与账号安全类异常事件。',
  },
]

/** 场景编号 → 六类分类（供单一映射查询） */
export const SCENARIO_CATEGORY_MAP: Record<string, RiskCategory> = Object.fromEntries(
  RISK_CATEGORIES.flatMap(c => c.scenarioIds.map(sid => [sid, c])),
)

/** 按场景编号返回所属六类分类，无则返回 undefined */
export function getRiskCategoryForScenario(scenarioId: string): RiskCategory | undefined {
  return SCENARIO_CATEGORY_MAP[scenarioId]
}

/** 六类分类标签清单（URL 参数白名单用） */
export const RISK_CATEGORY_LABELS = RISK_CATEGORIES.map(c => c.label)
