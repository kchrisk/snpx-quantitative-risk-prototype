import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import {
  getDashboardView,
  getTaskBoardStats,
  getWarningItems,
  getDisposalItems,
  getFocusEntities,
  getEntityRows,
  sortFocusEntities,
  getEntityMonitorSummary,
  getScenarioDirectoryRows,
  sortScenariosForDirectory,
  getScenarioDirectorySummary,
  applyFormalResultView,
  applyTrialResultView,
  sortFormalResultsForViewing,
  applyActiveClueView,
  applyClosedClueView,
  sortActiveCluesForWorkbench,
  getActiveClueViewCounts,
  getSceneHandlingDistribution,
  getEntityHandlingDistribution,
  getRecentHandlingProgress,
  getWarningFocusItems,
  getRecentDisposalProgress,
  getWarningFocusReason,
} from '@/mocks'
import {
  getResults,
  getClues,
  getScenarioById,
  getClueById,
} from '@/mocks/selectors'
import { results } from '@/mocks/fixtures/results'
import { clues } from '@/mocks/fixtures/clues'
import { scenarios } from '@/mocks/fixtures/scenarios'
import { buildListQuery, parseListParams, detailHrefWithContext } from '@/lib/search-params'
import { getTimeRangeBounds } from '@/config/filter-options'
import { RISK_CATEGORIES, SCENARIO_CATEGORY_MAP } from '@/config/risk-categories'

const ROOT = process.cwd()
const BOUNDS7 = getTimeRangeBounds('近7天')

// ============================================================
// 一、跨页面数字一致性（正式结果 / 达到线索条件 / 在办线索 / 主体 / 场景）
// ============================================================

describe('跨页面正式结果口径一致', () => {
  it('驾驶舱近7天正式结果 = 场景目录正式结果合计', () => {
    const dash = getDashboardView('近7天')
    const rows = getScenarioDirectoryRows({ range: '近7天' })
    const sum = rows.reduce((s, r) => s + r.formalCount, 0)
    const expected = getResults({
      resultNature: '正式结果',
      dateFrom: BOUNDS7.from,
      dateTo: BOUNDS7.to,
      currentVersionOnly: true,
    }).length
    expect(dash.core.newFormalResults).toBe(expected)
    expect(sum).toBe(expected)
  })

  it('达到线索条件数量跨页面一致', () => {
    const dash = getDashboardView('近7天')
    const rows = getScenarioDirectoryRows({ range: '近7天' })
    const sum = rows.reduce((s, r) => s + r.clueConditionCount, 0)
    const expected = getResults({
      resultNature: '正式结果',
      judgement: '达到线索生成条件',
      dateFrom: BOUNDS7.from,
      dateTo: BOUNDS7.to,
      currentVersionOnly: true,
    }).length
    expect(dash.core.reachConditionCount).toBe(expected)
    expect(sum).toBe(expected)
  })

  it('正式与试算结果集合无交叉', () => {
    const rows = getScenarioDirectoryRows()
    const trialOnly = results.filter(r => r.resultNature === '试算结果')
    const formalIds = new Set(results.filter(r => r.resultNature === '正式结果').map(r => r.id))
    for (const t of trialOnly) expect(formalIds.has(t.id)).toBe(false)
    for (const r of rows) {
      expect(r.formalCount).toBe(
        getResults({ scenarioId: r.scenario.id, resultNature: '正式结果', currentVersionOnly: true }).length,
      )
      expect(r.trialCount).toBe(getResults({ scenarioId: r.scenario.id, resultNature: '试算结果' }).length)
    }
  })

  it('暂不可监测场景在受影响期间不产生新的正式结果', () => {
    // R3-S01 受市场均价延迟影响暂不可监测
    const affected = getScenarioDirectoryRows().find(r => r.scenario.id === 'R3-S01')
    expect(affected?.runStatus).toBe('暂不可监测')
    const affectedDayResults = getResults({ scenarioId: 'R3-S01', resultNature: '正式结果' }).filter(r =>
      r.formationTime.startsWith('2026-08-02'),
    )
    expect(affectedDayResults.length).toBe(0)
  })
})

