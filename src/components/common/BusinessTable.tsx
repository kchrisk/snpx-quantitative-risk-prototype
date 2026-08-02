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

interface BusinessTableProps extends React.HTMLAttributes<HTMLTableElement> {
  children: React.ReactNode
}

export function BusinessTable({ children, className, ...props }: BusinessTableProps) {
  return (
    <div className="rounded-md border bg-white">
      <Table className={className} {...props}>
        {children}
      </Table>
    </div>
  )
}

// Re-export all table sub-components for convenience
export { TableHeader, TableBody, TableRow, TableHead, TableCell }
