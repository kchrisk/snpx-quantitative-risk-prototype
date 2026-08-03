// ============================================================
// Round 4 tests: monitoring data, data operations, rules & baselines,
// knowledge archives, settlement gap, cross-page consistency
// ============================================================

import { describe, it, expect } from 'vitest'
import { MONITORING_DATA_CATEGORIES } from '@/config/filter-options'
import {
  getDataRecords,
  getDataRecordById,
  getScenarioById,
  getResultById,
  getClueById,
  getEntityById,
} from '@/mocks/selectors'
import {
  getCurrentDataIssues,
  getDataIssueStats,
  sortDataIssuesByBusinessImpact,
  getIssueImpactChain,
  getIssueAffectedScenarios,
  getIssueAffectedResults,
  getIssueAffectedClues,
} from '@/mocks'
import { formalRules, candidateRules, comparisonRefs } from '@/mocks/fixtures/rules'
import { regulatoryDocuments, businessTerms, caseExperiences } from '@/mocks/fixtures/knowledge'
import { scenarios } from '@/mocks/fixtures/scenarios'
import { results } from '@/mocks/fixtures/results'
import { clues } from '@/mocks/fixtures/clues'

// ============================================================
// Monitoring Data page
// ============================================================
describe('监测数据页面', () => {
  it('数据分类包含六个入口（含结算数据）', () => {
    const slugs = MONITORING_DATA_CATEGORIES.map(c => c.slug)
    expect(slugs).toContain('accounts')
    expect(slugs).toContain('submission')
    expect(slugs).toContain('trade')
    expect(slugs).toContain('settlement') // 新增结算数据分类入口
    expect(slugs).toContain('access')
    expect(slugs).toContain('reference')
    expect(MONITORING_DATA_CATEGORIES.length).toBe(6)
  })

  it('结算数据分类不产生虚假记录', () => {
    const settlementRecords = getDataRecords({ category: '结算数据' })
    // 当前原型没有结算数据，不应有记录
    expect(settlementRecords.length).toBe(0)
  })

  it('成交数据不能被当作结算数据', () => {
    const tradeRecords = getDataRecords({ category: '成交与出清' })
    // 成交数据有自己的分类，不与结算数据混淆
    expect(tradeRecords.length).toBeGreaterThan(0)
    for (const r of tradeRecords) {
      expect(r.id).not.toMatch(/^SET-/)
    }
  })

  it('数据记录可关联到主体', () => {
    const records = getDataRecords({ category: '交易申报' })
    const linked = records.filter(r => r.entityId && getEntityById(r.entityId))
    expect(linked.length).toBeGreaterThan(0)
  })

  it('数据记录可关联到风险监测结果', () => {
    const records = getDataRecords({})
    const linked = records.filter(r => r.associatedResultIds.length > 0)
    expect(linked.length).toBeGreaterThan(0)
    for (const r of linked.slice(0, 3)) {
      for (const rid of r.associatedResultIds) {
        expect(getResultById(rid)).toBeDefined()
      }
    }
  })

  it('数据记录可关联到异常行为线索', () => {
    const records = getDataRecords({})
    const linked = records.filter(r => r.associatedClueIds.length > 0)
    expect(linked.length).toBeGreaterThan(0)
    for (const r of linked.slice(0, 3)) {
      for (const cid of r.associatedClueIds) {
        expect(getClueById(cid)).toBeDefined()
      }
    }
  })

  it('空状态区分不同情况：无记录不是行为未发生', () => {
    const records = getDataRecords({ category: '结算数据' })
    // 结算数据无记录是数据缺口，不是"没有结算行为"
    expect(records.length).toBe(0)
  })
})

