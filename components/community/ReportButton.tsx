"use client"

import { useState } from "react"
import { Flag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ReportModal } from "./ReportModal"

interface ReportButtonProps {
  content_type: 'thread' | 'thread_comment' | 'blog' | 'tutorial'
  content_id: string
  variant?: "default" | "outline" | "ghost" | "link"
  size?: "default" | "sm" | "lg" | "icon"
  className?: string
}

export function ReportButton({
  content_type,
  content_id,
  variant = "outline",
  size = "sm",
  className = "",
}: ReportButtonProps) {
  const [open, setOpen] = useState(false)

  return (
    <ReportModal
      open={open}
      onOpenChange={setOpen}
      content_type={content_type}
      content_id={content_id}
      trigger={
        <Button
          variant={variant}
          size={size}
          className={`text-red-600 hover:text-red-700 hover:bg-red-50 ${className}`}
          onClick={() => setOpen(true)}
        >
          <Flag className="w-4 h-4 mr-2" />
          Report
        </Button>
      }
    />
  )
}

