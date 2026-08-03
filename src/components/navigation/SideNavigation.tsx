"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  ClipboardList,
  Building2,
  Eye,
  FileSearch,
  FileText,
  AlertTriangle,
  ShieldAlert,
  Database,
  Activity,
  BookOpen,
  Scale,
  Archive,
  ChevronDown,
  type LucideIcon,
} from "lucide-react"
import { NAV_GROUPS, isNavChildActive, findActiveNavGroup } from "@/config/navigation"
import { cn } from "@/lib/utils"

const NAV_ICON_MAP: Record<string, LucideIcon> = {
  LayoutDashboard,
  ClipboardList,
  Building2,
  Eye,
  FileSearch,
  FileText,
  AlertTriangle,
  ShieldAlert,
  Database,
  Activity,
  BookOpen,
  Scale,
  Archive,
}

interface SideNavigationProps {
  onItemClick?: () => void
}

export function SideNavigation({ onItemClick }: SideNavigationProps) {
  const pathname = usePathname()
  const [expandedGroups, setExpandedGroups] = React.useState<Set<string>>(
    new Set(
      NAV_GROUPS.filter((group) =>
        group.children.some((child) => isNavChildActive(child.href, pathname))
      ).map((group) => group.label)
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
        {NAV_GROUPS.map((group) => {
          const hasChildren = group.children.length > 0
          const isExpanded = expandedGroups.has(group.label)
          const groupHasActive = findActiveNavGroup(pathname)?.label === group.label
          const GroupIcon = NAV_ICON_MAP[group.icon] ?? LayoutDashboard

          return (
            <div key={group.label}>
              {/* Group header */}
              <button
                onClick={() => hasChildren && toggleGroup(group.label)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors",
                  groupHasActive
                    ? "bg-slate-700 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                )}
              >
                <GroupIcon className="h-4 w-4 flex-shrink-0" />
                <span className="flex-1 text-left font-medium">
                  {group.label}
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
                  {group.children.map((child) => {
                    const active = isNavChildActive(child.href, pathname)
                    const ChildIcon = NAV_ICON_MAP[child.icon] ?? FileText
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
