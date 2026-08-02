import * as React from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { ArrowLeft } from "lucide-react"

interface ContextBackLinkProps {
  /** Destination path */
  href: string
  /** Source label for display, e.g., "监测结果列表" */
  source?: string
  /** Display text override — defaults to "返回{source}" */
  label?: string
  className?: string
}

export function ContextBackLink({
  href,
  source,
  label,
  className,
}: ContextBackLinkProps) {
  const displayText = label ?? (source ? `返回${source}` : "返回")

  return (
    <Link
      href={href}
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
