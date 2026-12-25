import type * as React from "react"
import { Building2, Check, Loader2, Minus } from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"

import { initials, type CheckState } from "./org"
import type { MemberPickerMember } from "./types"

/** 头像是装饰：姓名总会显示在旁边，不再让读屏念一遍 */
function MemberFace({
  member,
  className,
}: {
  member: Pick<MemberPickerMember, "name" | "avatar">
  className?: string
}) {
  return (
    <Avatar
      aria-hidden="true"
      data-slot="member-picker-avatar"
      size="sm"
      className={className}
    >
      {member.avatar && <AvatarImage src={member.avatar} alt="" />}
      <AvatarFallback className="bg-primary/10 text-[10px]! leading-none font-medium text-foreground">
        {initials(member.name)}
      </AvatarFallback>
    </Avatar>
  )
}

function DepartmentIcon({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-slot="member-picker-department-icon"
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground",
        className,
      )}
    >
      <Building2 className="size-3.5" />
    </span>
  )
}

/** 勾选框的外观，语义写在外层按钮上 */
function CheckMark({
  state,
  round,
  className,
}: {
  state: CheckState
  round?: boolean
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      data-slot="member-picker-check"
      data-checked={state !== false || undefined}
      className={cn(
        "flex size-4 shrink-0 items-center justify-center border border-input bg-background text-primary-foreground data-checked:border-primary data-checked:bg-primary",
        round ? "rounded-full" : "rounded-[4px]",
        className,
      )}
    >
      {state === "mixed" ? (
        <Minus className="size-3" strokeWidth={3} />
      ) : (
        state && <Check className="size-3" strokeWidth={3} />
      )}
    </span>
  )
}

function Highlight({
  text,
  range,
}: {
  text: string
  range?: [number, number]
}) {
  if (!range) return text
  return (
    <>
      {text.slice(0, range[0])}
      <mark className="rounded-xs bg-primary/15 text-foreground">
        {text.slice(...range)}
      </mark>
      {text.slice(range[1])}
    </>
  )
}

/** 加载中、失败、无结果的占位 */
function Notice({
  loading,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & { loading?: boolean }) {
  return (
    <div
      data-slot="member-picker-notice"
      className={cn(
        "flex h-full min-h-32 flex-col items-center justify-center gap-3 p-4 text-center text-sm text-muted-foreground",
        className,
      )}
      {...props}
    >
      {loading && (
        <Loader2
          aria-hidden="true"
          className="size-4 motion-safe:animate-spin"
        />
      )}
      {children}
    </div>
  )
}

export { CheckMark, DepartmentIcon, Highlight, MemberFace, Notice }
