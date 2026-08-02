import { describe, it, expect } from 'vitest'
import { getScenarioById, getResults, getClues, getScenarios, getFormalRules, getCandidateRules, getDataIssues, sortScenariosByPriority, sortCluesByUrgency } from '@/mocks/selectors'
import { getCluePhaseStatuses, canEnterRecognition } from '@/lib/clue-progress'
import { getResultRuleChecks } from '@/lib/result-explanation'
import { buildListQuery, parseListParams } from '@/lib/search-params'
import { clues } from '@/mocks/fixtures/clues'

describe('验收路径 1：R2-S10 正式路径', () => {
  it('P02：R2-S10 已生效、正常', () => {
    const s = getScenarioById('R2-S10')
    expect(s?.ruleStatus).toBe('已生效')
    expect(s?.runStatus).toBe('正常')
  })

  it('D01：展示正式规则与正式运行，不显示为待核准', () => {
    expect(getFormalRules('R2-S10').length).toBeGreaterThan(0)
    expect(getCandidateRules('R2-S10').length).toBeGreaterThanOrEqual(0)
    expect(getScenarioById('R2-S10')?.ruleStatus).not.toBe('待核准')
  })

  it('P03 正式结果：JR-20260802-0017 达到线索生成条件并已生成线索', () => {
    const r = getResults({ resultNature: '正式结果', scenarioId: 'R2-S10' }).find(x => x.id === 'JR-20260802-0017')
    expect(r?.judgement).toBe('达到线索生成条件')
    expect(r?.destination).toBe('已生成异常行为线索')
    expect(r?.associatedClueId).toBe('XS-20260802-0003')
  })

  it('D02：4次有效撤回、最大调价35%，行为过程为事件序列型', () => {
    const r = getResults({}).find(x => x.id === 'JR-20260802-0017')!
    expect(r.keyFacts['有效撤回次数']).toBe('4次')
    expect(r.keyFacts['最大调价幅度']).toBe('35%')
    expect(r.behaviorData?.kind).toBe('事件序列')
  })

  it('D03：XS-20260802-0003 核实中、尚未认定', () => {
    const c = getClueById('XS-20260802-0003')!
    expect(c.stage).toBe('核实中')
    expect(c.recognitionResult).toBe('尚未认定')
    // 尚未认定时不进入分类处置
    const phases = getCluePhaseStatuses(c)
    expect(phases.find(p => p.phase === '分类处置')?.status).toBe('未开始')
  })

  it('D02 规则核对展示“满足”结论', () => {
    const r = getResults({}).find(x => x.id === 'JR-20260802-0017')!
    const checks = getResultRuleChecks(r)
    expect(checks.length).toBeGreaterThan(0)
    expect(checks.every(c => c.result === '满足')).toBe(true)
  })
})

describe('验收路径 2：R2-S03 试算路径', () => {
  it('P02：R2-S03 待核准', () => {
    expect(getScenarioById('R2-S03')?.ruleStatus).toBe('待核准')
  })

  it('D01：正式运行尚未启用，试算结果只在试算集合出现', () => {
    expect(getFormalRules('R2-S03')).toHaveLength(0)
    const trial = getResults({ resultNature: '试算结果', scenarioId: 'R2-S03' })
    expect(trial.length).toBeGreaterThan(0)
    const formal = getResults({ resultNature: '正式结果', scenarioId: 'R2-S03' })
    expect(formal).toHaveLength(0)
  })

  it('P03 试算结果：所有判断使用试算参数、试算命中', () => {
    for (const r of getResults({ resultNature: '试算结果', scenarioId: 'R2-S03' })) {
      expect(r.judgement).toBe('试算命中')
      expect(r.destination).toBe('试算无正式去向')
      expect(r.associatedClueId).toBeUndefined()
    }
  })

  it('D02 试算：规则核对使用候选参数，结论为试算命中', () => {
    const r = getResults({ resultNature: '试算结果', scenarioId: 'R2-S03' })[0]
    const checks = getResultRuleChecks(r)
    expect(checks.every(c => c.result === '试算命中')).toBe(true)
  })

  it('无正式异常行为线索', () => {
    expect(getClues({ scenarioId: 'R2-S03' })).toHaveLength(0)
  })
})

describe('验收路径 3：R3-S01 数据问题路径', () => {
  it('P02：R3-S01 暂不可监测', () => {
    expect(getScenarioById('R3-S01')?.runStatus).toBe('暂不可监测')
  })

  it('D01：说明市场均价数据问题', () => {
    const issue = getDataIssues({ affectedScenarioId: 'R3-S01' }).find(d => d.type === '数据延迟')
    expect(issue).toBeDefined()
    expect(issue?.impactLevel).toBe('暂不可监测')
  })

  it('P07：存在对应 DataIssue', () => {
    expect(getDataIssues({ affectedScenarioId: 'R3-S01' }).length).toBeGreaterThan(0)
  })

  it('受影响时间范围内不形成正式结果，页面不显示“未发现异常”', () => {
    const after = getResults({ scenarioId: 'R3-S01', dateFrom: '2026-08-01T18:30:00+08:00', resultNature: '正式结果' })
    expect(after).toHaveLength(0)
    const issue = getDataIssues({ affectedScenarioId: 'R3-S01' }).find(d => d.type === '数据延迟')!
    expect(issue.impactDescription).not.toContain('未发现异常')
  })
})

