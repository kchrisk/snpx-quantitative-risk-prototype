import * as React from "react"
import { cn } from "@/lib/utils"
import { FileText, Image, FileSpreadsheet, File } from "lucide-react"

interface EvidenceItem {
  /** 证据类别 */
  category: string
  /** 证据数量 */
  count: number
  /** Optional status */
  status?: "confirmed" | "pending" | "disputed"
  /** Optional description */
  description?: string
}

interface EvidenceListProps {
  items: EvidenceItem[]
  className?: string
}

const categoryIcons: Record<string, React.ElementType> = {
  "合同": FileText,
  "交易记录": FileSpreadsheet,
  "截图": Image,
  "报表": FileSpreadsheet,
  "照片": Image,
  "文件": FileText,
}

const statusConfig: Record<string, { bg: string; text: string; label: string }> = {
  confirmed: { bg: "bg-green-100", text: "text-green-700", label: "已确认" },
  pending: { bg: "bg-yellow-100", text: "text-yellow-700", label: "待核实" },
  disputed: { bg: "bg-red-100", text: "text-red-700", label: "存疑" },
}

export function EvidenceList({ items, className }: EvidenceListProps) {
  return (
    <ul className={cn("divide-y divide-gray-100 rounded-md border bg-white", className)}>
      {items.map((item, index) => {
        const Icon = categoryIcons[item.category] ?? File
        const status = item.status ? statusConfig[item.status] : null

        return (
          <li
            key={index}
            className="flex items-center justify-between px-4 py-3"
          >
            <div className="flex items-center gap-2">
              <Icon className="h-4 w-4 flex-shrink-0 text-gray-400" />
              <span className="text-sm font-medium text-gray-900">
                {item.category}
              </span>
              {item.description && (
                <span className="text-xs text-gray-400">
                  ({item.description})
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">{item.count} 项</span>
              {status && (
                <span
                  className={cn(
                    "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
                    status.bg,
                    status.text
                  )}
                >
                  {status.label}
                </span>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
