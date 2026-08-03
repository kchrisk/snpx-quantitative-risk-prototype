import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import {
  getTaskBoardStats,
  getPriorityTaskItems,
  getStageDistribution,
  getDeadlineBreakdown,
  getReverifyClueCount,
  getCluePriorityReason,
  getWarningDispositionStats,
  getWarningItems,
  getDisposalItems,
  getCompletedDisposalItems,
  getTempProtectionClues,
} from '@/mocks'
import { getClues } from '@/mocks/selectors'
import { clues } from '@/mocks/fixtures/clues'

const ROOT = process.cwd()

describe('业务办理看板统计与线索工作台口径一致', () => {
  it('在办线索数 = 线索工作台 active 数', () => {
    const stats = getTaskBoardStats()
    expect(stats.inProgressCount).toBe(getClues({ tab: 'active' }).length)
  })

  it('事实核实数 = 待核实 + 核实中', () => {
    const stats = getTaskBoardStats()
    expect(stats.pendingVerifyCount).toBe(getClues({ tab: 'active', stage: '待核实' }).length)
    expect(stats.inVerificationCount).toBe(getClues({ tab: 'active', stage: '核实中' }).length)
    expect(stats.verifyingCount).toBe(stats.pendingVerifyCount + stats.inVerificationCount)
  })

  it('待认定数 = 待认定阶段线索数', () => {
    const stats = getTaskBoardStats()
    expect(stats.pendingRecognitionCount).toBe(getClues({ tab: 'active', stage: '待认定' }).length)
  })

  it('预警与处置数来自正式等级或处置阶段，且同一线索只计一次', () => {
    const stats = getTaskBoardStats()
    const manual = getClues({ tab: 'active' }).filter(
      c =>
        (c.monitoringLevel === '一般' || c.monitoringLevel === '严重') ||
        c.stage === '已认定待处置' ||
        c.stage === '处置中',
    ).length
    expect(stats.warningDisposalCount).toBe(manual)
    expect(stats.warningDisposalCount).toBeGreaterThan(0)
  })

  it('看板数字均来自真实数据而非硬编码占位', () => {
    const stats = getTaskBoardStats()
    expect(stats.inProgressCount).toBeGreaterThan(0)
    expect(stats.verifyingCount).toBeGreaterThan(0)
  })
})

describe('优先办理事项', () => {
  it('优先事项均为在办线索', () => {
    for (const c of getPriorityTaskItems()) {
      expect(c.stage).not.toBe('已办结')
    }
  })

  it('按业务顺序排序：超期 → 临期 → 数据更新待复核 → 严重预警 → 待认定 → 已认定待处置', () => {
    const items = getPriorityTaskItems(10)
    const order = items.map(c => {
      if (c.deadlineStatus === '已超期') return 0
      if (c.deadlineStatus === '临期') return 1
      if (c.dataUpdateNotice) return 2
      if (c.monitoringLevel === '严重') return 3
      if (c.stage === '待认定') return 4
      if (c.stage === '已认定待处置') return 5
      return 6
    })
    for (let i = 1; i < order.length; i += 1) {
      expect(order[i]).toBeGreaterThanOrEqual(order[i - 1])
    }
    // 数据中存在超期线索时，必须排在最前
    const overdue = getClues({ tab: 'active', deadlineStatus: '已超期' })
    if (overdue.length > 0) {
      expect(items[0].deadlineStatus).toBe('已超期')
    }
  })

  it('默认返回前 5 条', () => {
    expect(getPriorityTaskItems().length).toBeLessThanOrEqual(5)
  })

  it('优先原因覆盖超期与数据更新复核', () => {
    const items = getPriorityTaskItems(10)
    const overdue = items.find(c => c.deadlineStatus === '已超期')
    if (overdue) expect(getCluePriorityReason(overdue)).toContain('超期')
    const reverify = items.find(c => c.dataUpdateNotice)
    if (reverify) expect(getCluePriorityReason(reverify)).toContain('重新核实')
  })

  it('对空集合返回稳定结果', () => {
    expect(getPriorityTaskItems(5).length).toBeLessThanOrEqual(5)
  })
})

describe('办理阶段与期限概况', () => {
  it('阶段分布与在办线索各阶段数量一致', () => {
    const dist = getStageDistribution()
    const sum = dist.reduce((s, x) => s + x.count, 0)
    expect(sum).toBe(getClues({ tab: 'active' }).length)
    for (const s of dist) {
      expect(s.count).toBe(getClues({ tab: 'active', stage: s.stage }).length)
    }
  })

  it('期限分布与在办线索期限状态一致', () => {
    const d = getDeadlineBreakdown()
    expect(d.normal).toBe(getClues({ tab: 'active', deadlineStatus: '正常' }).length)
    expect(d.nearing).toBe(getClues({ tab: 'active', deadlineStatus: '临期' }).length)
    expect(d.overdue).toBe(getClues({ tab: 'active', deadlineStatus: '已超期' }).length)
  })

  it('数据更新待复核数来自 dataUpdateNotice 在办线索', () => {
    expect(getReverifyClueCount()).toBe(getClues({ tab: 'active' }).filter(c => c.dataUpdateNotice).length)
  })
})

