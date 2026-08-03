import * as React from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

export type StatusTone = 'default' | 'ok' | 'warning' | 'danger' | 'info' | 'purple'

interface StatusBannerProps {
  text: string
  tone?: StatusTone
  href?: string
  linkText?: string
  className?: string
  children?: React.ReactNode
}

const TONES: Record<StatusTone, string> = {
  default: 'bg-gray-50 border-gray-200 text-gray-700',
  ok: 'bg-green-50 border-green-200 text-green-800',
  warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
  danger: 'bg-red-50 border-red-200 text-red-800',
  info: 'bg-blue-50 border-blue-200 text-blue-800',
  purple: 'bg-purple-50 border-purple-200 text-purple-800',
}

/** 页面顶部单条状态提示：只展示当前最重要的一条事实，不做多横幅堆叠 */
export function StatusBanner({ text, tone = 'info', href, linkText, className, children }: StatusBannerProps) {
  return (
    <div className={cn('rounded-lg border px-4 py-2.5 text-sm flex items-center gap-2', TONES[tone], className)}>
      <span className="flex-1">{text}</span>
      {children}
      {href && linkText && (
        <Link href={href} className="underline ml-auto shrink-0 whitespace-nowrap">
          {linkText} →
        </Link>
      )}
    </div>
  )
}
