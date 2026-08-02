import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import {
  getDataIssueStats,
  getHistoricalDataIssues,
  getIssueCompletionChecklist,
  getDashboardView,
  queryFormalRules,
  queryCandidateRules,
  getFormalRuleById,
  getComparisonRefById,
  getRegulatoryDocumentById,
  getClauseById,
  resolveRuleForResult,
  getDataIssueById,
  queryCaseExperiences,
} from '@/mocks'
import { getResults, getClues, getScenarios, getResultById, getClueById } from '@/mocks/selectors'
import { results } from '@/mocks/fixtures/results'
import { clues } from '@/mocks/fixtures/clues'
import { dataIssues } from '@/mocks/fixtures/data-issues'
import type { CaseExperience } from '@/domains/types'
import { buildListQuery, parseListParams } from '@/lib/search-params'
import { PAGE_DEFINITIONS } from '@/config/pages'
import { CANDIDATE_STAGES, getTimeRangeBounds } from '@/config/filter-options'

const ROOT = process.cwd()

describe('P07 顶部统计来自 DataIssue 选择器', () => {
  it('当前问题数与选择器一致，不包含已完成问题', () => {
    const stats = getDataIssueStats()
    const current = dataIssues.filter(d => d.status !== '已完成')
    expect(stats.currentTotal).toBe(current.length)
    expect(getHistoricalDataIssues().length).toBe(dataIssues.filter(d => d.status === '已完成').length)
  })

  it('待重新计算结果数等于未完成重算的受影响结果数量', () => {
    const stats = getDataIssueStats()
    const current = dataIssues.filter(d => d.status !== '已完成')
    const manual = current.reduce((sum, d) => {
      if (d.resultImpacts) return sum + d.resultImpacts.filter(ri => !ri.hasRecalculated).length
      if (d.recovery?.recalcDone) return sum
      return sum + d.affectedResultIds.length
    }, 0)
    expect(stats.pendingRecalcResultCount).toBe(manual)
    // 待重算数来自关联结果，非手写
    expect(stats.pendingRecalcResultCount).toBeGreaterThan(0)
  })

  it('待重新核实线索数来自受影响在办线索', () => {
    const stats = getDataIssueStats()
    const current = dataIssues.filter(d => d.status !== '已完成')
    const manual = new Set<string>()
    for (const d of current) {
      for (const cid of d.affectedClueIds) {
        const c = getClueById(cid)
        if (c && c.stage !== '已办结') manual.add(cid)
      }
    }
    expect(stats.pendingReverifyClueCount).toBe(manual.size)
  })
})

