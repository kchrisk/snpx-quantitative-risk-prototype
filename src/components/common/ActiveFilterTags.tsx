'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { X } from 'lucide-react'
import { updateParam } from '@/lib/search-params'

export interface ActiveFilterTag {
  /** 对应 URL 参数名 */
  key: string
  /** 展示标签，如 场景：R2-S10 */
  label: string
  /** 点击清除后写入该参数的值（通常为空） */
  clearValue?: string
}

interface ActiveFilterTagsProps {
  basePath: string
  tags: ActiveFilterTag[]
  searchParams: URLSearchParams
  /** 是否显示“清除全部” */
  showClearAll?: boolean
}

/**
 * 已选条件标签：单项可关闭，支持清除全部。
 * 状态以 URL 参数为准，不使用本地 state。
 */
export function ActiveFilterTags({ basePath, tags, searchParams, showClearAll = true }: ActiveFilterTagsProps) {
  const router = useRouter()
  if (tags.length === 0) return null

  const clearOne = (key: string) => {
    router.replace(`${basePath}${updateParam(searchParams, key, null)}`, { scroll: false })
  }
  const clearAll = () => {
    const next = new URLSearchParams(searchParams)
    for (const t of tags) next.delete(t.key)
    const s = next.toString()
    router.replace(`${basePath}${s ? `?${s}` : ''}`, { scroll: false })
  }

  return (
    <div className="flex items-center gap-1.5 flex-wrap text-xs">
      <span className="text-gray-500">已选：</span>
      {tags.map(t => (
        <span key={t.key} className="inline-flex items-center gap-1 bg-blue-50 border border-blue-200 text-blue-800 rounded px-2 py-0.5">
          {t.label}
          <button onClick={() => clearOne(t.key)} aria-label={`清除${t.label}`} className="hover:text-blue-500">
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      {showClearAll && tags.length > 1 && (
        <button onClick={clearAll} className="text-blue-600 hover:underline">
          清除全部
        </button>
      )}
    </div>
  )
}