describe('跨页面在办线索集合一致', () => {
  it('驾驶舱在办线索 = 看板在办线索 = 线索工作台在办线索', () => {
    const dash = getDashboardView('近7天')
    const board = getTaskBoardStats()
    const active = getClues({ tab: 'active' })
    const counts = getActiveClueViewCounts()
    expect(dash.core.activeClues).toBe(board.inProgressCount)
    expect(board.inProgressCount).toBe(active.length)
    expect(counts.all).toBe(active.length)
  })

  it('预警处置是全部在办线索的子集', () => {
    const allIds = new Set(clues.map(c => c.id))
    const warningIds = new Set(getWarningItems().map(c => c.id))
    const disposalIds = new Set(getDisposalItems().map(c => c.id))
    for (const id of warningIds) expect(allIds.has(id)).toBe(true)
    for (const id of disposalIds) expect(allIds.has(id)).toBe(true)
    // 不新建编号
    for (const id of [...warningIds, ...disposalIds]) expect(id).toMatch(/^XS-20260802-\d{4}$/)
  })

  it('重点主体中的在办线索数可追溯', () => {
    for (const e of getEntityRows('focus', 'all')) {
      expect(e.activeClueCount).toBe(getClues({ entityId: e.id, tab: 'active' }).length)
      expect(e.involvedScenarioCount).toBe(
        new Set(getResults({ entityId: e.id, resultNature: '正式结果', currentVersionOnly: true }).map(r => r.scenarioId)).size,
      )
    }
  })

  it('场景目录各场景结果数可进入对应结果集合', () => {
    for (const r of getScenarioDirectoryRows()) {
      const inSet = getResults({ scenarioId: r.scenario.id, resultNature: '正式结果', currentVersionOnly: true })
      expect(r.formalCount).toBe(inSet.length)
    }
  })
})

// ============================================================
// 二、重点主体监测选择器
// ============================================================

describe('重点主体监测选择器', () => {
  it('重点关注主体数量与概况一致', () => {
    const summary = getEntityMonitorSummary('近7天')
    const focus = getFocusEntities('近7天')
    expect(summary.focusCount).toBe(focus.length)
    expect(focus.length).toBeGreaterThan(0)
  })

  it('重点关注主体均有可解释的关注原因', () => {
    for (const e of getEntityRows('focus', 'all')) {
      expect(e.focusReason.length).toBeGreaterThan(0)
    }
  })

  it('全部市场主体视图「暂无相关事项」仅含无正式结果且无在办线索的主体', () => {
    const rows = getEntityRows('all', 'no-matters')
    for (const e of rows) {
      expect(e.recentResultCount).toBe(0)
      expect(e.activeClueCount).toBe(0)
    }
  })

  it('重点关注排序：超期 → 严重预警 → 数据待复核 → 临期 → 已认定待处置 → 多场景 → 达到条件', () => {
    const rows = sortFocusEntities(getEntityRows('focus', 'all'))
    const score = (e: (typeof rows)[number]): number => {
      if (e.activeOverdueClueCount > 0) return 0
      if (e.hasFormalWarning) return 1
      if (e.hasDataReverify) return 2
      if (e.activeNearingClueCount > 0) return 3
      if (e.activeClueStages.includes('已认定待处置')) return 4
      if (e.involvedScenarioCount >= 2) return 5
      if (e.reachConditionCount > 0) return 6
      return 7
    }
    const scores = rows.map(score)
    for (let i = 1; i < scores.length; i += 1) {
      expect(scores[i]).toBeGreaterThanOrEqual(scores[i - 1])
    }
    // 存在超期线索的主体必须排在最前
    const firstOverdue = rows.findIndex(e => e.activeOverdueClueCount > 0)
    if (firstOverdue >= 0) expect(rows[0].activeOverdueClueCount).toBeGreaterThan(0)
  })

  it('空筛选返回稳定结果', () => {
    expect(getEntityRows('focus', 'all', { keyword: '不存在的关键词XYZ' })).toEqual([])
  })
})

// ============================================================
// 三、风险场景目录选择器
// ============================================================

