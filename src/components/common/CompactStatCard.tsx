import * as React from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

interface CompactStatCardProps {
  label: string
  value: string
  subtitle?: string
  /** 下钻目标；不提供则不渲染为可点击 */
  href?: string
  query?: string
  tone?: 'default' | 'orange' | 'yellow' | 'red' | 'purple' | 'green'
  className?: string
}

const TONES: Record<string, string> = {
  default: 'text-gray-900',
  orange: 'text-orange-700',
  yellow: 'text-yellow-700',
  red: 'text-red-700',
  purple: 'text-purple-700',
  green: 'text-green-700',
}

/** 紧凑统计卡：展示一个核心数字与一行小字，可整体下钻 */
export function CompactStatCard({ label, value, subtitle, href, query, tone = 'default', className }: CompactStatCardProps) {
  const inner = (
    <>
      <div className="text-xs text-gray-500">{label}</div>
      <div className={cn('text-2xl font-bold mt-1', TONES[tone])}>{value}</div>
      {subtitle && <div className="text-[10px] text-gray-400 mt-1 leading-snug">{subtitle}</div>}
    </>
  )
  const cls = cn('bg-white rounded-lg border border-gray-200 p-4', href && 'hover:shadow-sm transition-shadow block', className)
  if (href) {
    return (
      <Link href={href + (query ?? '')} className={cls}>
        {inner}
      </Link>
    )
  }
  return <div className={cls}>{inner}</div>
}
