import * as React from "react"
import { cn } from "@/lib/utils"
import { CheckCircle2, Circle, Clock } from "lucide-react"

interface ProcessStep {
  label: string
  status: "completed" | "current" | "future"
}

interface ProcessStepperProps {
  steps: ProcessStep[]
  currentStep?: number
  className?: string
}

const defaultSteps: ProcessStep[] = [
  { label: "线索形成", status: "completed" },
  { label: "事实核实", status: "completed" },
  { label: "异常行为认定", status: "current" },
  { label: "分类处置", status: "future" },
  { label: "办结归档", status: "future" },
]

export function ProcessStepper({
  steps = defaultSteps,
  className,
}: ProcessStepperProps) {
  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-center justify-between">
        {steps.map((step, index) => (
          <React.Fragment key={step.label}>
            {/* Step */}
            <div className="flex flex-col items-center gap-1">
              {/* Icon */}
              {step.status === "completed" ? (
                <CheckCircle2 className="h-5 w-5 text-green-600" />
              ) : step.status === "current" ? (
                <Clock className="h-5 w-5 text-blue-600" />
              ) : (
                <Circle className="h-5 w-5 text-gray-300" />
              )}
              {/* Label */}
              <span
                className={cn(
                  "text-xs text-center whitespace-nowrap",
                  step.status === "completed" && "text-green-700 font-medium",
                  step.status === "current" && "text-blue-700 font-semibold",
                  step.status === "future" && "text-gray-400"
                )}
              >
                {step.label}
              </span>
            </div>

            {/* Connector line */}
            {index < steps.length - 1 && (
              <div
                className={cn(
                  "flex-1 h-px mx-2 mt-[-12px]",
                  step.status === "completed" ? "bg-green-400" : "bg-gray-200"
                )}
              />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  )
}