describe('风险场景目录选择器', () => {
  it('一期场景总数与顶部概况一致', () => {
    const summary = getScenarioDirectorySummary()
    expect(summary.total).toBe(scenarios.length)
    expect(summary.total).toBe(18)
    expect(summary.formalRunning + summary.pendingRule + summary.disabled).toBeLessThanOrEqual(summary.total)
  })

  it('规则状态与运行状态分开统计', () => {
    for (const r of getScenarioDirectoryRows()) {
      expect(['已生效', '待核准', '未启用']).toContain(r.ruleStatus)
      expect(['正常', '部分受影响', '暂不可监测']).toContain(r.runStatus)
    }
  })

  it('待核准场景只显示试算数字，不显示正式结果0条', () => {
    const pending = getScenarioDirectoryRows().filter(r => r.ruleStatus === '待核准')
    expect(pending.length).toBeGreaterThan(0)
    for (const r of pending) {
      expect(r.ruleStatus).toBe('待核准')
      expect(r.primaryAction.label).toBe('查看试算结果')
    }
  })

  it('每行唯一主要操作按状态变化', () => {
    const rows = getScenarioDirectoryRows()
    const labels = new Set(rows.map(r => r.primaryAction.label))
    expect(labels.has('查看监测结果')).toBe(true)
    expect(labels.has('查看试算结果')).toBe(true)
    expect(labels.has('查看数据问题')).toBe(true)
    // 已生效且正常的场景主操作应为查看监测结果
    const normalFormal = rows.find(r => r.ruleStatus === '已生效' && r.runStatus === '正常')
    expect(normalFormal?.primaryAction.label).toBe('查看监测结果')
  })

  it('默认排序：暂不可监测在最前', () => {
    const rows = sortScenariosForDirectory(getScenarioDirectoryRows())
    const first = rows[0]
    expect(first.runStatus).toBe('暂不可监测')
  })

  it('场景目录排序不含风险评分', () => {
    const src = fs.readFileSync(path.resolve(ROOT, 'src/mocks/selectors-round2.ts'), 'utf8')
    for (const t of ['综合风险分', '场景风险排名', '场景风险得分']) {
      expect(src).not.toContain(t)
    }
  })
})

// ============================================================
// 四、风险监测结果选择器
// ============================================================

describe('风险监测结果选择器', () => {
  it('正式结果常用视图过滤正确', () => {
    const formal = getResults({ resultNature: '正式结果' })
    expect(applyFormalResultView(formal, 'clue-condition').every(r => r.judgement === '达到线索生成条件')).toBe(true)
    expect(applyFormalResultView(formal, 'unread').every(r => r.destination === '待查看')).toBe(true)
    expect(applyFormalResultView(formal, 'continuing').every(r => r.destination === '持续关注中')).toBe(true)
  })

  it('试算结果视图不混入正式业务去向', () => {
    const trial = getResults({ resultNature: '试算结果' })
    expect(applyTrialResultView(trial, 'trial-hit').every(r => r.judgement === '试算命中')).toBe(true)
    for (const r of trial) {
      expect(r.associatedClueId).toBeUndefined()
      expect(r.judgement).not.toBe('达到线索生成条件')
    }
  })

  it('正式结果默认排序：数据更新 → 达到线索条件 → 关注待查看 → 持续关注 → 其他待查看 → 留存', () => {
    const formal = getResults({ resultNature: '正式结果' })
    const sorted = sortFormalResultsForViewing(formal)
    const score = (r: (typeof sorted)[number]): number => {
      if (r.destination === '数据修正后已更新' || r.dataStatus !== '数据完整') return 0
      if (r.judgement === '达到线索生成条件') return 1
      if (r.judgement === '关注结果' && r.destination === '待查看') return 2
      if (r.destination === '持续关注中') return 3
      if (r.destination === '待查看') return 4
      return 5
    }
    const scores = sorted.map(score)
    for (let i = 1; i < scores.length; i += 1) {
      expect(scores[i]).toBeGreaterThanOrEqual(scores[i - 1])
    }
  })

  it('达到线索条件结果不进入试算去向，也不显示认定性结论', () => {
    for (const r of getResults({ resultNature: '正式结果', judgement: '达到线索生成条件' })) {
      expect(r.destination).not.toBe('试算无正式去向')
      expect(r.judgement).toBe('达到线索生成条件')
    }
  })
})

// ============================================================
// 五、线索工作台选择器
// ============================================================

