"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Sheet, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"

interface DetailDrawerProps {
  open: boolean
  onClose: () => void
  /** Drawer title */
  title: string
  /** Optional drawer description */
  description?: string
  /** Content inside the drawer */
  children: React.ReactNode
  /** Side of the screen to open from */
  side?: "left" | "right"
  /** Width class override — defaults to w-[560px] */
  widthClass?: string
  className?: string
}

export function DetailDrawer({
  open,
  onClose,
  title,
  description,
  children,
  side = "right",
  widthClass,
  className,
}: DetailDrawerProps) {
  const width = widthClass ?? "w-[560px] max-w-[90vw]"

  return (
    <Sheet open={open} onClose={onClose} side={side}>
      <div className={cn("flex flex-col h-full", className)}>
        <SheetHeader className="mb-4">
          <SheetTitle>{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </Sheet>
  )
}
