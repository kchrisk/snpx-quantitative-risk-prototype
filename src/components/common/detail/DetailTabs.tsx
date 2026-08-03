'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

export interface DetailTabItem {
  key: string
  label: string
}

/**
 * 详情页工作区页签外壳：只承担“当前页签高亮 + 切换”职责。
 * 当前页签由 URL 或父级状态决定，页面业务结构保持独立。
 */
export function DetailTabs({
  tabs,
  active,
  onChange,
  className,
}: {
  tabs: DetailTabItem[]
  active: string
  onChange: (key: string) => void
  className?: string
}) {
  return (
    <div className={cn('flex gap-0 border-b overflow-x-auto', className)}>
      {tabs.map(t => (
        <button
          key={t.key}
          type="button"
          onClick={() => onChange(t.key)}
          className={cn(
            'px-4 py-2 text-sm border-b-2 whitespace-nowrap transition-colors',
            active === t.key ? 'border-blue-600 text-blue-600 font-medium' : 'border-transparent text-gray-500 hover:text-gray-800',
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}