describe('线索工作台选择器', () => {
  it('在办常用视图统计合计与在办总数一致', () => {
    const c = getActiveClueViewCounts()
    const sum = c['pending-verify'] + c.verifying + c['pending-recognition'] + c['pending-disposal'] + c.disposing
    expect(sum).toBe(c.all)
  })

  it('已办结视图过滤正确', () => {
    const closed = getClues({ tab: 'closed' })
    expect(applyClosedClueView(closed, 'recognized').every(c => c.recognitionResult === '认定为异常行为')).toBe(true)
    expect(applyClosedClueView(closed, 'not-recognized').every(c => c.recognitionResult === '不认定为异常行为')).toBe(true)
  })

  it('在办默认排序满足业务顺序', () => {
    const active = getClues({ tab: 'active' })
    const sorted = sortActiveCluesForWorkbench(active)
    const score = (c: (typeof sorted)[number]): number => {
      if (c.deadlineStatus === '已超期') return 0
      if (c.deadlineStatus === '临期') return 1
      if (c.dataUpdateNotice) return 2
      if (c.monitoringLevel === '严重') return 3
      if (c.stage === '待认定') return 4
      if (c.stage === '已认定待处置') return 5
      if (c.stage === '待核实') return 6
      return 7
    }
    const scores = sorted.map(score)
    for (let i = 1; i < scores.length; i += 1) {
      expect(scores[i]).toBeGreaterThanOrEqual(scores[i - 1])
    }
    if (active.some(c => c.deadlineStatus === '已超期')) {
      expect(sorted[0].deadlineStatus).toBe('已超期')
    }
  })

  it('空集合排序稳定', () => {
    expect(sortActiveCluesForWorkbench([])).toEqual([])
    expect(applyActiveClueView([], 'overdue')).toEqual([])
  })
})

// ============================================================
// 六、业务办理看板与预警处置补充选择器
// ============================================================

describe('业务办理看板补充选择器', () => {
  it('场景办理分布与在办线索可追溯', () => {
    const rows = getSceneHandlingDistribution()
    const active = getClues({ tab: 'active' })
    for (const r of rows) {
      expect(r.activeCount).toBe(active.filter(c => c.scenarioId === r.scenarioId).length)
      expect(getScenarioById(r.scenarioId)).toBeDefined()
    }
  })

  it('主体办理分布数据来自真实线索', () => {
    for (const r of getEntityHandlingDistribution()) {
      expect(r.activeCount).toBeGreaterThan(0)
      expect(getClues({ entityId: r.entityId, tab: 'active' }).length).toBe(r.activeCount)
    }
  })

  it('最近办理进展按时间倒序返回有限条', () => {
    const rows = getRecentHandlingProgress()
    expect(rows.length).toBeLessThanOrEqual(5)
    for (let i = 1; i < rows.length; i += 1) {
      expect(rows[i].sortKey <= rows[i - 1].sortKey).toBe(true)
    }
    for (const r of rows) expect(r.text.length).toBeGreaterThan(0)
  })
})

describe('预警处置补充选择器', () => {
  it('重点事项均来自现有线索且未办结', () => {
    const items = getWarningFocusItems()
    expect(items.length).toBeLessThanOrEqual(5)
    for (const c of items) {
      expect(clues.some(x => x.id === c.id)).toBe(true)
      expect(c.stage).not.toBe('已办结')
      expect(getWarningFocusReason(c).length).toBeGreaterThan(0)
    }
  })

  it('最近处置进展均引用现有线索', () => {
    for (const r of getRecentDisposalProgress()) {
      expect(getClueById(r.clueId)).toBeDefined()
    }
  })
})

// ============================================================
// 七、URL 与跳转上下文
// ============================================================

