import * as React from 'react'
import Link from 'next/link'
import { X } from 'lucide-react'

interface SourceContextNoticeProps {
  /** 来源上下文说明，如“当前展示 R2-S10 场景的正式监测结果” */
  text: string
  /** 可选：来源对象名称（场景/主体等）与链接 */
  linkLabel?: string
  linkHref?: string
  /** 清除按钮调用（传回调则渲染清除按钮） */
  onClear?: () => void
  className?: string
}

/** 来源上下文提示：从其他页面带入筛选时在页面顶部说明当前查询来源 */
export function SourceContextNotice({ text, linkLabel, linkHref, onClear, className }: SourceContextNoticeProps) {
  return (
    <div className={`bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5 text-sm text-blue-800 flex items-center gap-2 ${className ?? ''}`}>
      <span>
        {text}
        {linkLabel && linkHref && (
          <Link href={linkHref} className="font-medium underline ml-1">
            {linkLabel}
          </Link>
        )}
      </span>
      {onClear && (
        <button onClick={onClear} className="ml-auto inline-flex items-center gap-1 text-xs text-blue-600 hover:underline shrink-0">
          <X className="h-3 w-3" /> 清除来源筛选
        </button>
      )}
    </div>
  )
}
