import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import {
  getScenarioDetailView,
  getResultDetailView,
  getClueDetailView,
  getCluePrimaryAction,
  getEntityDetailView,
  getResultAssociatedClueId,
  getEntityActiveClues,
} from '@/mocks'
import {
  getScenarioById,
  getResultById,
  getClueById,
  getEntityById,
  getResults,
  getClues,
} from '@/mocks/selectors'
import { results } from '@/mocks/fixtures/results'
import { parseListParams, detailHrefWithContext } from '@/lib/search-params'

const ROOT = process.cwd()

// ============================================================
// 一、风险监测场景详情
// ============================================================

describe('场景详情：规则状态与运行状态分开', () => {
  it('已生效场景展示两类独立状态且结论正确', () => {
    const view = getScenarioDetailView('R2-S10')
    expect(view).not.toBeNull()
    expect(view!.ruleStatus).toBe('已生效')
    expect(view!.runStatus).toBe('正常')
    expect(view!.primaryAction.label).toBe('查看监测结果')
    expect(view!.conclusion).toContain('正式规则')
  })

  it('待核准场景主操作为查看试算结果，试算不生成正式线索', () => {
    const view = getScenarioDetailView('R2-S03')
    expect(view!.ruleStatus).toBe('待核准')
    expect(view!.primaryAction.label).toBe('查看试算结果')
    expect(view!.primaryAction.href).toContain('resultType=trial')
    expect(view!.conclusion).toContain('试算')
    expect(view!.recent.formalCount).toBe(0)
    expect(view!.recent.trialCount).toBeGreaterThan(0)
  })

  it('暂不可监测场景不显示0条正式结果，主操作为查看数据问题', () => {
    const view = getScenarioDetailView('R3-S01')
    expect(view!.ruleStatus).toBe('已生效')
    expect(view!.runStatus).toBe('暂不可监测')
    expect(view!.primaryAction.label).toBe('查看数据问题')
    expect(view!.conclusion).not.toContain('正式结果0条')
    // 受影响期间不产生新正式结果，但不显示"0条正式结果"
    expect(view!.recent.dataImpact).not.toBeNull()
  })

  it('未启用场景主操作为查看启用条件', () => {
    const view = getScenarioDetailView('R6-S06')
    expect(view!.ruleStatus).toBe('未启用')
    expect(view!.primaryAction.label).toBe('查看启用条件')
    expect(view!.recent.formalCount).toBe(0)
    expect(view!.recent.trialCount).toBe(0)
  })

  it('主要操作随状态变化：同一函数对四种状态返回不同操作', () => {
    const labels = ['R2-S10', 'R2-S03', 'R3-S01', 'R6-S06'].map(id => getScenarioDetailView(id)!.primaryAction.label)
    expect(new Set(labels).size).toBeGreaterThan(1)
    expect(labels).toContain('查看监测结果')
    expect(labels).toContain('查看试算结果')
    expect(labels).toContain('查看数据问题')
  })
})

describe('场景详情：正式规则与行为基线不混淆，规则知识链接正确', () => {
  it('正式规则与行为基线分别进入规则阈值与行为基线', () => {
    const view = getScenarioDetailView('R2-S10')
    expect(view!.ruleLinks.formalRulesHref).toContain('/rules-baselines?tab=formal-rules')
    expect(view!.ruleLinks.candidateRulesHref).toContain('/rules-baselines?tab=candidate-rules')
    expect(view!.ruleLinks.comparisonRefsHref).toContain('/rules-baselines?tab=comparison-refs')
    expect(view!.ruleLinks.archiveHref).toContain('/knowledge-archives?tab=scenario-archives')
    // 不得指向旧 /rules-knowledge
    expect(view!.ruleLinks.formalRulesHref).not.toContain('/rules-knowledge')
  })

  it('正式规则数量与结果列表集合一致', () => {
    const view = getScenarioDetailView('R2-S10')
    const formal = getResults({ scenarioId: 'R2-S10', resultNature: '正式结果', currentVersionOnly: true })
    expect(view!.recent.formalCount).toBe(formal.length)
    expect(view!.recentFormalResults.length).toBe(formal.length)
  })
})