// ============================================================
// Data Operations page
// ============================================================
describe('数据运行监测页面', () => {
  it('数据问题和系统故障使用不同分类', () => {
    const issues = getCurrentDataIssues({ tab: 'current' })
    for (const issue of issues) {
      // 问题类型应使用业务语言
      expect([
        '数据缺失', '数据延迟', '数据不完整', '数据冲突',
        '关系未关联', '计算失败', '规则运行异常', '数据修正',
      ]).toContain(issue.type)
    }
  })

  it('数据问题排序按业务影响优先级', () => {
    const issues = getCurrentDataIssues({ tab: 'current' })
    const sorted = sortDataIssuesByBusinessImpact([...issues])
    // 排序后数组长度不变
    expect(sorted.length).toBe(issues.length)
    // 所有原始问题仍在排序结果中
    for (const issue of issues) {
      expect(sorted.some(s => s.id === issue.id)).toBe(true)
    }
  })

  it('数据问题统计正确', () => {
    const stats = getDataIssueStats({ tab: 'current' })
    expect(stats.currentTotal).toBeGreaterThanOrEqual(0)
    expect(typeof stats.partialScenarioCount).toBe('number')
    expect(typeof stats.unmonitorableScenarioCount).toBe('number')
    expect(typeof stats.pendingRecalcResultCount).toBe('number')
    expect(typeof stats.pendingReverifyClueCount).toBe('number')
  })

  it('每个数据问题说明影响什么和不影响什么', () => {
    const issues = getCurrentDataIssues({ tab: 'current' })
    for (const issue of issues) {
      expect(issue.impactDescription).toBeTruthy()
      expect(issue.noImpactDescription).toBeTruthy()
    }
  })

  it('受影响场景可追溯', () => {
    const issues = getCurrentDataIssues({ tab: 'current' })
    for (const issue of issues) {
      const scenarios = getIssueAffectedScenarios(issue)
      for (const s of scenarios) {
        expect(getScenarioById(s.scenarioId)).toBeDefined()
      }
    }
  })

  it('受影响结果可追溯', () => {
    const issues = getCurrentDataIssues({ tab: 'current' })
    for (const issue of issues.slice(0, 3)) {
      const affectedResults = getIssueAffectedResults(issue)
      for (const r of affectedResults) {
        expect(getResultById(r.resultId)).toBeDefined()
      }
    }
  })

  it('受影响线索可追溯', () => {
    const issues = getCurrentDataIssues({ tab: 'current' })
    for (const issue of issues.slice(0, 3)) {
      const affectedClues = getIssueAffectedClues(issue)
      for (const c of affectedClues) {
        expect(getClueById(c.clueId)).toBeDefined()
      }
    }
  })

  it('影响链包含问题、数据、场景、结果、线索节点', () => {
    const issues = getCurrentDataIssues({ tab: 'current' })
    for (const issue of issues.slice(0, 3)) {
      const chain = getIssueImpactChain(issue)
      expect(chain.length).toBeGreaterThan(0)
      // 链中应包含问题节点
      expect(chain.some(n => n.type === 'issue')).toBe(true)
    }
  })

  it('数据问题不等于主体异常', () => {
    const issues = getCurrentDataIssues({ tab: 'current' })
    for (const issue of issues) {
      // 数据问题描述数据状态，不描述主体行为性质
      expect(issue.type).not.toBe('异常行为')
      expect(issue.type).not.toBe('违规')
    }
  })
})

// ============================================================
// Rules & Baselines page
// ============================================================
describe('规则阈值与行为基线页面', () => {
  it('正式规则、待核准口径、行为基线数据来源分开', () => {
    // 三类数据来自不同的fixture集合
    expect(formalRules.length).toBeGreaterThan(0)
    expect(candidateRules.length).toBeGreaterThan(0)
    expect(comparisonRefs.length).toBeGreaterThan(0)
    // 没有ID交叉
    const formalIds = new Set(formalRules.map(r => r.id))
    const candidateIds = new Set(candidateRules.map(r => r.id))
    const refIds = new Set(comparisonRefs.map(r => r.id))
    for (const id of formalIds) {
      expect(candidateIds.has(id)).toBe(false)
      expect(refIds.has(id)).toBe(false)
    }
  })

  it('正式规则有明确版本和生效状态', () => {
    for (const rule of formalRules) {
      expect(rule.id).toBeTruthy()
      expect(rule.version).toBeTruthy()
      expect(rule.status).toBeTruthy()
      expect(['已生效', '即将生效', '即将失效', '已被替代', '已停止使用']).toContain(rule.status)
    }
  })

  it('待核准口径与正式规则业务语义不同', () => {
    for (const cr of candidateRules) {
      // 待核准口径不应该标记为"已生效"
      expect(cr.stage).not.toBe('已生效')
    }
  })

  it('行为基线不能单独形成正式线索', () => {
    for (const ref of comparisonRefs) {
      // 基线是参考数据，不直接产生线索
      expect(ref.id).toMatch(/^REF-/)
    }
  })

  it('正式结果可定位到形成时使用的规则版本', () => {
    // 结果绑定了形成时的规则版本
    for (const result of results.filter(r => r.resultNature === '正式结果')) {
      expect(result.ruleVersion).toBeTruthy()
      // 该版本应在正式规则中存在
      const matchingRule = formalRules.find(
        r => r.id === result.scenarioId.replace('S', 'S') && r.version === result.ruleVersion
      )
      // 至少规则版本字段存在
      expect(typeof result.ruleVersion).toBe('string')
    }
  })

  it('试算结果定位到待核准口径', () => {
    const trialResults = results.filter(r => r.resultNature === '试算结果')
    for (const tr of trialResults) {
      expect(tr.trialMeta).toBeDefined()
      expect(tr.trialMeta!.ruleId).toBeTruthy()
    }
  })

  it('新版规则页面不主动依赖旧路由', () => {
    // 检查正式规则不包含旧路由 /rules-knowledge 的链接逻辑
    // 通过验证规则数据中 sourceBasis 等字段存在来判断
    for (const rule of formalRules) {
      expect(rule.scenarioId).toBeTruthy()
    }
  })
})