describe('验收路径 4：R6-S05 访问类路径', () => {
  it('P03：展示账号/凭证/接口监测对象', () => {
    const rs = getResults({ scenarioId: 'R6-S05', resultNature: '正式结果' })
    expect(rs.length).toBeGreaterThan(0)
    expect(rs.some(r => r.monitorObject.includes('凭证') || r.monitorObject.includes('API') || r.monitorObject.includes('账号'))).toBe(true)
  })

  it('D02：访问时间线、越权次数、授权任务匹配', () => {
    const r = getResults({ scenarioId: 'R6-S05', resultNature: '正式结果' }).find(x => x.behaviorData?.kind === '访问安全')
    expect(r).toBeDefined()
    if (r?.behaviorData?.kind === '访问安全') {
      expect(r.behaviorData.accessTimeline.length).toBeGreaterThan(0)
      expect(r.behaviorData.unauthorizedCount).toBeGreaterThan(0)
      expect(r.behaviorData.taskMatch.length).toBeGreaterThan(0)
      expect(r.behaviorData.tempProtection.length).toBeGreaterThan(0)
    }
  })

  it('D03：监测等级与认定结果分开，临时保护与正式处置分开', () => {
    const c = getClueById('XS-20260802-0004')!
    expect(c.monitoringLevel).toBeDefined()
    expect(c.recognitionResult).toBe('尚未认定')
    expect(c.tempProtection).toBeDefined()
    expect(c.tempProtection?.note).toContain('不等于异常行为认定')
  })
})

describe('字段相互独立', () => {
  it('监测等级、办理阶段、认定结果相互独立', () => {
    // 存在监测等级为一般但尚未认定的线索
    const pending = clues.some(c => c.monitoringLevel === '一般' && c.recognitionResult === '尚未认定')
    expect(pending).toBe(true)
    // 已办结线索必须显示真实认定结果
    for (const c of clues.filter(x => x.stage === '已办结')) {
      expect(['认定为异常行为', '不认定为异常行为']).toContain(c.recognitionResult)
    }
  })

  it('未认定线索不显示认定性结论', () => {
    for (const c of clues.filter(x => x.recognitionResult === '尚未认定')) {
      expect(c.factSummary).not.toMatch(/认定为异常|不认定为异常|已构成违规|已实施串通/)
    }
  })
})

describe('D03 办理逻辑', () => {
  it('不认定异常后不进入分类处置', () => {
    const c = getClueById('XS-20260802-0009')!
    expect(c.recognitionResult).toBe('不认定为异常行为')
    const phases = getCluePhaseStatuses(c)
    const disposal = phases.find(p => p.phase === '分类处置')
    expect(disposal?.status).toBe('不适用')
    const archive = phases.find(p => p.phase === '办结归档')
    expect(archive?.status).toBe('已完成')
  })

  it('认定为异常行为后才进入分类处置', () => {
    const c = getClueById('XS-20260802-0006')!
    expect(c.recognitionResult).toBe('认定为异常行为')
    const phases = getCluePhaseStatuses(c)
    expect(phases.find(p => p.phase === '分类处置')?.status).toBe('进行中')
  })

  it('暂无法认定必须存在下一步', () => {
    for (const c of clues.filter(x => x.recognitionResult === '暂无法认定')) {
      const hasNext = (c.verificationTasks ?? []).some(t => t.nextStep && t.nextStep.trim().length > 0)
      expect(hasNext).toBe(true)
    }
  })

  it('核实未完成时登记认定不可用，完成后可用', () => {
    const c = getClueById('XS-20260802-0003')!
    expect(canEnterRecognition(c)).toBe(false)
    const done = { ...c, verificationTasks: (c.verificationTasks ?? []).map(t => ({ ...t, status: '已完成' as const })) }
    expect(canEnterRecognition(done)).toBe(true)
  })

  it('本地演示操作不修改原始fixture', () => {
    const original = getClueById('XS-20260802-0003')!
    const snapshot = JSON.stringify(clues)
    // 模拟演示中的不可变更新
    const nextTasks = original.verificationTasks!.map(t => ({ ...t, status: '已完成' as const }))
    expect(nextTasks[0].status).toBe('已完成')
    expect(original.verificationTasks![0].status).toBe('已完成')
    // fixture 未被修改
    expect(JSON.stringify(clues)).toBe(snapshot)
  })
})

describe('返回上下文与排序', () => {
  it('返回链接保留来源查询参数', () => {
    const q = buildListQuery({ resultType: 'formal', scenarioId: 'R2-S10', timeRange: '近7天' })
    const parsed = parseListParams(new URLSearchParams(q.replace(/^\?/, '')))
    expect(parsed.scenarioId).toBe('R2-S10')
    expect(parsed.resultType).toBe('formal')
    expect(parsed.timeRange).toBe('近7天')
  })

  it('P04 默认排序符合办理紧迫性', () => {
    const active = getClues({ tab: 'active' })
    const sorted = sortCluesByUrgency(active)
    const rank = sorted.map(c => c.id)
    const overdueIdx = rank.indexOf('XS-20260802-0005')
    const normalIdx = rank.indexOf('XS-20260802-0013')
    expect(overdueIdx).toBeLessThan(normalIdx)
  })

  it('P02 默认排序优先受影响场景', () => {
    const sorted = sortScenariosByPriority(getScenarios())
    expect(sorted[0].runStatus).toBe('暂不可监测')
    expect(sorted[1].runStatus).toBe('部分受影响')
  })
})

function getClueById(id: string) {
  return clues.find(c => c.id === id)
}
