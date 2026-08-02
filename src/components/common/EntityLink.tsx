import * as React from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { Building2 } from "lucide-react"

interface EntityLinkProps {
  /** Market entity name */
  name: string
  /** Entity ID for generating detail link */
  entityId: string
  /** Optional URL override — defaults to /market-entities/[entityId] */
  href?: string
  className?: string
}

export function EntityLink({ name, entityId, href, className }: EntityLinkProps) {
  const targetHref = href ?? `/market-entities/${entityId}`

  return (
    <Link
      href={targetHref}
      className={cn(
        "inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline",
        className
      )}
    >
      <Building2 className="h-3.5 w-3.5" />
      <span>{name}</span>
    </Link>
  )
}
