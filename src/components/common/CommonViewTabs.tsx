'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { updateParam } from '@/lib/search-params'

export interface CommonViewOption {
  /** 视图唯一值（写入 URL 的 view 参数） */
  value: string
  label: string
  /** 显示在标签上的数量 */
  count?: number
}

interface CommonViewTabsProps {
  basePath: string
  options: CommonViewOption[]
  /** 当前激活的视图值（缺省取第一个选项） */
  value?: string
  /** 写入 URL 的参数名（默认 view） */
  paramKey?: string
  /** 当前查询参数，用于保留其他筛选 */
  searchParams: URLSearchParams
  className?: string
}

/**
 * 常用业务视图页签行：点击写入 URL 参数，刷新后保持；从其他页面带入时自动恢复。
 * 不使用本地 state 保存视图，避免刷新丢失。
 */
export function CommonViewTabs({ basePath, options, value, paramKey = 'view', searchParams, className }: CommonViewTabsProps) {
  const router = useRouter()
  const active = value ?? options[0]?.value ?? ''
  return (
    <div className={cn('flex items-center gap-1.5 flex-wrap', className)}>
      {options.map(opt => {
        const isActive = opt.value === active
        return (
          <button
            key={opt.value}
            onClick={() => {
              router.replace(`${basePath}${updateParam(searchParams, paramKey, opt.value)}`, { scroll: false })
            }}
            className={cn(
              'rounded-full px-3 py-1 text-xs border transition-colors',
              isActive ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50',
            )}
          >
            {opt.label}
            {typeof opt.count === 'number' && (
              <span className={cn('ml-1', isActive ? 'text-blue-100' : 'text-gray-400')}>{opt.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}
