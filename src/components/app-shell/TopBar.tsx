"use client"

import * as React from "react"
import { Menu, Bell, User } from "lucide-react"
import { cn } from "@/lib/utils"

interface TopBarProps {
  onMenuClick?: () => void
  className?: string
}

export function TopBar({ onMenuClick, className }: TopBarProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-white px-4 shadow-sm",
        className
      )}
    >
      <div className="flex items-center gap-3">
        {/* Mobile menu toggle */}
        <button
          onClick={onMenuClick}
          className="inline-flex items-center justify-center rounded-md p-2 text-gray-700 hover:bg-gray-100 lg:hidden"
          aria-label="Toggle sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2">
          <h1 className="text-base font-semibold text-gray-900">
            陕西电力交易中心
          </h1>
          <span className="hidden text-sm text-gray-400 sm:inline">|</span>
          <span className="hidden text-sm text-gray-500 sm:inline">
            量化交易风险智能识别与监测预警系统
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          className="rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
          aria-label="Messages"
        >
          <Bell className="h-5 w-5" />
        </button>
        <button
          className="rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
          aria-label="User profile"
        >
          <User className="h-5 w-5" />
        </button>
      </div>
    </header>
  )
}