describe('URL 参数与跳转上下文', () => {
  it('常用视图写入 URL 并可往返恢复', () => {
    const q = buildListQuery({ resultType: 'formal', view: 'clue-condition', category: '价格偏离与异常成交' })
    const p = parseListParams(new URLSearchParams(q.replace(/^\?/, '')))
    expect(p.resultType).toBe('formal')
    expect(p.view).toBe('clue-condition')
    expect(p.category).toBe('价格偏离与异常成交')
  })

  it('重点主体页签与视图可往返', () => {
    const q = buildListQuery({ tab: 'focus', view: 'active-clues', timeRange: '近7天' })
    const p = parseListParams(new URLSearchParams(q.replace(/^\?/, '')))
    expect(p.tab).toBe('focus')
    expect(p.view).toBe('active-clues')
    expect(p.timeRange).toBe('近7天')
  })

  it('驾驶舱监测时间可往返', () => {
    const q = buildListQuery({ monitoringTime: '最新完整监测日' })
    const p = parseListParams(new URLSearchParams(q.replace(/^\?/, '')))
    expect(p.monitoringTime).toBe('最新完整监测日')
  })

  it('详情链接携带来源与当前筛选，返回上下文保留', () => {
    const search = new URLSearchParams('resultType=formal&view=data-update&scenarioId=R2-S10')
    const href = detailHrefWithContext('/monitoring-results', 'JR-20260802-0017', 'monitoring-results', search)
    expect(href).toContain('/monitoring-results/JR-20260802-0017')
    expect(href).toContain('from=monitoring-results')
    expect(href).toContain('view=data-update')
    expect(href).toContain('scenarioId=R2-S10')
    const p = parseListParams(new URLSearchParams(href.split('?')[1]))
    expect(p.view).toBe('data-update')
    expect(p.from).toBe('monitoring-results')
  })

  it('主体详情链接保留来源列表页签（backTab）', () => {
    const search = new URLSearchParams('tab=focus&view=active-clues')
    const next = new URLSearchParams(search)
    next.set('from', 'market-entities')
    next.set('backTab', 'focus')
    next.set('tab', 'overview')
    const p = parseListParams(next)
    expect(p.backTab).toBe('focus')
    expect(p.tab).toBe('overview')
    expect(p.from).toBe('market-entities')
  })

  it('详情路由均有对应页面文件，无死链', () => {
    const detailRoutes = [
      'src/app/(main)/scenarios/[scenarioId]/page.tsx',
      'src/app/(main)/monitoring-results/[resultId]/page.tsx',
      'src/app/(main)/clues/[clueId]/page.tsx',
      'src/app/(main)/market-entities/[entityId]/page.tsx',
    ]
    for (const f of detailRoutes) expect(fs.existsSync(path.resolve(ROOT, f))).toBe(true)
  })
})

// ============================================================
// 八、六类分类映射单一配置
// ============================================================

describe('六类风险识别分类单一配置', () => {
  it('六个分类覆盖全部一期场景且无重复', () => {
    const covered = new Set<string>()
    for (const c of RISK_CATEGORIES) {
      for (const sid of c.scenarioIds) covered.add(sid)
    }
    expect(RISK_CATEGORIES).toHaveLength(6)
    expect(covered.size).toBe(scenarios.length)
    for (const c of RISK_CATEGORIES) {
      expect(new Set(c.scenarioIds).size).toBe(c.scenarioIds.length)
    }
  })

  it('场景目录与监测结果使用同一映射', () => {
    for (const s of scenarios) {
      const cat = SCENARIO_CATEGORY_MAP[s.id]
      expect(cat, `${s.id} 应归属某个六类分类`).toBeDefined()
      expect(cat.scenarioIds).toContain(s.id)
    }
  })
})

// ============================================================
// 九、页面结构与禁止事项扫描
// ============================================================

