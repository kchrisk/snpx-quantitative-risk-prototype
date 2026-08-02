import * as React from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { AlertCircle, Info, ExternalLink } from "lucide-react"

type BannerType = "normal" | "affected" | "unmonitorable"

const typeStyles: Record<
  BannerType,
  { bg: string; border: string; text: string; icon: React.ElementType }
> = {
  normal: {
    bg: "bg-blue-50",
    border: "border-blue-200",
    text: "text-blue-800",
    icon: Info,
  },
  affected: {
    bg: "bg-yellow-50",
    border: "border-yellow-200",
    text: "text-yellow-800",
    icon: AlertCircle,
  },
  unmonitorable: {
    bg: "bg-red-50",
    border: "border-red-200",
    text: "text-red-800",
    icon: AlertCircle,
  },
}

interface DataImpactBannerProps {
  type: BannerType
  message: string
  linkTo?: string
  className?: string
}

export function DataImpactBanner({
  type,
  message,
  linkTo,
  className,
}: DataImpactBannerProps) {
  const style = typeStyles[type]
  const IconComponent = style.icon

  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-md border px-4 py-3 text-sm",
        style.bg,
        style.border,
        style.text,
        className
      )}
    >
      <IconComponent className="mt-0.5 h-4 w-4 flex-shrink-0" />
      <span className="flex-1">{message}</span>
      {linkTo && (
        <Link
          href={linkTo}
          className="inline-flex items-center gap-1 flex-shrink-0 font-medium underline hover:opacity-80"
        >
          查看详情
          <ExternalLink className="h-3 w-3" />
        </Link>
      )}
    </div>
  )
}
