export interface NavItem {
  label: string
  href?: string
  children?: NavChild[]
}

export interface NavChild {
  label: string
  href: string
}

export const mainNavigation: NavItem[] = [
  {
    label: '总体情况',
    children: [
      { label: '风险监测驾驶舱', href: '/dashboard' },
    ],
  },
  {
    label: '监测分析',
    children: [
      { label: '风险监测场景', href: '/scenarios' },
      { label: '风险监测结果', href: '/monitoring-results' },
    ],
  },
  {
    label: '线索办理',
    children: [
      { label: '异常行为线索', href: '/clues' },
    ],
  },
  {
    label: '综合查询',
    children: [
      { label: '市场主体画像', href: '/market-entities' },
      { label: '监测数据', href: '/monitoring-data' },
      { label: '数据运行监测', href: '/data-operations' },
      { label: '规则与知识', href: '/rules-knowledge' },
    ],
  },
]
