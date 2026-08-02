"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

interface SectionLink {
  label: string
  targetId: string
}

interface PageSectionNavProps {
  sections: SectionLink[]
  className?: string
}

export function PageSectionNav({ sections, className }: PageSectionNavProps) {
  const handleClick = (targetId: string) => {
    const el = document.getElementById(targetId)
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }

  return (
    <nav className={cn("flex flex-wrap gap-2", className)}>
      {sections.map((section) => (
        <button
          key={section.targetId}
          onClick={() => handleClick(section.targetId)}
          className="inline-flex items-center rounded-md px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors"
        >
          {section.label}
        </button>
      ))}
    </nav>
  )
}
