import * as React from "react"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { TrendingUp, TrendingDown } from "lucide-react"

interface MetricCardProps {
  label: string
  value: string | number
  subtitle?: string
  onClick?: () => void
  variant?: "normal" | "warning" | "danger"
  change?: {
    value: string
    direction: "up" | "down"
  }
  className?: string
}

const variantStyles: Record<string, string> = {
  normal: "border-l-4 border-l-blue-500",
  warning: "border-l-4 border-l-yellow-500",
  danger: "border-l-4 border-l-red-500",
}

export function MetricCard({
  label,
  value,
  subtitle,
  onClick,
  variant = "normal",
  change,
  className,
}: MetricCardProps) {
  return (
    <Card
      className={cn(
        "transition-shadow hover:shadow-md",
        variantStyles[variant],
        onClick && "cursor-pointer",
        className
      )}
      onClick={onClick}
    >
      <CardContent className="p-4">
        <p className="text-sm font-medium text-gray-500">{label}</p>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-gray-900">{value}</span>
          {change && (
            <span
              className={cn(
                "inline-flex items-center text-xs font-medium",
                change.direction === "up" ? "text-red-600" : "text-green-600"
              )}
            >
              {change.direction === "up" ? (
                <TrendingUp className="mr-0.5 h-3 w-3" />
              ) : (
                <TrendingDown className="mr-0.5 h-3 w-3" />
              )}
              {change.value}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="mt-1 text-xs text-gray-400">{subtitle}</p>
        )}
      </CardContent>
    </Card>
  )
}
