"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Eye,
  FileSearch,
  FileText,
  AlertTriangle,
  Building2,
  Database,
  Activity,
  BookOpen,
  ChevronDown,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface NavItemConfig {
  label: string
  href?: string
  icon: React.ElementType
  children?: { label: string; href: string }[]
}

const navigationItems: NavItemConfig[] = [
  {
    label: "总体情况",
    icon: LayoutDashboard,
    children: [{ label: "风险监测驾驶舱", href: "/dashboard" }],
  },
  {
    label: "监测分析",
    icon: Eye,
    children: [
      { label: "风险监测场景", href: "/scenarios" },
      { label: "风险监测结果", href: "/monitoring-results" },
    ],
  },
  {
    label: "线索办理",
    icon: AlertTriangle,
    children: [{ label: "异常行为线索", href: "/clues" }],
  },
  {
    label: "综合查询",
    icon: Database,
    children: [
      { label: "市场主体画像", href: "/market-entities" },
      { label: "监测数据", href: "/monitoring-data" },
      { label: "数据运行监测", href: "/data-operations" },
      { label: "规则与知识", href: "/rules-knowledge" },
    ],
  },
]

const childIconMap: Record<string, React.ElementType> = {
  "风险监测驾驶舱": LayoutDashboard,
  "风险监测场景": FileSearch,
  "风险监测结果": FileText,
  "异常行为线索": AlertTriangle,
  "市场主体画像": Building2,
  "监测数据": Database,
  "数据运行监测": Activity,
  "规则与知识": BookOpen,
}

function isChildActive(href: string, pathname: string): boolean {
  if (href === "/dashboard" && pathname === "/") return false
  return pathname.startsWith(href)
}

interface SideNavigationProps {
  onItemClick?: () => void
}

export function SideNavigation({ onItemClick }: SideNavigationProps) {
  const pathname = usePathname()
  const [expandedGroups, setExpandedGroups] = React.useState<Set<string>>(
    new Set(
      navigationItems
        .filter((item) =>
          item.children?.some((child) => isChildActive(child.href, pathname))
        )
        .map((item) => item.label)
    )
  )

  const toggleGroup = (label: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev)
      if (next.has(label)) {
        next.delete(label)
      } else {
        next.add(label)
      }
      return next
    })
  }

  return (
    <nav className="flex h-full flex-col bg-slate-900 text-white overflow-y-auto">
      {/* Logo area */}
      <div className="flex h-14 items-center justify-center border-b border-slate-700 px-4">
        <span className="text-sm font-semibold tracking-wide">
          风险监测系统
        </span>
      </div>

      {/* Navigation items */}
      <div className="flex-1 space-y-1 p-2">
        {navigationItems.map((item) => {
          const hasChildren = item.children && item.children.length > 0
          const isExpanded = expandedGroups.has(item.label)
          const groupHasActive = item.children?.some((child) =>
            isChildActive(child.href, pathname)
          )
          const Icon = item.icon

          return (
            <div key={item.label}>
              {/* Group header */}
              <button
                onClick={() => hasChildren && toggleGroup(item.label)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors",
                  groupHasActive
                    ? "bg-slate-700 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
                <span className="flex-1 text-left font-medium">
                  {item.label}
                </span>
                {hasChildren && (
                  <ChevronDown
                    className={cn(
                      "h-3 w-3 flex-shrink-0 transition-transform",
                      isExpanded && "rotate-180"
                    )}
                  />
                )}
              </button>

              {/* Children */}
              {hasChildren && isExpanded && (
                <div className="ml-3 mt-1 space-y-1 border-l border-slate-700 pl-3">
                  {item.children!.map((child) => {
                    const active = isChildActive(child.href, pathname)
                    const ChildIcon = childIconMap[child.label] || FileText
                    return (
                      <Link
                        key={child.href}
                        href={child.href}
                        onClick={onItemClick}
                        className={cn(
                          "flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors",
                          active
                            ? "bg-slate-700 text-white font-medium"
                            : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                        )}
                      >
                        <ChildIcon className="h-3.5 w-3.5 flex-shrink-0" />
                        <span>{child.label}</span>
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Footer */}
      <div className="border-t border-slate-700 p-3">
        <p className="text-xs text-slate-500">v0.1.0 原型</p>
      </div>
    </nav>
  )
}