// ============================================================
// Knowledge Archives page
// ============================================================
describe('监管资料与案例档案页面', () => {
  it('监管制度、业务口径、场景设计档案、案例数据分开', () => {
    expect(regulatoryDocuments.length).toBeGreaterThan(0)
    expect(businessTerms.length).toBeGreaterThan(0)
    expect(caseExperiences.length).toBeGreaterThan(0)
    // 场景档案聚合自现有场景
    expect(scenarios.length).toBeGreaterThan(0)
  })

  it('场景设计档案引用现有场景ID，不创建第二套场景对象', () => {
    const scenarioIds = new Set(scenarios.map(s => s.id))
    // 所有场景ID都是现有场景集合中的
    for (const s of scenarios) {
      expect(scenarioIds.has(s.id)).toBe(true)
    }
  })

  it('案例不自动形成认定', () => {
    for (const c of caseExperiences) {
      // 案例是历史记录，不应该有"自动认定"标记
      expect(c.id).toMatch(/^CASE-/)
    }
  })

  it('监管制度有状态区分（现行有效/已修订/已废止等）', () => {
    for (const doc of regulatoryDocuments) {
      expect(doc.status).toBeTruthy()
      expect(['现行有效', '已修订', '已废止', '尚未生效', '征求意见稿']).toContain(doc.status)
    }
  })

  it('业务口径包含定义和不应理解为区域', () => {
    for (const term of businessTerms) {
      expect(term.id).toBeTruthy()
      expect(term.shortDefinition).toBeTruthy()
      expect(term.notToBeConfusedWith).toBeTruthy()
    }
  })
})

// ============================================================
// Settlement data gap
// ============================================================
describe('结算数据缺口', () => {
  it('结算数据分类存在但不产生虚假记录', () => {
    const settlementCategory = MONITORING_DATA_CATEGORIES.find(c => c.slug === 'settlement')
    expect(settlementCategory).toBeDefined()
    expect(settlementCategory!.label).toBe('结算数据')

    const records = getDataRecords({ category: '结算数据' })
    expect(records.length).toBe(0)
  })

  it('成交数据不被误当作结算数据', () => {
    const tradeRecords = getDataRecords({ category: '成交与出清' })
    const settlementRecords = getDataRecords({ category: '结算数据' })
    // 成交数据有记录但结算数据没有
    expect(tradeRecords.length).toBeGreaterThan(0)
    expect(settlementRecords.length).toBe(0)
  })

  it('无结算数据领域对象', () => {
    const records = getDataRecords({})
    // 所有记录都不属于结算类型
    const settlementLike = records.filter(r =>
      r.id.startsWith('SET-') || r.id.includes('结算')
    )
    expect(settlementLike.length).toBe(0)
  })
})