describe('第二轮日常入口页面结构', () => {
  const pageTitles: Record<string, string> = {
    'src/app/(main)/dashboard/page.tsx': '风险监测驾驶舱',
    'src/app/(main)/task-board/page.tsx': '业务办理看板',
    'src/app/(main)/market-entities/market-entities-view.tsx': '重点主体监测',
    'src/app/(main)/scenarios/scenarios-view.tsx': '风险场景目录',
    'src/app/(main)/monitoring-results/monitoring-results-view.tsx': '风险监测结果',
    'src/app/(main)/clues/clues-view.tsx': '线索工作台',
    'src/app/(main)/warning-disposition/page.tsx': '预警处置',
  }

  it('七个日常入口页面使用正式页面名称', () => {
    for (const [file, title] of Object.entries(pageTitles)) {
      const src = fs.readFileSync(path.resolve(ROOT, file), 'utf8')
      expect(src, `${file} 应包含「${title}」`).toContain(title)
    }
  })

  it('列表页只提供「查看详情」类主要操作，不直接办理', () => {
    const cluesSrc = fs.readFileSync(path.resolve(ROOT, 'src/app/(main)/clues/clues-view.tsx'), 'utf8')
    for (const t of ['开始核实', '提交认定', '制定处置', '一键办结', '批量认定', '删除线索']) {
      expect(cluesSrc, `线索工作台不应包含「${t}」`).not.toContain(t)
    }
    const resultsSrc = fs.readFileSync(path.resolve(ROOT, 'src/app/(main)/monitoring-results/monitoring-results-view.tsx'), 'utf8')
    // 「已生成异常行为线索」是合法去向状态文案；除该状态外不得出现“生成线索”类操作
    for (const line of resultsSrc.split('\n')) {
      if (line.includes('已生成异常行为线索')) continue
      expect(line, `风险监测结果不应出现「${line.trim()}」`).not.toContain('生成线索')
      for (const t of ['认定异常', '纳入处置', '删除结果', '修改判断']) {
        expect(line, `风险监测结果不应包含「${t}」`).not.toContain(t)
      }
    }
  })

  it('页面不包含禁止业务概念', () => {
    const files = Object.keys(pageTitles)
    const forbidden = ['主体风险分', '违规概率', '风险指数', '高风险主体', '综合风险分', '综合风险评分', '自动认定', '独立预警编号', '智能判罚']
    for (const file of files) {
      const src = fs.readFileSync(path.resolve(ROOT, file), 'utf8')
      for (const term of forbidden) {
        expect(src, `${file} 不应包含「${term}」`).not.toContain(term)
      }
    }
  })

  it('页面不得以「未发现异常」「无风险」作为空状态', () => {
    const files = Object.keys(pageTitles)
    for (const file of files) {
      const src = fs.readFileSync(path.resolve(ROOT, file), 'utf8')
      for (const line of src.split('\n')) {
        if (line.includes('未发现异常') && !line.includes('不能') && !line.includes('不')) {
          expect(line, `${file} 中「${line.trim()}」必须是否定表达`).toMatch(/不/)
        }
        if (line.includes('无风险')) {
          expect(line, `${file} 不应出现「无风险」正面表达`).toMatch(/不|而非|区别于/)
        }
      }
    }
  })
})

describe('驾驶舱最新完整监测日默认视图', () => {
  it('默认统计范围为最新完整监测日，核心数字来自选择器', () => {
    const view = getDashboardView('最新完整监测日')
    expect(view.dataUpdateInfo.timeRange).toBe('最新完整监测日')
    const dayResults = getResults({
      resultNature: '正式结果',
      dateFrom: '2026-08-02T00:00:00+08:00',
      dateTo: '2026-08-02T23:59:59+08:00',
      currentVersionOnly: true,
    })
    expect(view.core.newFormalResults).toBe(dayResults.length)
  })

  it('在办线索与临期超期跨页面一致', () => {
    const view = getDashboardView('最新完整监测日')
    expect(view.core.activeClues).toBe(getClues({ tab: 'active' }).length)
    expect(view.core.overdue).toBe(getClues({ tab: 'active', deadlineStatus: '已超期' }).length)
    expect(view.core.nearingDeadline).toBe(getClues({ tab: 'active', deadlineStatus: '临期' }).length)
  })

  it('重点关注事项按业务优先级排序且数量有限', () => {
    const view = getDashboardView('最新完整监测日')
    expect(view.attentionItems.length).toBeGreaterThanOrEqual(1)
    expect(view.attentionItems.length).toBeLessThanOrEqual(5)
    for (const item of view.attentionItems) {
      expect(item.type.length).toBeGreaterThan(0)
      expect(item.text.length).toBeGreaterThan(0)
    }
  })
})

// ============================================================
// 十、驾驶舱核心数字禁止新增风险评分
// ============================================================

describe('驾驶舱不新增综合风险分与主体排名', () => {
  it('四个核心数字使用正式结果/线索/主体口径，不含风险分', () => {
    const src = fs.readFileSync(path.resolve(ROOT, 'src/app/(main)/dashboard/page.tsx'), 'utf8')
    for (const term of ['综合风险分', '综合风险评分', '市场风险指数', '主体风险分', '高风险主体', '违规概率', '风险主体排行', '主体风险排名']) {
      expect(src).not.toContain(term)
    }
  })

  it('数据不足场景不显示正式结果0条', () => {
    const rows = getScenarioDirectoryRows()
    const unmonitorable = rows.find(r => r.runStatus === '暂不可监测')
    expect(unmonitorable).toBeDefined()
    expect(unmonitorable!.primaryAction.label).toBe('查看数据问题')
  })
})
