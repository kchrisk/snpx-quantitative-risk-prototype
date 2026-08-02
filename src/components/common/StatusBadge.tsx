import * as React from "react"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"

type StatusColor = "green" | "yellow" | "orange" | "red"

const statusConfig: Record<StatusColor, { bg: string; text: string; dot: string }> = {
  green: {
    bg: "bg-green-100",
    text: "text-green-800",
    dot: "bg-green-500",
  },
  yellow: {
    bg: "bg-yellow-100",
    text: "text-yellow-800",
    dot: "bg-yellow-500",
  },
  orange: {
    bg: "bg-orange-100",
    text: "text-orange-800",
    dot: "bg-orange-500",
  },
  red: {
    bg: "bg-red-100",
    text: "text-red-800",
    dot: "bg-red-500",
  },
}

function statusToColor(status: string): StatusColor {
  const s = status.toLowerCase()
  // green: 正常/按期/完成
  if (["正常", "按期", "完成", "已办结", "已归档", "正常监测"].some((k) => s.includes(k))) {
    return "green"
  }
  // red: 超期/不可监测/严重/异常
  if (["超期", "不可监测", "严重", "异常", "高风险"].some((k) => s.includes(k))) {
    return "red"
  }
  // orange: 优先级/受影响/关注
  if (["优先级", "受影响", "警告", "中风险"].some((k) => s.includes(k))) {
    return "orange"
  }
  // yellow: 临期/关注/待核查
  if (["临期", "关注", "待核查", "低风险", "试算"].some((k) => s.includes(k))) {
    return "yellow"
  }
  return "green"
}

interface StatusBadgeProps {
  status: string
  label?: string
  className?: string
  /**
   * Label style: "dot+text" (default) or "badge"
   */
  variant?: "dot" | "badge"
}

export function StatusBadge({ status, label, className, variant = "badge" }: StatusBadgeProps) {
  const displayLabel = label ?? status
  const color = statusToColor(status)
  const config = statusConfig[color]

  if (variant === "dot") {
    return (
      <span className={cn("inline-flex items-center gap-1.5", className)}>
        <span className={cn("inline-block h-2 w-2 rounded-full", config.dot)} />
        <span className={cn("text-sm font-medium", config.text)}>{displayLabel}</span>
      </span>
    )
  }

  return (
    <Badge
      variant={color}
      className={cn("font-normal", className)}
    >
      {displayLabel}
    </Badge>
  )
}
