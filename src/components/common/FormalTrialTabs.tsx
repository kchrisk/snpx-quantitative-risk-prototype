"use client"

import * as React from "react"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

type TabMode = "formal" | "trial"

interface FormalTrialTabsProps {
  defaultMode?: TabMode
  onModeChange?: (mode: TabMode) => void
  formalContent: React.ReactNode
  trialContent: React.ReactNode
  className?: string
}

const formalNote = "当前展示已生效规则和已批准识别方法形成的正式风险监测结果。"
const trialNote =
  "以下内容依据待核准规则或试算参数形成，仅用于业务评审，不生成正式异常行为线索。"

export function FormalTrialTabs({
  defaultMode = "formal",
  onModeChange,
  formalContent,
  trialContent,
  className,
}: FormalTrialTabsProps) {
  const [mode, setMode] = React.useState<TabMode>(defaultMode)

  const handleModeChange = (newMode: TabMode) => {
    setMode(newMode)
    onModeChange?.(newMode)
  }

  return (
    <div className={cn("space-y-3", className)}>
      <Tabs>
        <TabsList>
          <TabsTrigger
            active={mode === "formal"}
            onClick={() => handleModeChange("formal")}
          >
            正式结果
          </TabsTrigger>
          <TabsTrigger
            active={mode === "trial"}
            onClick={() => handleModeChange("trial")}
          >
            试算结果
          </TabsTrigger>
        </TabsList>

        {/* Note banner */}
        <div
          className={cn(
            "mt-2 rounded-md px-3 py-2 text-xs",
            mode === "formal"
              ? "bg-blue-50 text-blue-700"
              : "bg-yellow-50 text-yellow-700"
          )}
        >
          {mode === "formal" ? formalNote : trialNote}
        </div>

        <TabsContent active={mode === "formal"}>
          {formalContent}
        </TabsContent>
        <TabsContent active={mode === "trial"}>
          {trialContent}
        </TabsContent>
      </Tabs>
    </div>
  )
}
