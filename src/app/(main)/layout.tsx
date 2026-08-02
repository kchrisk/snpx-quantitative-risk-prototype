'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Eye,
  FileSearch,
  AlertTriangle,
  Building2,
  Database,
  Activity,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Bell,
  User,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV_GROUPS = [
  {
    label: '总体情况',
    icon: LayoutDashboard,
    items: [
      { label: '风险监测驾驶舱', href: '/dashboard', icon: LayoutDashboard },
    ],
  },
  {
    label: '监测分析',
    icon: Eye,
    items: [
      { label: '风险监测场景', href: '/scenarios', icon: Eye },
      { label: '风险监测结果', href: '/monitoring-results', icon: FileSearch },
    ],
  },
  {
    label: '线索办理',
    icon: AlertTriangle,
    items: [
      { label: '异常行为线索', href: '/clues', icon: AlertTriangle },
    ],
  },
  {
    label: '综合查询',
    icon: Database,
    items: [
      { label: '市场主体画像', href: '/market-entities', icon: Building2 },
      { label: '监测数据', href: '/monitoring-data', icon: Database },
      { label: '数据运行监测', href: '/data-operations', icon: Activity },
      { label: '规则与知识', href: '/rules-knowledge', icon: BookOpen },
    ],
  },
]

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set())

  const toggleGroup = (label: string) => {
    setCollapsedGroups(prev => {
      const next = new Set(prev)
      if (next.has(label)) next.delete(label)
      else next.add(label)
      return next
    })
  }

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard'
    return pathname.startsWith(href)
  }

  return (
    <div className="h-full flex flex-col">
      {/* Top Bar */}
      <header className="h-12 bg-slate-900 text-white flex items-center px-4 shrink-0 z-30">
        <div className="font-semibold text-sm tracking-wide">
          陕西电力交易中心
        </div>
        <div className="ml-2 text-xs text-slate-400 hidden sm:block">
          量化交易风险智能识别与监测预警系统
        </div>
        <div className="ml-auto flex items-center gap-4 text-xs text-slate-300">
          <Bell className="h-4 w-4" />
          <User className="h-4 w-4" />
          <span>用户</span>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Sidebar */}
        <aside className="w-[220px] bg-slate-900 text-slate-300 flex flex-col shrink-0 overflow-y-auto">
          <nav className="flex-1 py-3">
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="mb-3">
                <button
                  onClick={() => toggleGroup(group.label)}
                  className="w-full flex items-center gap-2 px-4 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-200"
                >
                  {collapsedGroups.has(group.label) ? (
                    <ChevronRight className="h-3 w-3" />
                  ) : (
                    <ChevronDown className="h-3 w-3" />
                  )}
                  {group.label}
                </button>
                {!collapsedGroups.has(group.label) && (
                  <div className="mt-0.5">
                    {group.items.map((item) => {
                      const active = isActive(item.href)
                      const Icon = item.icon
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          className={cn(
                            'flex items-center gap-2.5 px-6 py-2 text-sm transition-colors',
                            active
                              ? 'bg-slate-800 text-white border-r-2 border-blue-400'
                              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                          )}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>
            ))}
          </nav>
          <div className="px-4 py-2 text-[10px] text-slate-600 border-t border-slate-800">
            原型演示系统
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 overflow-y-auto bg-gray-50">
          <div className="p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
