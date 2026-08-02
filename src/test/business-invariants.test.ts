import { describe, it, expect } from 'vitest'
import {
  getScenarios,
  getScenarioById,
  getResults,
  getClues,
  getFormalRules,
  getCandidateRules,
  getDataIssues,
  getEntities,
  getScenarioStats,
  getResultStats,
  sortScenariosByPriority,
  sortCluesByUrgency,
} from '@/mocks/selectors'
import { results } from '@/mocks/fixtures/results'
import { clues } from '@/mocks/fixtures/clues'
import { dataIssues } from '@/mocks/fixtures/data-issues'

describe('R2-S10 业务状态一致性（已生效·正式链）', () => {
  const s10 = getScenarioById('R2-S10')

  it('R2-S10 规则状态为已生效且运行正常', () => {
    expect(s10?.ruleStatus).toBe('已生效')
    expect(s10?.runStatus).toBe('正常')
  })

  it('R2-S10 存在已生效正式规则 RL-R2S10-001', () => {
    const rules = getFormalRules('R2-S10')
    const formal = rules.find(r => r.id === 'RL-R2S10-001')
    expect(formal).toBeDefined()
    expect(formal?.status).toBe('已生效')
  })

  it('JR-20260802-0017 达到线索生成条件并已生成线索 XS-20260802-0003', () => {
    const r = getResults({ scenarioId: 'R2-S10' }).find(x => x.id === 'JR-20260802-0017')
    expect(r).toBeDefined()
    expect(r?.judgement).toBe('达到线索生成条件')
    expect(r?.destination).toBe('已生成异常行为线索')
    expect(r?.associatedClueId).toBe('XS-20260802-0003')
  })

  it('线索 XS-20260802-0003 核实中、尚未认定', () => {
    const c = getClues({ scenarioId: 'R2-S10' }).find(x => x.id === 'XS-20260802-0003')
    expect(c?.stage).toBe('核实中')
    expect(c?.recognitionResult).toBe('尚未认定')
  })
})

describe('R2-S03 待核准·试算链', () => {
  it('R2-S03 规则状态为待核准', () => {
    expect(getScenarioById('R2-S03')?.ruleStatus).toBe('待核准')
  })

  it('待核准场景不能关联正式结果', () => {
    const formalForPending = getResults({ scenarioId: 'R2-S03', resultNature: '正式结果' })
    expect(formalForPending).toHaveLength(0)
  })

  it('待核准场景不能关联正式异常行为线索', () => {
    expect(getClues({ scenarioId: 'R2-S03' })).toHaveLength(0)
  })

  it('待核准场景存在试算结果，且试算结果无正式去向', () => {
    const trial = getResults({ scenarioId: 'R2-S03', resultNature: '试算结果' })
    expect(trial.length).toBeGreaterThan(0)
    for (const t of trial) {
      expect(t.judgement).toBe('试算命中')
      expect(t.destination).toBe('试算无正式去向')
      expect(t.associatedClueId).toBeUndefined()
    }
  })

  it('待核准场景有候选规则且无正式规则', () => {
    expect(getCandidateRules('R2-S03').length).toBeGreaterThan(0)
    expect(getFormalRules('R2-S03')).toHaveLength(0)
  })
})

describe('R3-S01 数据问题路径', () => {
  it('R3-S01 运行情况为暂不可监测或部分受影响', () => {
    const s = getScenarioById('R3-S01')
    expect(['暂不可监测', '部分受影响']).toContain(s?.runStatus)
  })

  it('R3-S01 存在对应的数据问题（市场均价延迟）', () => {
    const issue = dataIssues.find(d => d.affectedScenarioIds.includes('R3-S01') && d.type === '数据延迟')
    expect(issue).toBeDefined()
    expect(issue?.impactLevel).toBe('暂不可监测')
  })

  it('受影响时间范围内不形成新的正式结果，页面不得因结果数为0显示“未发现异常”', () => {
    // 受影响时间段（8月1日后）内 R3-S01 不形成正式结果
    const afterDelay = getResults({ scenarioId: 'R3-S01', dateFrom: '2026-08-01T18:30:00+08:00', resultNature: '正式结果' })
    expect(afterDelay).toHaveLength(0)
    // 场景存在数据问题说明（影响级别为暂不可监测），而非“未发现异常”
    const issue = getDataIssues({ affectedScenarioId: 'R3-S01' }).find(d => d.type === '数据延迟')
    expect(issue?.impactLevel).toBe('暂不可监测')
    expect(issue?.impactDescription).toContain('不形成新的正式结果')
    // 页面不得把该场景显示为“未发现异常”
    expect(issue?.impactDescription).not.toContain('未发现异常')
  })
})

