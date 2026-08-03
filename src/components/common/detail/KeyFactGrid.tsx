import * as React from 'react'
import { cn } from '@/lib/utils'

export interface KeyFact {
  label: string
  value: string
  /** 该事实是否受数据问题影响（可选） */
  affected?: boolean
}

/**
 * 核心事实摘要网格：帮助快速理解业务对象，不做字段平铺。
 * 每页建议 3—6 项，详细内容进入下方工作区。
 */
export function KeyFactGrid({ facts, className }: { facts: KeyFact[]; className?: string }) {
  return (
    <div className={cn('grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3', className)}>
      {facts.map(f => (
        <div key={f.label} className="bg-gray-50 rounded p-3">
          <div className="text-[10px] text-gray-500">
            {f.label}
            {f.affected && <span className="ml-1 text-orange-600">·数据受影响</span>}
          </div>
          <div className="mt-1 text-sm font-medium text-gray-900">{f.value}</div>
        </div>
      ))}
    </div>
  )
}
