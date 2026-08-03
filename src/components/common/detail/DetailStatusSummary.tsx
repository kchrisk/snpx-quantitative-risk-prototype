import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export interface DetailStatusItem {
  label: string
  value: string
  /** 状态标签样式覆盖（默认灰底） */
  tone?: 'green' | 'yellow' | 'red' | 'orange' | 'purple' | 'blue' | 'gray'
}

const TONES: Record<NonNullable<DetailStatusItem['tone']>, string> = {
  green: 'bg-green-100 text-green-800',
  yellow: 'bg-yellow-100 text-yellow-800',
  red: 'bg-red-100 text-red-800',
  orange: 'bg-orange-100 text-orange-800',
  purple: 'bg-purple-100 text-purple-800',
  blue: 'bg-blue-100 text-blue-800',
  gray: 'bg-gray-100 text-gray-600',
}

/**
 * 详情页紧凑状态摘要区：以 标签=值 的方式展示若干独立业务状态。
 * 仅负责呈现，状态值与配色由调用方/选择器派生。
 */
export function DetailStatusSummary({ items, className }: { items: DetailStatusItem[]; className?: string }) {
  return (
    <div className={cn('grid gap-3', className)} style={{ gridTemplateColumns: `repeat(${Math.min(items.length, 6)}, minmax(0, 1fr))` }}>
      {items.map(it => (
        <div key={it.label}>
          <div className="text-[10px] text-gray-400">{it.label}</div>
          {it.tone ? (
            <Badge className={cn('mt-1 text-[10px]', TONES[it.tone])}>{it.value}</Badge>
          ) : (
            <div className="mt-1 text-sm font-medium text-gray-800">{it.value}</div>
          )}
        </div>
      ))}
    </div>
  )
}
