import * as React from "react"
import { cn } from "@/lib/utils"

interface FactSummaryProps {
  facts: Record<string, string>
  columns?: 2 | 3 | 4
  className?: string
}

const columnClasses: Record<number, string> = {
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
}

export function FactSummary({ facts, columns = 2, className }: FactSummaryProps) {
  const entries = Object.entries(facts)

  return (
    <div className={cn("grid gap-4", columnClasses[columns], className)}>
      {entries.map(([label, value]) => (
        <div key={label} className="space-y-1">
          <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">
            {label}
          </dt>
          <dd className="text-sm text-gray-900">{value || "—"}</dd>
        </div>
      ))}
    </div>
  )
}
