import type { MonitoringResult } from '@/domains/types'
import { getFormalRules, getCandidateRules } from '@/mocks/selectors'

/** 依据结果所属场景的正式规则/候选规则生成“规则条件逐项核对”表 */
export function getResultRuleChecks(result: MonitoringResult): {
  condition: string
  requirement: string
  actual: string
  result: string
}[] {
  if (result.resultNature === '试算结果') {
    const candidates = getCandidateRules(result.scenarioId)
    if (candidates.length === 0) {
      return [
        {
          condition: '试算口径',
          requirement: '候选参数',
          actual: result.trialMeta?.parameterNote ?? '—',
          result: '试算命中',
        },
      ]
    }
    return candidates.map(c => ({
      condition: c.name,
      requirement: c.candidateThreshold ?? '候选参数',
      actual: result.trialMeta?.parameterNote ?? result.factSummary.slice(0, 24),
      result: result.judgement === '试算命中' ? '试算命中' : '候选边界',
    }))
  }

  const formalRules = getFormalRules(result.scenarioId)
  const conditions = formalRules[0]?.conditions ?? []
  const reached = result.judgement === '达到线索生成条件'
  if (conditions.length === 0) {
    return [
      {
        condition: '线索生成条件',
        requirement: '以当前生效规则为准',
        actual: result.judgement,
        result: reached ? '满足' : '未达条件',
      },
    ]
  }
  return conditions.map(c => ({
    condition: c.item,
    requirement: c.requirement,
    actual: result.keyFacts[c.item] ?? '—',
    result: reached ? '满足' : '未达条件',
  }))
}

/** 生成证据与原始记录清单摘要 */
export function getResultEvidence(result: MonitoringResult): { name: string; count: string; status: string }[] {
  const accessRelated = result.scenarioId.startsWith('R6')
  const tradeRelated = result.scenarioId.startsWith('R2') || result.scenarioId.startsWith('R3')
  const rows: { name: string; count: string; status: string }[] = []

  if (accessRelated) {
    rows.push({ name: '访问与接口日志', count: `${result.evidenceIds.length}组`, status: '完整' })
    rows.push({ name: '账号与权限关系', count: '1份', status: '已核对' })
  }
  if (tradeRelated) {
    rows.push({ name: '申报、修改与撤回记录', count: '12条', status: '完整' })
    rows.push({ name: '成交与出清记录', count: '3项', status: '完整' })
  }
  if (result.scenarioId === 'R3-S01') {
    rows.push({ name: '同场市场均价', count: '1份', status: result.dataStatus === '数据完整' ? '完整' : '部分缺失' })
  }
  rows.push({ name: '指标计算明细', count: '2项', status: '已复核' })
  rows.push({ name: '规则依据', count: '1份', status: '已生效' })
  rows.push({ name: '市场背景', count: '3项', status: result.dataStatus === '数据完整' ? '完整' : '部分缺失' })
  rows.push({ name: '主体说明', count: '0份', status: '待后续核实' })
  return rows
}
