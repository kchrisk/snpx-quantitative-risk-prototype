// ============================================================
// 全站统一导航配置源（业务导向新版信息架构）
// 5 个一级目录、11 个二级入口。
// 所有导航展示组件（layout、SideNavigation 等）只引用本配置，
// 不在组件内重复维护菜单名称。
// icon 为 lucide-react 图标名称字符串，展示组件负责映射为图标组件。
// ============================================================

export interface NavChild {
  label: string
  href: string
  /** lucide-react 图标名称 */
  icon: string
}

export interface NavGroup {
  label: string
  /** lucide-react 图标名称 */
  icon: string
  children: NavChild[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: '综合监测',
    icon: 'LayoutDashboard',
    children: [
      { label: '风险监测驾驶舱', href: '/dashboard', icon: 'LayoutDashboard' },
      { label: '业务办理看板', href: '/task-board', icon: 'ClipboardList' },
      { label: '重点主体监测', href: '/market-entities', icon: 'Building2' },
    ],
  },
  {
    label: '风险识别',
    icon: 'Eye',
    children: [
      { label: '风险场景目录', href: '/scenarios', icon: 'FileSearch' },
      { label: '风险监测结果', href: '/monitoring-results', icon: 'FileText' },
    ],
  },
  {
    label: '线索预警',
    icon: 'AlertTriangle',
    children: [
      { label: '线索工作台', href: '/clues', icon: 'AlertTriangle' },
      { label: '预警处置', href: '/warning-disposition', icon: 'ShieldAlert' },
    ],
  },
  {
    label: '数据运行',
    icon: 'Database',
    children: [
      { label: '监测数据', href: '/monitoring-data', icon: 'Database' },
      { label: '数据运行监测', href: '/data-operations', icon: 'Activity' },
    ],
  },
  {
    label: '规则知识',
    icon: 'BookOpen',
    children: [
      { label: '规则阈值与行为基线', href: '/rules-baselines', icon: 'Scale' },
      { label: '监管资料与案例档案', href: '/knowledge-archives', icon: 'Archive' },
    ],
  },
]

/** 全部二级入口扁平化视图 */
export const ALL_NAV_CHILDREN: NavChild[] = NAV_GROUPS.flatMap(g => g.children)

/**
 * 判断某二级入口路由是否匹配当前 pathname。
 * 动态详情页（如 /scenarios/SC-01）归属其所属二级入口（/scenarios）。
 * 使用路由前缀匹配，不依赖页面中文标题反向推断路由。
 */
export function isNavChildActive(href: string, pathname: string): boolean {
  if (pathname === href) return true
  return pathname.startsWith(`${href}/`)
}

/** 找到当前 pathname 命中的二级入口（含详情路由归属），无则返回 undefined */
export function findActiveNavChild(pathname: string): NavChild | undefined {
  return ALL_NAV_CHILDREN.find(child => isNavChildActive(child.href, pathname))
}

/** 找到当前 pathname 命中的一级目录（含详情路由归属），无则返回 undefined */
export function findActiveNavGroup(pathname: string): NavGroup | undefined {
  const child = findActiveNavChild(pathname)
  if (!child) return undefined
  return NAV_GROUPS.find(g => g.children.some(c => c.href === child.href))
}

/** 面包屑：一级目录 / 二级入口；详情路由返回其所属二级入口 */
export function getBreadcrumb(pathname: string): { groupLabel: string; childLabel: string } | undefined {
  const child = findActiveNavChild(pathname)
  if (!child) return undefined
  const group = NAV_GROUPS.find(g => g.children.some(c => c.href === child.href))
  if (!group) return undefined
  return { groupLabel: group.label, childLabel: child.label }
}