// ============================================================
// 二、风险监测结果详情
// ============================================================

describe('结果详情：正式与试算明显区分', () => {
  it('正式结果不含试算标识，试算结果明确标注试算', () => {
    const formal = getResultDetailView('JR-20260802-0017')!
    const trial = getResultDetailView('JR-TRIAL-20260802-0001')!
    expect(formal.isTrial).toBe(false)
    expect(trial.isTrial).toBe(true)
    expect(trial.hint).toContain('试算')
    expect(trial.primaryAction.label).toBe('查看候选口径')
    expect(trial.primaryAction.href).toContain('/rules-baselines?tab=candidate-rules')
  })

  it('试算结果不出现正式线索', () => {
    const trial = getResultDetailView('JR-TRIAL-20260802-0001')!
    expect(trial.clue).toBeNull()
    expect(trial.primaryAction.label).not.toContain('线索')
  })
})

describe('结果详情：达到线索条件不等于已生成线索', () => {
  it('已生成线索的结果关联线索与线索详情为同一ID', () => {
    const view = getResultDetailView('JR-20260802-0017')!
    expect(view.judgement).toBe('达到线索生成条件')
    expect(view.clue).not.toBeNull()
    expect(view.clue!.id).toBe('XS-20260802-0003')
    expect(getResultAssociatedClueId('JR-20260802-0017')).toBe('XS-20260802-0003')
    // 线索详情同ID
    const clueView = getClueDetailView(getClueById('XS-20260802-0003')!)
    expect(clueView.clue.id).toBe(view.clue!.id)
  })

  it('达到线索条件不等于认定异常：结果详情不提供认定和处置', () => {
    const view = getResultDetailView('JR-20260802-0017')!
    expect(view.primaryAction.label).toBe('查看异常行为线索')
    expect(view.primaryAction.label).not.toContain('认定')
    expect(view.primaryAction.label).not.toContain('处置')
    // 结论中明确区分"达到线索条件"与"认定"
    expect(view.conclusion).toContain('达到线索生成条件')
    expect(view.hint).toBeNull()
  })

  it('关注结果不自动生成线索', () => {
    const view = getResultDetailView('JR-20260802-0018')!
    expect(view.judgement).toBe('关注结果')
    expect(view.clue).toBeNull()
    expect(view.primaryAction.label).toContain('持续关注')
  })
})

describe('结果详情：规则版本定位与数据更新', () => {
  it('正式结果可定位到形成时使用的规则版本', () => {
    const view = getResultDetailView('JR-20260802-0017')!
    expect(view.ruleLinks.formal).not.toBeNull()
    expect(view.ruleLinks.formal!.href).toContain('/rules-baselines?tab=formal-rules')
    expect(view.ruleLinks.formal!.href).toContain('ruleId=RL-R2S10-001')
    expect(view.ruleLinks.formal!.href).toContain('ruleVersion=1.2.0')
    expect(view.ruleLinks.formal!.href).not.toContain('/rules-knowledge')
  })

  it('数据修正后形成新版本，原结果保留用于追溯', () => {
    const updated = getResultDetailView('JR-20260802-0022')!
    expect(updated.result.version).toBe(2)
    expect(updated.result.previousVersionId).toBe('JR-20260802-0021')
    expect(updated.dataUpdate.hasPrevious).toBe(true)
    // 原结果仍可单独访问
    const original = getResultDetailView('JR-20260802-0021')!
    expect(original.result.id).toBe('JR-20260802-0021')
  })
})

// ============================================================
// 三、异常行为线索详情
// ============================================================

describe('线索详情：监测等级与办理阶段分开', () => {
  it('两类状态独立展示，不合并', () => {
    const c = getClueById('XS-20260802-0005')!
    const view = getClueDetailView(c)
    expect(view.monitoringLevel).toBe('严重')
    expect(view.stage).toBe('核实中')
    expect(view.conclusion).toContain('核实')
    // 严重等级不等于认定结果
    expect(view.recognitionResult).toBe('尚未认定')
  })
})