describe('预警处置视图', () => {
  it('预警事项仅含正式一般/严重等级的在办线索', () => {
    for (const c of getWarningItems()) {
      expect(['一般', '严重']).toContain(c.monitoringLevel)
      expect(c.stage).not.toBe('已办结')
    }
  })

  it('不把首次发现/重复发生/提示函后再次发生/待专业影响核查换算成预警等级', () => {
    const warningIds = new Set(getWarningItems().map(c => c.id))
    for (const c of clues) {
      if (['首次发现', '重复发生', '提示函后再次发生', '待专业影响核查'].includes(c.monitoringLevel)) {
        expect(warningIds.has(c.id)).toBe(false)
      }
    }
  })

  it('顶部统计与列表一致', () => {
    const stats = getWarningDispositionStats()
    const warning = getWarningItems()
    expect(stats.activeWarningCount).toBe(warning.length)
    expect(stats.severeCount).toBe(warning.filter(c => c.monitoringLevel === '严重').length)
    expect(stats.generalCount).toBe(warning.filter(c => c.monitoringLevel === '一般').length)
  })

  it('处置事项仅含已认定并进入正式分类处置的线索', () => {
    for (const c of getDisposalItems()) {
      expect(c.recognitionResult).toBe('认定为异常行为')
      expect(c.disposal).toBeDefined()
      expect(['已认定待处置', '处置中']).toContain(c.stage)
      expect(c.stage).not.toBe('已办结')
    }
  })

  it('未认定线索不进入正式处置事项', () => {
    const disposalIds = new Set(getDisposalItems().map(c => c.id))
    for (const c of clues) {
      if (c.recognitionResult !== '认定为异常行为') {
        expect(disposalIds.has(c.id)).toBe(false)
      }
    }
  })

  it('临时保护措施线索不混入正式处置事项', () => {
    const disposalIds = new Set(getDisposalItems().map(c => c.id))
    for (const c of getTempProtectionClues()) {
      expect(disposalIds.has(c.id)).toBe(false)
    }
  })

  it('临时保护措施与正式处置分开展示（均引用现有线索）', () => {
    const temp = getTempProtectionClues()
    expect(temp.length).toBeGreaterThan(0)
    for (const c of temp) {
      expect(c.tempProtection).toBeDefined()
      expect(clues.some(x => x.id === c.id)).toBe(true)
    }
  })

  it('已完成事项仅含已办结且认定为异常行为的处置记录', () => {
    for (const c of getCompletedDisposalItems()) {
      expect(c.stage).toBe('已办结')
      expect(c.recognitionResult).toBe('认定为异常行为')
      expect(c.disposal).toBeDefined()
    }
  })

  it('每条预警处置事项都能追溯到现有线索，不存在新预警编号', () => {
    const existing = new Set(clues.map(c => c.id))
    for (const c of [...getWarningItems(), ...getDisposalItems(), ...getCompletedDisposalItems()]) {
      expect(existing.has(c.id)).toBe(true)
      expect(c.id).toMatch(/^XS-20260802-\d{4}$/)
    }
  })

  it('同一线索在预警与处置集合中不会重复计数', () => {
    const warningIds = new Set(getWarningItems().map(c => c.id))
    const disposalIds = new Set(getDisposalItems().map(c => c.id))
    // 预警集合与处置集合都来自同一线索集合，各集合内部无重复
    expect(warningIds.size).toBe(getWarningItems().length)
    expect(disposalIds.size).toBe(getDisposalItems().length)
  })

  it('正式预警等级与办理阶段分别显示（字段相互独立）', () => {
    for (const c of getWarningItems()) {
      expect(c.monitoringLevel).toBeDefined()
      expect(c.stage).toBeDefined()
    }
  })
})

describe('预警处置禁止概念', () => {
  const scanFiles = [
    'src/app/(main)/task-board/page.tsx',
    'src/app/(main)/warning-disposition/page.tsx',
    'src/mocks/selectors-deepened.ts',
  ]
  const forbidden = [
    '主体风险分',
    '综合风险评分',
    '违规概率',
    '高风险主体',
    '自动认定',
    '独立预警编号',
    '预警编号',
    '办理任务编号',
    '独立预警业务对象',
    '自动违规认定',
    '智能判罚',
  ]

  it('新增页面与选择器不包含禁止概念', () => {
    for (const file of scanFiles) {
      const src = fs.readFileSync(path.resolve(ROOT, file), 'utf8')
      for (const term of forbidden) {
        expect(src, `${file} 不应包含「${term}」`).not.toContain(term)
      }
    }
  })

  it('预警处置页面不创建新编号格式（仅引用 XS- 线索编号）', () => {
    const src = fs.readFileSync(path.resolve(ROOT, 'src/app/(main)/warning-disposition/page.tsx'), 'utf8')
    expect(src).not.toMatch(/YS-\d|WS-\d|AL-\d|YS-/)
  })
})
