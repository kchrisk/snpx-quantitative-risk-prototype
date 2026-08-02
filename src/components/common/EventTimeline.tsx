import * as React from "react"
import { cn } from "@/lib/utils"

interface TimelineEvent {
  time: string
  description: string
  /** Optional status dot color */
  status?: "green" | "yellow" | "red" | "gray"
}

interface EventTimelineProps {
  events: TimelineEvent[]
  className?: string
}

const statusDotColors: Record<string, string> = {
  green: "bg-green-500",
  yellow: "bg-yellow-500",
  red: "bg-red-500",
  gray: "bg-gray-300",
}

export function EventTimeline({ events, className }: EventTimelineProps) {
  return (
    <div className={cn("relative ml-3 space-y-4", className)}>
      {/* Vertical line */}
      <div className="absolute left-0 top-1 bottom-1 w-px bg-gray-200" />

      {events.map((event, index) => (
        <div key={index} className="relative flex items-start gap-4 pl-6">
          {/* Dot */}
          <span
            className={cn(
              "absolute left-0 top-1.5 h-2.5 w-2.5 -translate-x-1/2 rounded-full border-2 border-white",
              statusDotColors[event.status ?? "gray"]
            )}
          />

          <div className="flex flex-col min-w-0">
            <time className="text-xs text-gray-400">{event.time}</time>
            <p className="text-sm text-gray-700">{event.description}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
