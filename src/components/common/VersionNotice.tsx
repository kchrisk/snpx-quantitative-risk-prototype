import * as React from "react"
import { cn } from "@/lib/utils"
import { Info, AlertTriangle, RotateCcw } from "lucide-react"

type VersionNoticeType = "info" | "correction" | "update"

interface VersionInfo {
  label: string
  value: string
}

interface VersionNoticeProps {
  /** Notice type: info (basic version info), correction (accounting correction), update (new version available) */
  type?: VersionNoticeType
  /** Version details to display */
  details: VersionInfo[]
  /** Optional warning message */
  message?: string
  className?: string
}

const typeStyles: Record<
  VersionNoticeType,
  { bg: string; text: string; icon: React.ElementType }
> = {
  info: {
    bg: "bg-gray-50 border-gray-200",
    text: "text-gray-600",
    icon: Info,
  },
  correction: {
    bg: "bg-yellow-50 border-yellow-200",
    text: "text-yellow-800",
    icon: AlertTriangle,
  },
  update: {
    bg: "bg-blue-50 border-blue-200",
    text: "text-blue-800",
    icon: RotateCcw,
  },
}

export function VersionNotice({
  type = "info",
  details,
  message,
  className,
}: VersionNoticeProps) {
  const style = typeStyles[type]
  const IconComponent = style.icon

  return (
    <div
      className={cn(
        "rounded-md border px-4 py-3 text-sm",
        style.bg,
        style.text,
        className
      )}
    >
      <div className="flex items-start gap-2">
        <IconComponent className="mt-0.5 h-4 w-4 flex-shrink-0" />
        <div className="space-y-1">
          {message && <p className="font-medium">{message}</p>}
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {details.map((d) => (
              <span key={d.label}>
                <span className="font-medium">{d.label}:</span> {d.value}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
