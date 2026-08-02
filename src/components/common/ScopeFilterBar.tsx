"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Select } from "@/components/ui/select"
import { Calendar, Filter } from "lucide-react"

interface FilterOption {
  value: string
  label: string
}

interface FilterGroup {
  label: string
  key: string
  options: FilterOption[]
  value: string
}

interface ScopeFilterBarProps {
  filters?: FilterGroup[]
  onFilterChange?: (key: string, value: string) => void
  className?: string
}

const defaultTimeRangeOptions: FilterOption[] = [
  { value: "today", label: "今日" },
  { value: "yesterday", label: "昨日" },
  { value: "last7days", label: "近7天" },
  { value: "last30days", label: "近30天" },
  { value: "thisMonth", label: "本月" },
  { value: "lastMonth", label: "上月" },
  { value: "custom", label: "自定义" },
]

export function ScopeFilterBar({
  filters,
  onFilterChange,
  className,
}: ScopeFilterBarProps) {
  const [timeRange, setTimeRange] = React.useState("last30days")

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-3 rounded-lg border bg-white px-4 py-3",
        className
      )}
    >
      {/* Time range */}
      <div className="flex items-center gap-2">
        <Calendar className="h-4 w-4 text-gray-400" />
        <Select
          options={defaultTimeRangeOptions}
          value={timeRange}
          onChange={(e) => {
            setTimeRange(e.target.value)
            onFilterChange?.("timeRange", e.target.value)
          }}
          className="h-8 w-32 text-xs"
        />
      </div>

      {/* Separator */}
      {filters && filters.length > 0 && (
        <span className="h-5 w-px bg-gray-200" />
      )}

      {/* Custom filters */}
      {filters?.map((filter) => (
        <div key={filter.key} className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-gray-400" />
          <label className="text-xs text-gray-500">{filter.label}</label>
          <Select
            options={filter.options}
            value={filter.value}
            onChange={(e) => onFilterChange?.(filter.key, e.target.value)}
            className="h-8 w-36 text-xs"
          />
        </div>
      ))}
    </div>
  )
}

export { type FilterOption, type FilterGroup }
