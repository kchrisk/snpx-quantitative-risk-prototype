import * as React from "react"
import { cn } from "@/lib/utils"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table"
import { CheckCircle2, XCircle, AlertTriangle } from "lucide-react"

interface RuleCheckRow {
  /** 判断内容 */
  item: string
  /** 规则要求 (formal) or 试算参数 (trial) */
  requirement: string
  /** 本次实际情况 */
  actual: string
  /** 核对结果: pass | fail | partial */
  result: "pass" | "fail" | "partial"
  /** Optional result detail text */
  resultText?: string
}

interface RuleCheckTableProps {
  rows: RuleCheckRow[]
  mode?: "formal" | "trial"
  className?: string
}

const resultConfig: Record<
  string,
  { icon: React.ElementType; textClass: string }
> = {
  pass: { icon: CheckCircle2, textClass: "text-green-600" },
  fail: { icon: XCircle, textClass: "text-red-600" },
  partial: { icon: AlertTriangle, textClass: "text-yellow-600" },
}

export function RuleCheckTable({
  rows,
  mode = "formal",
  className,
}: RuleCheckTableProps) {
  const requirementHeader = mode === "formal" ? "规则要求" : "试算参数"
  const resultHeader = mode === "formal" ? "核对结果" : "试算结果"

  return (
    <div className={cn("rounded-md border bg-white", className)}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[160px]">判断内容</TableHead>
            <TableHead className="w-[200px]">{requirementHeader}</TableHead>
            <TableHead>本次实际情况</TableHead>
            <TableHead className="w-[100px]">{resultHeader}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, index) => {
            const config = resultConfig[row.result]
            const ResultIcon = config.icon
            return (
              <TableRow key={index}>
                <TableCell className="font-medium">{row.item}</TableCell>
                <TableCell className="text-sm text-gray-600">
                  {row.requirement}
                </TableCell>
                <TableCell className="text-sm">{row.actual}</TableCell>
                <TableCell>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-xs font-medium",
                      config.textClass
                    )}
                  >
                    <ResultIcon className="h-3.5 w-3.5" />
                    {row.resultText ??
                      (row.result === "pass"
                        ? "通过"
                        : row.result === "fail"
                          ? "不通过"
                          : "部分通过")}
                  </span>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