describe('线索详情：默认工作区与主要操作随阶段变化', () => {
  const stageCases: { id: string; stage: string; workspace: string; action: string }[] = [
    { id: 'XS-20260802-0001', stage: '待核实', workspace: 'verification', action: '开始核实' },
    { id: 'XS-20260802-0003', stage: '核实中', workspace: 'verification', action: '更新核实进展' },
    { id: 'XS-20260802-0014', stage: '待认定', workspace: 'recognition', action: '登记认定意见' },
    { id: 'XS-20260802-0006', stage: '已认定待处置', workspace: 'disposal', action: '登记处置措施' },
    { id: 'XS-20260802-0007', stage: '处置中', workspace: 'disposal', action: '更新处置进展' },
    { id: 'XS-20260802-0008', stage: '已办结', workspace: 'records', action: '查看归档材料' },
  ]

  it('默认工作区随当前阶段变化', () => {
    for (const tc of stageCases) {
      const c = getClueById(tc.id)!
      const view = getClueDetailView(c)
      expect(view.stage).toBe(tc.stage)
      expect(view.defaultWorkspace, `${tc.id} 默认工作区`).toBe(tc.workspace)
    }
  })

  it('唯一主要操作随阶段变化', () => {
    for (const tc of stageCases) {
      const c = getClueById(tc.id)!
      const action = getCluePrimaryAction(c)
      expect(action!.label, `${tc.id} 主操作`).toBe(tc.action)
    }
  })

  it('同一页面不会同时显示多个办理主操作', () => {
    const c = getClueById('XS-20260802-0003')!
    const view = getClueDetailView(c)
    const action = getCluePrimaryAction(c)
    expect(action!.label).toBe(view.primaryAction!.label)
  })
})

describe('线索详情：认定与处置关系', () => {
  it('待核实线索不能直接进入正式处置', () => {
    const view = getClueDetailView(getClueById('XS-20260802-0001')!)
    expect(view.canDispose).toBe(false)
    expect(view.primaryAction!.trigger).toBe('verification')
  })

  it('待认定线索不显示已认定', () => {
    const view = getClueDetailView(getClueById('XS-20260802-0014')!)
    expect(view.recognitionResult).toBe('暂无法认定')
    expect(view.recognized).toBe(false)
    // 暂无法认定不能进入正式处置
    expect(view.canDispose).toBe(false)
  })

  it('不认定异常不能进入正式处置', () => {
    const view = getClueDetailView(getClueById('XS-20260802-0009')!)
    expect(view.notRecognized).toBe(true)
    expect(view.canDispose).toBe(false)
  })

  it('已认定为异常行为才可进入正式处置', () => {
    const view = getClueDetailView(getClueById('XS-20260802-0006')!)
    expect(view.recognized).toBe(true)
    expect(view.stage).toBe('已认定待处置')
    expect(view.canDispose).toBe(true)
  })

  it('临时保护措施不等于正式处置', () => {
    const c = getClueById('XS-20260802-0004')!
    const view = getClueDetailView(c)
    expect(c.tempProtection).toBeDefined()
    expect(view.recognized).toBe(false)
    expect(view.canDispose).toBe(false)
  })

  it('数据更新待复核不自动改写认定', () => {
    const c = getClueById('XS-20260802-0014')!
    const view = getClueDetailView(c)
    expect(c.dataUpdateNotice).toBeDefined()
    expect(view.hint).toContain('数据更新')
    // 原认定结果保持"暂无法认定"，未被改写
    expect(view.recognitionResult).toBe('暂无法认定')
  })
})

describe('线索详情：返回上下文', () => {
  it('从预警处置进入保留来源与预警等级不变', () => {
    const c = getClueById('XS-20260802-0005')!
    const view = getClueDetailView(c)
    expect(c.monitoringLevel).toBe('严重')
    expect(view.monitoringLevel).toBe('严重')
    // URL 来源参数往返
    const q = parseListParams(new URLSearchParams('from=warning-disposition&backTab=warnings&monitoringLevel=严重'))
    expect(q.from).toBe('warning-disposition')
    expect(q.backTab).toBe('warnings')
  })
})

