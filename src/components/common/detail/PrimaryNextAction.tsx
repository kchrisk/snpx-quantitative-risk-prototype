import * as React from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

/**
 * 详情页唯一主要操作：最高视觉权重。
 * 一页只应出现一个主要操作；其余操作使用次级样式或进入工作区。
 * tone 由业务状态决定，页面不重复散落配色判断。
 */
export function PrimaryNextAction({
  label,
  href,
  onClick,
  tone = 'blue',
  className,
}: {
  label: string
  href?: string
  onClick?: () => void
  tone?: 'blue' | 'orange' | 'purple' | 'red' | 'yellow' | 'gray'
  className?: string
}) {
  const cls = cn(
    'inline-flex items-center gap-1 px-4 py-2 rounded text-sm font-medium text-white hover:opacity-90 transition-opacity',
    tone === 'blue' && 'bg-blue-600',
    tone === 'orange' && 'bg-orange-600',
    tone === 'purple' && 'bg-purple-600',
    tone === 'red' && 'bg-red-600',
    tone === 'yellow' && 'bg-yellow-600',
    tone === 'gray' && 'bg-gray-600',
    className,
  )
  if (href) {
    return (
      <Link href={href} className={cls}>
        {label}
      </Link>
    )
  }
  return (
    <button type="button" onClick={onClick} className={cls}>
      {label}
    </button>
  )
}