describe('同一根因跨场景只有一个主数据问题', () => {
  it('当前问题中不存在相同根因（类型+受影响场景组合）重复项', () => {
    const current = dataIssues.filter(d => d.status !== '已完成')
    const keys = current.map(d => `${d.type}|${[...d.affectedScenarioIds].sort().join(',')}`)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('数据修正主问题（DQ-0004）通过关联数组覆盖 R3-S03 与 R3-S08 两个场景', () => {
    const dq4 = getDataIssueById('DQ-20260802-0004')!
    expect(dq4.affectedScenarioIds).toContain('R3-S03')
    expect(dq4.affectedScenarioIds).toContain('R3-S08')
    // 不为每个场景重复建立问题
    expect(dataIssues.filter(d => d.type === '数据修正')).toHaveLength(1)
  })
})

describe('问题完成必须经过恢复、重算和业务复核', () => {
  it('已恢复待重算的问题（DQ-0004）未完成', () => {
    const dq4 = getDataIssueById('DQ-20260802-0004')!
    const check = getIssueCompletionChecklist(dq4)
    expect(check.dataRestored).toBe(true)
    expect(check.recalcDone).toBe(false)
    expect(check.businessReviewed).toBe(false)
    expect(check.complete).toBe(false)
  })

  it('已完成的历史问题（DQ-0006）满足全部完成条件', () => {
    const dq6 = getDataIssueById('DQ-20260802-0006')!
    const check = getIssueCompletionChecklist(dq6)
    expect(check.dataRestored).toBe(true)
    expect(check.recalcDone).toBe(true)
    expect(check.businessReviewed).toBe(true)
    expect(check.complete).toBe(true)
  })

  it('仅技术接口恢复（无 recovery）不能判定完成', () => {
    const dq4 = getDataIssueById('DQ-20260802-0004')!
    const technicalOnly = { ...dq4, recovery: undefined }
    expect(getIssueCompletionChecklist(technicalOnly).complete).toBe(false)
  })
})

describe('数据更新不会自动关闭线索或改变认定', () => {
  it('XS-20260802-0014 有来源数据更新提示但阶段与认定保持不变', () => {
    const c = getClueById('XS-20260802-0014')!
    expect(c.dataUpdateNotice).toBeDefined()
    expect(c.stage).toBe('待认定')
    expect(c.recognitionResult).toBe('暂无法认定')
    expect(c.stage).not.toBe('已办结')
  })

  it('来源数据更新仅生成重新核实提示，不删除历史核实记录', () => {
    const c = getClueById('XS-20260802-0014')!
    expect(c.dataUpdateNotice!.reVerifyFacts.length).toBeGreaterThan(0)
    expect(c.timeline?.some(t => t.event.includes('完成事实核实'))).toBe(true)
  })
})

describe('重算保留旧结果版本', () => {
  it('JR-20260802-0022 重算后旧版本 JR-20260802-0021 仍保留', () => {
    const newV = getResultById('JR-20260802-0022')!
    expect(newV.previousVersionId).toBe('JR-20260802-0021')
    expect(getResultById('JR-20260802-0021')).toBeDefined()
    const currentOnly = getResults({ resultNature: '正式结果', currentVersionOnly: true })
    expect(currentOnly.some(r => r.id === 'JR-20260802-0021')).toBe(false)
    expect(currentOnly.some(r => r.id === 'JR-20260802-0022')).toBe(true)
  })
})

describe('P08 正式规则与待核准口径集合隔离', () => {
  it('正式规则与候选口径 ID 集合不相交', () => {
    const formalIds = new Set(queryFormalRules().map(r => r.id))
    const candidateIds = new Set(queryCandidateRules().map(r => r.id))
    for (const id of candidateIds) expect(formalIds.has(id)).toBe(false)
    for (const id of formalIds) expect(candidateIds.has(id)).toBe(false)
  })

  it('正式规则状态不使用候选阶段', () => {
    for (const r of queryFormalRules()) {
      expect(CANDIDATE_STAGES).not.toContain(r.status)
    }
  })
})

describe('试算口径不生成正式线索', () => {
  it('所有试算结果不关联正式线索，也不解析为正式规则', () => {
    for (const r of results.filter(x => x.resultNature === '试算结果')) {
      expect(r.associatedClueId).toBeUndefined()
      expect(r.judgement).not.toBe('达到线索生成条件')
      expect(resolveRuleForResult(r)).toBeUndefined()
    }
  })
})

describe('D02 能够定位形成时使用的历史规则版本', () => {
  it('JR-20260802-0017 定位到 RL-R2S10-001 v1.2.0', () => {
    const r = getResultById('JR-20260802-0017')!
    const ref = resolveRuleForResult(r)!
    expect(ref.rule.id).toBe('RL-R2S10-001')
    expect(ref.version).toBe('1.2.0')
    expect(ref.rule.versionHistory?.some(h => h.version === '1.2.0')).toBe(true)
  })

  it('R6-S05 结果定位到 RL-R6S05-001 v1.3.0（非最新自动）', () => {
    const r = results.find(x => x.id === 'JR-20260802-0026')!
    const ref = resolveRuleForResult(r)!
    expect(ref.rule.id).toBe('RL-R6S05-001')
    expect(ref.version).toBe('1.3.0')
    expect(ref.rule.versionHistory?.some(h => h.version === '1.3.0')).toBe(true)
  })
})

describe('比较参考不可用不改变正式规则状态', () => {
  it('REF-R3S01-001 暂不可用，但 RL-R3S01-001 仍已生效', () => {
    const ref = getComparisonRefById('REF-R3S01-001')!
    expect(ref.status).toBe('暂不可用')
    expect(ref.affectedDataIssueId).toBe('DQ-20260802-0001')
    const rule = getFormalRuleById('RL-R3S01-001')!
    expect(rule.status).toBe('已生效')
  })
})

describe('案例集合覆盖三种认定情形', () => {
  it('案例同时包含认定成立、不认定与暂无法认定（数据不足）', () => {
    const caseList = queryCaseExperiences()
    const recognized = caseList.filter((c: CaseExperience) => c.recognitionResult === '认定为异常行为')
    const notRecognized = caseList.filter((c: CaseExperience) => c.recognitionResult === '不认定为异常行为')
    const pending = caseList.filter((c: CaseExperience) => c.recognitionResult === '暂无法认定')
    expect(recognized.length).toBeGreaterThan(0)
    expect(notRecognized.length).toBeGreaterThan(0)
    expect(pending.length).toBeGreaterThan(0)
  })
})

describe('制度原文与业务解释分离', () => {
  it('REG-001 原文、业务理解、系统承接方式为独立字段', () => {
    const doc = getRegulatoryDocumentById('REG-001')!
    expect(doc.content).toBeTruthy()
    expect(doc.businessUnderstanding).toBeTruthy()
    expect(doc.systemImplementation).toBeTruthy()
    expect(doc.content).not.toBe(doc.businessUnderstanding)
  })

  it('具体条款区分原文与业务理解，且可定位条款', () => {
    const clause = getClauseById('REG-001', 'clause-28')!
    expect(clause.originalText).toBeTruthy()
    expect(clause.businessUnderstanding).toBeTruthy()
    expect(clause.originalText).not.toBe(clause.businessUnderstanding)
    expect(clause.associatedRuleIds).toContain('RL-R2S10-001')
  })
})

describe('P01 只统计正式结果', () => {
  const range = '近7天'
  const bounds = getTimeRangeBounds(range)
  const view = getDashboardView(range)

  it('新增风险监测结果只统计正式结果（试算不计入）', () => {
    const formal = getResults({ resultNature: '正式结果', dateFrom: bounds.from, dateTo: bounds.to, currentVersionOnly: true })
    const trial = getResults({ resultNature: '试算结果', dateFrom: bounds.from, dateTo: bounds.to })
    expect(view.core.newFormalResults).toBe(formal.length)
    expect(view.core.newFormalResults).not.toBe(formal.length + trial.length)
  })

  it('被替代的历史版本不计入', () => {
    // JR-20260802-0021 被 0022 替代，不进入正式统计
    const ids = new Set(
      getResults({ resultNature: '正式结果', dateFrom: bounds.from, dateTo: bounds.to, currentVersionOnly: true }).map(r => r.id),
    )
    expect(ids.has('JR-20260802-0021')).toBe(false)
  })
})

describe('P01 统计与 P02/P03/P04/P05/P07 一致', () => {
  const range = '近7天'
  const bounds = getTimeRangeBounds(range)
  const view = getDashboardView(range)

  it('P01 新增结果 = P03 正式结果数', () => {
    const formal = getResults({ resultNature: '正式结果', dateFrom: bounds.from, dateTo: bounds.to, currentVersionOnly: true })
    expect(view.core.newFormalResults).toBe(formal.length)
  })

  it('P01 新增线索 = P04 时间范围内新形成线索数', () => {
    expect(view.core.newClues).toBe(getClues({ dateFrom: bounds.from, dateTo: bounds.to }).length)
  })

  it('P01 在办/临期/超期 = P04 在办线索统计', () => {
    expect(view.core.activeClues).toBe(getClues({ tab: 'active' }).length)
    expect(view.core.overdue).toBe(getClues({ tab: 'active', deadlineStatus: '已超期' }).length)
    expect(view.core.nearingDeadline).toBe(getClues({ tab: 'active', deadlineStatus: '临期' }).length)
  })

  it('P01 涉及主体 = P05 对正式结果涉及主体去重', () => {
    const entityIds = new Set(
      getResults({ resultNature: '正式结果', dateFrom: bounds.from, dateTo: bounds.to, currentVersionOnly: true })
        .map(r => r.entityId)
        .filter((e): e is string => Boolean(e)),
    )
    expect(view.core.involvedEntities).toBe(entityIds.size)
  })

  it('P01 场景运行情况 = P02 场景统计', () => {
    const scenarios = getScenarios()
    expect(view.health.total).toBe(scenarios.length)
    expect(view.health.affected).toBe(scenarios.filter(s => s.runStatus === '部分受影响').length)
    expect(view.health.unmonitorable).toBe(scenarios.filter(s => s.runStatus === '暂不可监测').length)
  })

  it('P01 数据问题待重算数 = P07 统计', () => {
    const p07 = getDataIssueStats()
    const sum = view.dataIssues.reduce((s, d) => s + d.pendingRecalc, 0)
    expect(sum).toBe(p07.pendingRecalcResultCount)
  })
})

describe('每个驾驶舱数字都有合法下钻 URL', () => {
  it('五个核心数字与数据问题均有对应路由', () => {
    const targets = [
      '/monitoring-results', // 新增风险监测结果
      '/clues', // 新增异常行为线索 / 在办线索 / 期限
      '/market-entities', // 涉及市场主体
      '/data-operations', // 监测运行影响
      '/scenarios', // 场景分布
    ]
    for (const t of targets) {
      expect(PAGE_DEFINITIONS[t as keyof typeof PAGE_DEFINITIONS]).toBeDefined()
    }
  })
})

describe('驾驶舱不存在综合风险分和主体排名', () => {
  it('驾驶舱页面不包含综合风险评分或主体风险排名概念', () => {
    const src = fs.readFileSync(path.resolve(ROOT, 'src/app/(main)/dashboard/page.tsx'), 'utf8')
    const forbidden = ['综合风险分', '综合风险评分', '市场风险指数', '主体风险分', '高风险主体', '违规概率', '风险事件', '风险主体排行', '主体风险排名']
    for (const term of forbidden) {
      expect(src).not.toContain(term)
    }
  })
})

describe('全部12页路由和页面定义一致', () => {
  it('页面定义覆盖 12 条路由，且页面文件存在', () => {
    const routes = Object.keys(PAGE_DEFINITIONS)
    expect(routes).toHaveLength(12)
    const fileMap: Record<string, string> = {
      '/dashboard': 'src/app/(main)/dashboard/page.tsx',
      '/scenarios': 'src/app/(main)/scenarios/page.tsx',
      '/scenarios/[scenarioId]': 'src/app/(main)/scenarios/[scenarioId]/page.tsx',
      '/monitoring-results': 'src/app/(main)/monitoring-results/page.tsx',
      '/monitoring-results/[resultId]': 'src/app/(main)/monitoring-results/[resultId]/page.tsx',
      '/clues': 'src/app/(main)/clues/page.tsx',
      '/clues/[clueId]': 'src/app/(main)/clues/[clueId]/page.tsx',
      '/market-entities': 'src/app/(main)/market-entities/page.tsx',
      '/market-entities/[entityId]': 'src/app/(main)/market-entities/[entityId]/page.tsx',
      '/monitoring-data': 'src/app/(main)/monitoring-data/page.tsx',
      '/data-operations': 'src/app/(main)/data-operations/page.tsx',
      '/rules-knowledge': 'src/app/(main)/rules-knowledge/page.tsx',
    }
    for (const route of routes) {
      expect(fs.existsSync(path.resolve(ROOT, fileMap[route]))).toBe(true)
    }
  })
})

describe('所有跨对象引用有效', () => {
  it('数据问题引用的场景、结果、线索均存在', () => {
    const resultIds = new Set(results.map(r => r.id))
    const clueIds = new Set(clues.map(c => c.id))
    const scenarioIds = new Set(getScenarios().map(s => s.id))
    for (const d of dataIssues) {
      for (const sid of d.affectedScenarioIds) expect(scenarioIds.has(sid)).toBe(true)
      for (const rid of d.affectedResultIds) expect(resultIds.has(rid)).toBe(true)
      for (const cid of d.affectedClueIds) expect(clueIds.has(cid)).toBe(true)
    }
  })

  it('数据问题逐项影响引用均有效', () => {
    const resultIds = new Set(results.map(r => r.id))
    const clueIds = new Set(clues.map(c => c.id))
    const scenarioIds = new Set(getScenarios().map(s => s.id))
    for (const d of dataIssues) {
      for (const ri of d.resultImpacts ?? []) expect(resultIds.has(ri.resultId)).toBe(true)
      for (const ci of d.clueImpacts ?? []) expect(clueIds.has(ci.clueId)).toBe(true)
      for (const si of d.scenarioImpacts ?? []) expect(scenarioIds.has(si.scenarioId)).toBe(true)
    }
  })
})

describe('所有正式结果引用有效规则版本', () => {
  it('每条正式结果都能解析到存在的正式规则且版本可追溯', () => {
    for (const r of results.filter(x => x.resultNature === '正式结果')) {
      const ref = resolveRuleForResult(r)
      expect(ref, `${r.id} 应能解析到正式规则`).toBeDefined()
      if (ref) {
        expect(ref.rule).toBeDefined()
        const inHistory = ref.rule.versionHistory?.some(h => h.version === ref.version) ?? false
        expect(inHistory || ref.version === ref.rule.version).toBe(true)
      }
    }
  })
})

describe('所有待重算结果引用有效数据问题', () => {
  it('当前问题中每个受影响结果均存在于结果集合', () => {
    const resultIds = new Set(results.map(r => r.id))
    const current = dataIssues.filter(d => d.status !== '已完成')
    for (const d of current) {
      for (const rid of d.affectedResultIds) expect(resultIds.has(rid)).toBe(true)
    }
  })
})

describe('URL 参数刷新后保持', () => {
  it('P07 参数往返一致', () => {
    const q = buildListQuery({
      tab: 'current',
      issueType: '数据延迟',
      impactLevel: '暂不可监测',
      processingStatus: '处理中',
      issueId: 'DQ-20260802-0001',
      affectsClue: '1',
      timeRange: '近7天',
    })
    const p = parseListParams(new URLSearchParams(q.replace(/^\?/, '')))
    expect(p.tab).toBe('current')
    expect(p.issueType).toBe('数据延迟')
    expect(p.impactLevel).toBe('暂不可监测')
    expect(p.processingStatus).toBe('处理中')
    expect(p.issueId).toBe('DQ-20260802-0001')
    expect(p.affectsClue).toBe('1')
    expect(p.timeRange).toBe('近7天')
  })

  it('P08 参数往返一致（规则版本追溯）', () => {
    const q = buildListQuery({
      tab: 'formal-rules',
      riskDomain: '成交与出清',
      scenarioId: 'R3-S01',
      ruleId: 'RL-R3S01-001',
      ruleVersion: '1.0.0',
      keyword: '偏离',
    })
    const p = parseListParams(new URLSearchParams(q.replace(/^\?/, '')))
    expect(p.tab).toBe('formal-rules')
    expect(p.scenarioId).toBe('R3-S01')
    expect(p.ruleId).toBe('RL-R3S01-001')
    expect(p.ruleVersion).toBe('1.0.0')
  })
})

describe('禁止概念扫描', () => {
  const scanFiles = [
    'src/mocks/fixtures/results.ts',
    'src/mocks/fixtures/clues.ts',
    'src/mocks/fixtures/data-issues.ts',
    'src/mocks/fixtures/scenarios.ts',
    'src/mocks/fixtures/rules.ts',
    'src/mocks/fixtures/knowledge.ts',
    'src/mocks/fixtures/entities.ts',
    'src/mocks/selectors.ts',
    'src/mocks/selectors-deepened.ts',
    'src/domains/types.ts',
    'src/app/(main)/dashboard/page.tsx',
    'src/app/(main)/data-operations/page.tsx',
    'src/app/(main)/rules-knowledge/page.tsx',
  ]
  const forbidden = [
    '综合风险分',
    '综合风险评分',
    '市场风险指数',
    '主体风险分',
    '违规概率',
    '高风险主体评级',
    '独立预警业务对象',
    '自动违规认定',
    '智能判罚',
    '风险事件',
  ]

  it('Mock、选择器与核心页面不包含禁止概念', () => {
    for (const file of scanFiles) {
      const src = fs.readFileSync(path.resolve(ROOT, file), 'utf8')
      for (const term of forbidden) {
        expect(src, `${file} 不应包含「${term}」`).not.toContain(term)
      }
    }
  })

  it('不存在“待核准规则生成正式线索”或“数据不足等于未发现异常”的错误表达', () => {
    for (const file of scanFiles) {
      const src = fs.readFileSync(path.resolve(ROOT, file), 'utf8')
      for (const line of src.split('\n')) {
        // 若同一行同时出现“待核准…生成正式线索”，必须是否定表达（包含“不”）
        if (line.includes('待核准') && line.includes('生成正式线索')) {
          expect(line, `${file} 中「${line.trim()}」必须是否定表达`).toMatch(/不/)
        }
        if (line.includes('数据不足') && line.includes('未发现异常')) {
          expect(line, `${file} 中「${line.trim()}」必须是否定表达`).toMatch(/不/)
        }
      }
    }
  })
})