// ============================================================
// 四、市场主体详情
// ============================================================

describe('主体详情：不新增主体风险分与高风险标签', () => {
  it('主体详情视图不含风险分、风险等级、违规概率', () => {
    const view = getEntityDetailView('ENT-0001')!
    const src = fs.readFileSync(path.resolve(ROOT, 'src/app/(main)/market-entities/[entityId]/entity-detail-view.tsx'), 'utf8')
    for (const term of ['主体风险分', '风险等级', '违规概率', '风险指数', '高风险主体']) {
      expect(src, `主体详情不应包含「${term}」`).not.toContain(term)
    }
    expect(view.attentionSummary).not.toContain('高风险')
  })

  it('当前关注摘要使用客观事实', () => {
    const view = getEntityDetailView('ENT-0001')!
    expect(view.attentionSummary.length).toBeGreaterThan(0)
    expect(view.attentionSummary).not.toMatch(/风险分|违规概率|风险指数/)
  })
})

describe('主体详情：正式与试算分开，在办与已办结分开', () => {
  it('正式结果不含试算结果', () => {
    const view = getEntityDetailView('ENT-0001')!
    for (const r of view.formalResults) expect(r.resultNature).toBe('正式结果')
    for (const t of view.trialResults) expect(t.resultNature).toBe('试算结果')
  })

  it('在办线索与已办结线索分开', () => {
    const view = getEntityDetailView('ENT-0001')!
    for (const c of view.activeClues) expect(c.stage).not.toBe('已办结')
    for (const c of view.closedClues) expect(c.stage).toBe('已办结')
    // 与线索集合一致
    const derived = getEntityActiveClues('ENT-0001')
    expect(derived.length).toBe(view.activeClues.length)
  })

  it('涉及场景可追溯', () => {
    const view = getEntityDetailView('ENT-0001')!
    for (const s of view.scenarioDistribution) {
      expect(getScenarioById(s.scenarioId)).toBeDefined()
    }
  })

  it('数据问题不等于主体异常', () => {
    const entity = getEntityById('ENT-0001')!
    const view = getEntityDetailView('ENT-0001')!
    // 数据状态说明不自动解释为主体异常
    if (entity.dataStatus !== '数据完整') {
      expect(view.attentionSummary).not.toContain('异常')
    }
    expect(view.core.activeClueCount).toBeGreaterThanOrEqual(0)
  })
})

describe('主体详情：从主体进入结果/线索时携带返回上下文', () => {
  it('结果与线索链接携带 from=market-entities 与页签定位', () => {
    const src = fs.readFileSync(path.resolve(ROOT, 'src/app/(main)/market-entities/[entityId]/entity-detail-view.tsx'), 'utf8')
    // 结果详情链接携带来源上下文（主体追溯路径：主体详情→结果详情→返回主体详情）
    expect(src).toContain("from: 'market-entities'")
    expect(src).toContain("resultDetailHref(r.id, 'monitoring', backTab)")
    expect(src).toContain("resultDetailHref(id, 'relationships', backTab)")
    expect(src).toContain("resultDetailHref(r.relatedId, 'records', backTab)")
    // 线索链接携带来源上下文
    expect(src).toContain("clueDetailHref(c.id, 'overview', backTab)")
    expect(src).toContain("clueDetailHref(c.id, 'clues', backTab)")
    // 不残留裸链接（无来源上下文的结果/线索跳转）
    expect(src).not.toContain('href={`/monitoring-results/${r.id}?backTab=monitoring`}')
    expect(src).not.toContain('href={`/clues/${c.id}`}')
  })

  it('结果详情从主体进入时返回具体主体详情页', () => {
    const src = fs.readFileSync(path.resolve(ROOT, 'src/app/(main)/monitoring-results/[resultId]/result-detail-view.tsx'), 'utf8')
    // from=market-entities 且结果携带 entityId 时，返回链接指向具体主体详情
    expect(src).toContain('const entityBackId = listParams.from === \'market-entities\' ? view?.result?.entityId : undefined')
    expect(src).toContain('entityBackId ? `/market-entities/${entityBackId}` : \'/market-entities\'')
    expect(src).toContain('entityBackId ? \'返回市场主体详情\' : \'返回重点主体监测\'')
  })
})