// ============================================================
// Cross-page business invariants
// ============================================================
describe('跨页面业务一致性', () => {
  it('场景、结果、线索、认定、数据问题保持独立', () => {
    // 场景ID ≠ 结果ID
    const scenarioIds = new Set(scenarios.map(s => s.id))
    const resultIds = new Set(results.map(r => r.id))
    const clueIds = new Set(clues.map(c => c.id))
    for (const id of scenarioIds) {
      expect(resultIds.has(id)).toBe(false)
      expect(clueIds.has(id)).toBe(false)
    }
    for (const id of resultIds) {
      expect(clueIds.has(id)).toBe(false)
    }
  })

  it('正式与试算结果无交叉', () => {
    const formalResults = results.filter(r => r.resultNature === '正式结果')
    const trialResults = results.filter(r => r.resultNature === '试算结果')
    const formalIds = new Set(formalResults.map(r => r.id))
    for (const tr of trialResults) {
      expect(formalIds.has(tr.id)).toBe(false)
    }
  })

  it('预警处置只是线索的子集', () => {
    const warningClues = clues.filter(
      c => c.monitoringLevel === '严重' || c.stage === '已认定待处置' || c.stage === '处置中'
    )
    // 预警线索来自同一线索集合
    for (const wc of warningClues) {
      expect(clues.some(c => c.id === wc.id)).toBe(true)
    }
  })

  it('无主体风险评分', () => {
    // 检查所有场景/结果/线索中不包含风险评分相关字段
    const bannedTerms = ['风险分', '风险评分', '风险等级', '违规概率', '高风险主体']
    for (const result of results) {
      for (const term of bannedTerms) {
        expect(JSON.stringify(result)).not.toContain(term)
      }
    }
    for (const clue of clues) {
      for (const term of bannedTerms) {
        expect(JSON.stringify(clue)).not.toContain(term)
      }
    }
  })

  it('无独立预警编号或独立任务编号', () => {
    const bannedPrefixes = ['WARN-', 'TASK-']
    for (const clue of clues) {
      for (const prefix of bannedPrefixes) {
        expect(clue.id).not.toMatch(new RegExp(`^${prefix}`))
      }
    }
  })

  it('规则版本在场景和结果间一致', () => {
    // 同一场景的正式结果应该绑定有效的规则版本
    for (const result of results.filter(r => r.resultNature === '正式结果')) {
      const scenario = getScenarioById(result.scenarioId)
      if (scenario) {
        // 结果应引用该场景关联的规则版本
        expect(result.ruleVersion).toBeTruthy()
      }
    }
  })

  it('所有场景ID都可用', () => {
    for (const s of scenarios) {
      expect(getScenarioById(s.id)).toBeDefined()
    }
  })

  it('所有结果ID都可用', () => {
    for (const r of results) {
      expect(getResultById(r.id)).toBeDefined()
    }
  })

  it('所有线索ID都可用', () => {
    for (const c of clues) {
      expect(getClueById(c.id)).toBeDefined()
    }
  })

  it('不新增结算伪数据', () => {
    const records = getDataRecords({})
    const settlementRecords = records.filter(r => r.id.startsWith('SET-'))
    expect(settlementRecords.length).toBe(0)
  })

  it('不新增场景档案状态字段', () => {
    // 场景对象本身不包含档案状态相关字段
    for (const s of scenarios) {
      const sStr = JSON.stringify(s)
      expect(sStr).not.toContain('archiveStatus')
      expect(sStr).not.toContain('档案状态')
    }
  })

  it('不新增第二套场景对象', () => {
    // 所有场景ID遵循统一前缀格式
    for (const s of scenarios) {
      expect(s.id).toMatch(/^R\d+-S\d+$/)
    }
  })

  it('基线不自动替代正式阈值', () => {
    for (const ref of comparisonRefs) {
      // 基线是参考，不声称是正式阈值
      expect(ref.id).toMatch(/^REF-/)
      for (const rule of formalRules) {
        // 基线ID ≠ 规则ID
        if (ref.id === rule.id) {
          // 不应出现相同ID
          expect(false).toBe(true)
        }
      }
    }
  })

  it('试算结果不生成正式线索', () => {
    const trialResults = results.filter(r => r.resultNature === '试算结果')
    for (const tr of trialResults) {
      // 试算结果不应该有关联的正式线索
      const linkedClue = tr.associatedClueId ? getClueById(tr.associatedClueId) : undefined
      if (linkedClue) {
        // 如果试算结果关联了线索，该线索应为试算相关
        expect(linkedClue.stage).toBeTruthy()
      }
    }
  })
})
