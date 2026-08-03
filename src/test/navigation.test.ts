import { describe, it, expect } from 'vitest'
import {
  NAV_GROUPS,
  ALL_NAV_CHILDREN,
  isNavChildActive,
  findActiveNavChild,
  findActiveNavGroup,
  getBreadcrumb,
} from '@/config/navigation'
import { PAGE_DEFINITIONS, APPROVED_PAGE_IDS } from '@/config/pages'

describe('业务导向新版导航结构', () => {
  it('一级目录为 5 组', () => {
    expect(NAV_GROUPS).toHaveLength(5)
  })

  it('二级入口为 11 个', () => {
    expect(ALL_NAV_CHILDREN).toHaveLength(11)
  })

  it('一级目录名称与新版设计一致', () => {
    const groupLabels = NAV_GROUPS.map(g => g.label)
    expect(groupLabels).toEqual(['综合监测', '风险识别', '线索预警', '数据运行', '规则知识'])
  })

  it('二级入口名称与新版设计一致', () => {
    const labels = ALL_NAV_CHILDREN.map(c => c.label)
    expect(labels).toEqual([
      '风险监测驾驶舱', '业务办理看板', '重点主体监测',
      '风险场景目录', '风险监测结果',
      '线索工作台', '预警处置',
      '监测数据', '数据运行监测',
      '规则阈值与行为基线', '监管资料与案例档案',
    ])
  })

  it('入口路由正确', () => {
    const routes = ALL_NAV_CHILDREN.map(c => c.href)
    expect(routes).toEqual([
      '/dashboard', '/task-board', '/market-entities',
      '/scenarios', '/monitoring-results',
      '/clues', '/warning-disposition',
      '/monitoring-data', '/data-operations',
      '/rules-baselines', '/knowledge-archives',
    ])
  })

  it('不存在重复入口', () => {
    const routes = ALL_NAV_CHILDREN.map(c => c.href)
    expect(new Set(routes).size).toBe(routes.length)
    const labels = ALL_NAV_CHILDREN.map(c => c.label)
    expect(new Set(labels).size).toBe(labels.length)
  })

  it('旧版 8 入口名称不再显示', () => {
    const allLabels = ALL_NAV_CHILDREN.map(c => c.label)
    const groupLabels = NAV_GROUPS.map(g => g.label)
    const oldGroupNames = ['总体情况', '监测分析', '线索办理', '综合查询']
    const oldEntryNames = ['风险监测场景', '异常行为线索', '市场主体画像', '规则与知识']
    for (const g of oldGroupNames) expect(groupLabels).not.toContain(g)
    for (const e of oldEntryNames) expect(allLabels).not.toContain(e)
  })

  it('旧 /rules-knowledge 不再作为导航入口', () => {
    const routes = ALL_NAV_CHILDREN.map(c => c.href)
    expect(routes).not.toContain('/rules-knowledge')
  })

  it('不包含禁止入口', () => {
    const labels = ALL_NAV_CHILDREN.map(c => c.label)
    const forbidden = ['预警中心', '风险评分', '重点监管对象', '自动认定', '工作流中心', '系统管理', '模型管理']
    for (const f of forbidden) {
      expect(labels).not.toContain(f)
    }
  })
})

describe('active 状态与详情路由归属', () => {
  it('精确匹配激活：/dashboard 激活驾驶舱', () => {
    expect(isNavChildActive('/dashboard', '/dashboard')).toBe(true)
    expect(findActiveNavChild('/dashboard')?.label).toBe('风险监测驾驶舱')
  })

  it('详情路由归属所属二级入口', () => {
    expect(findActiveNavChild('/scenarios/R2-S10')?.label).toBe('风险场景目录')
    expect(findActiveNavChild('/monitoring-results/JR-20260802-0017')?.label).toBe('风险监测结果')
    expect(findActiveNavChild('/clues/XS-20260802-0003')?.label).toBe('线索工作台')
    expect(findActiveNavChild('/market-entities/ENT-0001')?.label).toBe('重点主体监测')
  })

  it('新增路由刷新后仍正确高亮', () => {
    expect(findActiveNavChild('/task-board')?.label).toBe('业务办理看板')
    expect(findActiveNavChild('/warning-disposition')?.label).toBe('预警处置')
    expect(findActiveNavChild('/rules-baselines')?.label).toBe('规则阈值与行为基线')
    expect(findActiveNavChild('/knowledge-archives')?.label).toBe('监管资料与案例档案')
  })

  it('不存在路由前缀误匹配', () => {
    expect(isNavChildActive('/monitoring-data', '/monitoring-results')).toBe(false)
    expect(isNavChildActive('/clues', '/clues-view')).toBe(false)
    expect(findActiveNavChild('/rules-knowledge')).toBeUndefined()
  })

  it('面包屑返回一级目录与二级入口', () => {
    expect(getBreadcrumb('/task-board')).toEqual({ groupLabel: '综合监测', childLabel: '业务办理看板' })
    expect(getBreadcrumb('/warning-disposition')).toEqual({ groupLabel: '线索预警', childLabel: '预警处置' })
    expect(getBreadcrumb('/rules-baselines')).toEqual({ groupLabel: '规则知识', childLabel: '规则阈值与行为基线' })
    expect(getBreadcrumb('/knowledge-archives')).toEqual({ groupLabel: '规则知识', childLabel: '监管资料与案例档案' })
    expect(getBreadcrumb('/clues/XS-20260802-0003')).toEqual({ groupLabel: '线索预警', childLabel: '线索工作台' })
  })

  it('一级目录归属正确', () => {
    expect(findActiveNavGroup('/warning-disposition')?.label).toBe('线索预警')
    expect(findActiveNavGroup('/rules-baselines')?.label).toBe('规则知识')
    expect(findActiveNavGroup('/data-operations')?.label).toBe('数据运行')
  })
})

describe('已批准页面定义保持不变', () => {
  it('PAGE_DEFINITIONS 仍覆盖 12 条已批准路由', () => {
    const routeKeys = Object.keys(PAGE_DEFINITIONS)
    expect(routeKeys).toHaveLength(12)
  })

  it('已批准页面 ID 仍为 8 个 P 页面和 4 个 D 页面', () => {
    expect(APPROVED_PAGE_IDS).toHaveLength(12)
    const pPages = APPROVED_PAGE_IDS.filter((id: string) => id.startsWith('P'))
    const dPages = APPROVED_PAGE_IDS.filter((id: string) => id.startsWith('D'))
    expect(pPages).toHaveLength(8)
    expect(dPages).toHaveLength(4)
  })
})