// ============================================================
// 五、跨详情页一致性
// ============================================================

describe('跨详情页一致性', () => {
  it('结果详情关联线索与线索详情是同一ID', () => {
    const r = getResultById('JR-20260802-0017')!
    expect(r.associatedClueId).toBe('XS-20260802-0003')
    const resultView = getResultDetailView(r.id)!
    const clueView = getClueDetailView(getClueById(resultView.clue!.id)!)
    expect(clueView.clue.id).toBe('XS-20260802-0003')
  })

  it('场景详情结果数量与结果列表集合一致', () => {
    const view = getScenarioDetailView('R2-S10')!
    const formalList = getResults({ scenarioId: 'R2-S10', resultNature: '正式结果', currentVersionOnly: true })
    expect(view.recent.formalCount).toBe(formalList.length)
    const trialList = getResults({ scenarioId: 'R2-S10', resultNature: '试算结果' })
    expect(view.recent.trialCount).toBe(trialList.length)
  })

  it('主体详情线索数量与线索集合一致', () => {
    const view = getEntityDetailView('ENT-0001')!
    const active = getClues({ entityId: 'ENT-0001', tab: 'active' })
    const closed = getClues({ entityId: 'ENT-0001', tab: 'closed' })
    expect(view.activeClues.length).toBe(active.length)
    expect(view.closedClues.length).toBe(closed.length)
  })

  it('规则版本在场景和结果详情一致', () => {
    const scenarioView = getScenarioDetailView('R2-S10')!
    const resultView = getResultDetailView('JR-20260802-0017')!
    // 场景当前规则版本与结果形成时版本引用同一规则版本
    expect(scenarioView.recent.ruleVersion).toBe('1.2.0')
    expect(resultView.result.ruleVersion).toContain(scenarioView.recent.ruleVersion)
  })

  it('同一对象状态在列表和详情一致', () => {
    const scenario = getScenarioById('R2-S10')!
    const view = getScenarioDetailView('R2-S10')!
    expect(view.ruleStatus).toBe(scenario.ruleStatus)
    expect(view.runStatus).toBe(scenario.runStatus)

    const clue = getClueById('XS-20260802-0006')!
    const clueView = getClueDetailView(clue)!
    expect(clueView.stage).toBe(clue.stage)
  })

  it('返回上下文不改变业务对象', () => {
    // 来源参数解析不影响业务数据
    const q = detailHrefWithContext('/monitoring-results', 'JR-20260802-0017', 'monitoring-results', new URLSearchParams('view=clue-condition'))
    const p = parseListParams(new URLSearchParams(q.split('?')[1]))
    expect(p.from).toBe('monitoring-results')
    expect(p.view).toBe('clue-condition')
    const view = getResultDetailView('JR-20260802-0017')!
    expect(view.result.id).toBe('JR-20260802-0017')
  })
})

// ============================================================
// 六、禁止事项测试
// ============================================================

