import * as React from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { ArrowLeft } from "lucide-react"
import { buildListQuery, type ListParams } from "@/lib/search-params"

interface ContextBackLinkProps {
  /** 返回目标路径，如 /scenarios 或 /monitoring-results */
  href: string
  /** 来源标签，例如 "风险监测场景列表" */
  source?: string
  /** 显示文本覆盖——默认为 "返回{source}" */
  label?: string
  /** 保留的来源上下文查询参数（解析后的筛选状态） */
  backParams?: Partial<ListParams>
  /** 附加查询字符串（与 backParams 合并，优先于此） */
  query?: string
  className?: string
}

/**
 * 统一的返回上下文链接：从详情返回列表时保留原筛选上下文，
 * 不依赖浏览器后退按钮。
 */
export function ContextBackLink({
  href,
  source,
  label,
  backParams,
  query,
  className,
}: ContextBackLinkProps) {
  const displayText = label ?? (source ? `返回${source}` : "返回")

  let hrefWithQuery = href
  const queryFromParams = buildListQuery(backParams ?? {}).replace(/^\?/, "")
  const combined = [queryFromParams, query ?? ""]
    .filter(Boolean)
    .join("&")
  if (combined) hrefWithQuery = `${href}?${combined}`

  return (
    <Link
      href={hrefWithQuery}
      className={cn(
        "inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 transition-colors",
        className
      )}
    >
      <ArrowLeft className="h-4 w-4" />
      <span>{displayText}</span>
    </Link>
  )
}