describe('正式与试算隔离', () => {
  it('试算结果不能关联正式异常行为线索', () => {
    for (const r of results.filter(x => x.resultNature === '试算结果')) {
      expect(r.associatedClueId).toBeUndefined()
      expect(r.judgement).not.toBe('达到线索生成条件')
    }
  })

  it('正式结果只能引用已生效规则或已批准方法（不引用候选规则）', () => {
    const candidateRuleIds = getCandidateRules().map(c => c.id)
    for (const r of results.filter(x => x.resultNature === '正式结果')) {
      expect(candidateRuleIds).not.toContain(r.ruleVersion)
    }
  })

  it('正式与试算使用不同数据集合，统计互不混合', () => {
    const formal = getResults({ resultNature: '正式结果' })
    const trial = getResults({ resultNature: '试算结果' })
    const formalIds = new Set(formal.map(r => r.id))
    const trialIds = new Set(trial.map(r => r.id))
    for (const id of trialIds) {
      expect(formalIds.has(id)).toBe(false)
    }
  })
})

describe('跨对象引用完整性', () => {
  it('所有结果引用的场景、主体、线索均存在', () => {
    const scenarioIds = new Set(getScenarios().map(s => s.id))
    const entityIds = new Set(getEntities().map(e => e.id))
    const clueIds = new Set(clues.map(c => c.id))
    for (const r of results) {
      expect(scenarioIds.has(r.scenarioId)).toBe(true)
      if (r.entityId) expect(entityIds.has(r.entityId)).toBe(true)
      if (r.associatedClueId) expect(clueIds.has(r.associatedClueId)).toBe(true)
    }
  })

  it('所有线索引用的场景、主体、结果均存在', () => {
    const scenarioIds = new Set(getScenarios().map(s => s.id))
    const entityIds = new Set(getEntities().map(e => e.id))
    const resultIds = new Set(results.map(r => r.id))
    for (const c of clues) {
      expect(scenarioIds.has(c.scenarioId)).toBe(true)
      expect(entityIds.has(c.entityId)).toBe(true)
      if (c.primaryResultId) expect(resultIds.has(c.primaryResultId)).toBe(true)
      for (const rid of c.associatedResultIds) {
        expect(resultIds.has(rid)).toBe(true)
      }
    }
  })

  it('数据问题引用的场景均存在', () => {
    const scenarioIds = new Set(getScenarios().map(s => s.id))
    for (const d of dataIssues) {
      for (const sid of d.affectedScenarioIds) {
        expect(scenarioIds.has(sid)).toBe(true)
      }
    }
  })
})

describe('主承办线索唯一性', () => {
  it('同一事实只确定一条主承办线索', () => {
    // JR-20260802-0017 是 R2-S10 主结果，只有 XS-20260802-0003 作为主承办线索
    const primaryOwners = clues.filter(c => c.primaryResultId === 'JR-20260802-0017')
    expect(primaryOwners.length).toBeLessThanOrEqual(1)
  })

  it('一个主结果不被多条线索同时作为主承办线索', () => {
    const primaryMap = new Map<string, string[]>()
    for (const c of clues) {
      if (!c.primaryResultId) continue
      const arr = primaryMap.get(c.primaryResultId) ?? []
      arr.push(c.id)
      primaryMap.set(c.primaryResultId, arr)
    }
    for (const [resultId, owners] of primaryMap) {
      expect(owners.length).toBeLessThanOrEqual(1)
      void resultId
    }
  })
})

describe('统计口径与列表一致', () => {
  it('R2-S03 待核准：recentResultCount 与试算结果数一致', () => {
    const s = getScenarioById('R2-S03')
    const trial = getResults({ scenarioId: 'R2-S03', resultNature: '试算结果' })
    expect(s?.recentResultCount).toBe(trial.length)
  })

  it('场景统计：总数等于场景列表长度', () => {
    const stats = getScenarioStats()
    expect(stats.total).toBe(getScenarios().length)
  })

  it('结果统计：达到线索条件数量与正式结果判断一致', () => {
    const stats = getResultStats({ resultNature: '正式结果' })
    const formal = getResults({ resultNature: '正式结果' })
    expect(stats.reachCondition).toBe(formal.filter(r => r.judgement === '达到线索生成条件').length)
  })
})

describe('排序', () => {
  it('场景默认排序优先暴露受影响场景', () => {
    const sorted = sortScenariosByPriority(getScenarios())
    expect(sorted[0].runStatus).toBe('暂不可监测')
    expect(sorted[1].runStatus).toBe('部分受影响')
  })

  it('在办线索按办理紧迫性排序：已超期排在最前', () => {
    const active = getClues({ tab: 'active' })
    const sorted = sortCluesByUrgency(active)
    expect(sorted[0].deadlineStatus).toBe('已超期')
  })
})