describe('详情页禁止事项', () => {
  it('领域类型不新增主体风险分、违规概率、风险指数', () => {
    const src = fs.readFileSync(path.resolve(ROOT, 'src/domains/types.ts'), 'utf8')
    for (const term of ['riskScore', 'violationProbability', 'riskIndex', 'riskLevel']) {
      expect(src, `领域类型不应包含「${term}」`).not.toMatch(new RegExp(`\\b${term}\\b`))
    }
  })

  it('结果详情不直接认定异常', () => {
    const view = getResultDetailView('JR-20260802-0017')!
    expect(view.conclusion).not.toContain('认定异常')
    expect(view.primaryAction.label).not.toContain('认定')
  })

  it('试算结果不生成正式线索', () => {
    for (const r of results.filter(x => x.resultNature === '试算结果')) {
      expect(r.associatedClueId, `${r.id} 试算结果不应关联正式线索`).toBeUndefined()
    }
  })

  it('临时保护措施线索不显示已处置', () => {
    const view = getClueDetailView(getClueById('XS-20260802-0004')!)
    expect(view.recognized).toBe(false)
    expect(view.inDisposal).toBe(false)
    expect(view.primaryAction!.label).not.toContain('处置')
  })

  it('不存在独立预警实体、任务实体或第二套编号', () => {
    const src = fs.readFileSync(path.resolve(ROOT, 'src/domains/types.ts'), 'utf8')
    // 不新增独立预警/任务/高风险主体/场景档案实体类型
    for (const t of ['interface Warning', 'interface Task', 'interface HighRiskEntity', 'interface SceneArchive', 'interface WarningEntity']) {
      expect(src, `领域类型不应新增「${t}」`).not.toContain(t)
    }
    // 不新增独立预警编号或独立任务编号字段
    expect(src).not.toContain('warningNumber')
    expect(src).not.toContain('taskNumber')
    expect(src).not.toContain('预警编号')
    // 现有 currentTask / verificationTasks / authorizedTasks 是线索与账号的既有业务字段，不是独立任务对象
  })

  it('详情页视图不包含自动认定表达', () => {
    const files = [
      'src/app/(main)/scenarios/[scenarioId]/scenario-detail-view.tsx',
      'src/app/(main)/monitoring-results/[resultId]/result-detail-view.tsx',
      'src/app/(main)/clues/[clueId]/clue-detail-view.tsx',
      'src/app/(main)/market-entities/[entityId]/entity-detail-view.tsx',
    ]
    for (const f of files) {
      const src = fs.readFileSync(path.resolve(ROOT, f), 'utf8')
      for (const term of ['一键认定', '自动认定异常', '系统判定违规', '智能判罚']) {
        expect(src, `${f} 不应包含「${term}」`).not.toContain(term)
      }
      // “自动认定”只允许出现在否定表达（如“不自动认定”）中，不得作为正面操作或结论
      for (const line of src.split('\n')) {
        if (line.includes('自动认定') && !line.includes('不')) {
          expect(line, `${f} 中「${line.trim()}」的“自动认定”必须是否定表达`).toMatch(/不/)
        }
      }
    }
  })
})

// ============================================================
// 七、详情路由与来源机制
// ============================================================

describe('详情路由与来源参数', () => {
  it('四个详情路由均有页面文件', () => {
    const routes = [
      'src/app/(main)/scenarios/[scenarioId]/page.tsx',
      'src/app/(main)/monitoring-results/[resultId]/page.tsx',
      'src/app/(main)/clues/[clueId]/page.tsx',
      'src/app/(main)/market-entities/[entityId]/page.tsx',
    ]
    for (const f of routes) expect(fs.existsSync(path.resolve(ROOT, f))).toBe(true)
  })

  it('详情页不包含旧 /rules-knowledge 主动链接', () => {
    const files = [
      'src/app/(main)/scenarios/[scenarioId]/scenario-detail-view.tsx',
      'src/app/(main)/monitoring-results/[resultId]/result-detail-view.tsx',
      'src/app/(main)/clues/[clueId]/clue-detail-view.tsx',
      'src/app/(main)/market-entities/[entityId]/entity-detail-view.tsx',
    ]
    for (const f of files) {
      const src = fs.readFileSync(path.resolve(ROOT, f), 'utf8')
      expect(src, `${f} 不应主动链接旧 /rules-knowledge`).not.toContain('/rules-knowledge')
    }
  })

  it('详情工作区页签可通过 URL 参数 ws 恢复', () => {
    const q = parseListParams(new URLSearchParams('ws=rules'))
    expect(q.ws).toBe('rules')
    const q2 = parseListParams(new URLSearchParams('ws=disposal'))
    expect(q2.ws).toBe('disposal')
  })
})
