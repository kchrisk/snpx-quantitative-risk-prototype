"use client"

import { usePathname } from "next/navigation"
import { getBreadcrumb } from "@/config/navigation"

interface PageBreadcrumbProps {
  /** 允许覆盖面包屑显示；不传时从统一导航配置按当前路由推导 */
  groupLabel?: string
  childLabel?: string
}

/**
 * 页面面包屑：统一显示「一级目录 / 二级入口」。
 * 动态详情页通过统一导航配置自动归属其所属二级入口。
 * 未命中导航配置的路由（如旧过渡页）返回 null，不渲染。
 */
export function PageBreadcrumb({ groupLabel, childLabel }: PageBreadcrumbProps) {
  const pathname = usePathname()
  const crumb = getBreadcrumb(pathname)
  const group = groupLabel ?? crumb?.groupLabel
  const child = childLabel ?? crumb?.childLabel
  if (!group || !child) return null
  return (
    <nav className="text-xs text-gray-400" aria-label="面包屑">
      <span>{group}</span>
      <span className="mx-1.5">/</span>
      <span className="text-gray-600">{child}</span>
    </nav>
  )
}
