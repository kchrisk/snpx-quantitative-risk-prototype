import { describe, it, expect } from 'vitest'
import { mainNavigation } from '@/config/navigation'
import { PAGE_DEFINITIONS, APPROVED_PAGE_IDS } from '@/config/pages'

describe('Navigation', () => {
  const allNavItems = mainNavigation.flatMap(g => g.children ?? [])

  it('has exactly 8 main entry items across all groups', () => {
    expect(allNavItems).toHaveLength(8)
  })

  it('has no duplicate routes', () => {
    const routes = allNavItems.map(i => i.href)
    const uniqueRoutes = new Set(routes)
    expect(routes.length).toBe(uniqueRoutes.size)
  })

  it('has approved nav labels', () => {
    const approvedLabels = [
      '风险监测驾驶舱', '风险监测场景', '风险监测结果',
      '异常行为线索', '市场主体画像', '监测数据',
      '数据运行监测', '规则与知识',
    ]
    const actualLabels = allNavItems.map(i => i.label)
    for (const label of actualLabels) {
      expect(approvedLabels).toContain(label)
    }
  })

  it('does not contain forbidden entries', () => {
    const labels = allNavItems.map(i => i.label)
    const forbidden = ['预警中心', '风险评分', '重点监管对象', '自动认定', '工作流中心', '系统管理', '模型管理']
    for (const f of forbidden) {
      expect(labels).not.toContain(f)
    }
  })

  it('has the correct navigation group structure', () => {
    const groupLabels = mainNavigation.map(g => g.label)
    expect(groupLabels).toEqual(['总体情况', '监测分析', '线索办理', '综合查询'])
  })
})

describe('Routes', () => {
  it('has all 12 page routes defined', () => {
    const routeKeys = Object.keys(PAGE_DEFINITIONS)
    expect(routeKeys).toHaveLength(12)
  })

  it('has exactly 8 P pages and 4 D pages', () => {
    expect(APPROVED_PAGE_IDS).toHaveLength(12)
    const pPages = APPROVED_PAGE_IDS.filter((id: string) => id.startsWith('P'))
    const dPages = APPROVED_PAGE_IDS.filter((id: string) => id.startsWith('D'))
    expect(pPages).toHaveLength(8)
    expect(dPages).toHaveLength(4)
  })

  it('has no duplicate page IDs', () => {
    expect(new Set(APPROVED_PAGE_IDS).size).toBe(12)
  })
})
