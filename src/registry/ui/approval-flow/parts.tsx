import { Check, Clock, CornerUpLeft, Send, Undo2, X } from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import { initials } from "@/registry/ui/member-picker/org"

import type { ApprovalLabels } from "./config"
import type { ApprovalNode, ApprovalNodeStatus, ApprovalPerson } from "./types"

/** 状态同时有图标和文字，颜色只是辅助 */
const TONES: Record<ApprovalNodeStatus, string> = {
  waiting: "text-muted-foreground",
  pending: "text-primary",
  approved:
    "text-[color-mix(in_oklab,var(--flow-green)_75%,var(--foreground))]",
  rejected: "text-destructive",
  returned:
    "text-[color-mix(in_oklab,var(--flow-amber)_65%,var(--foreground))]",
  withdrawn: "text-muted-foreground",
}

function NodeMarker({
  node,
  status,
}: {
  node: ApprovalNode
  status: ApprovalNodeStatus
}) {
  const Icon =
    node.kind === "copy"
      ? Send
      : {
          waiting: null,
          pending: Clock,
          approved: Check,
          rejected: X,
          returned: CornerUpLeft,
          withdrawn: Undo2,
        }[status]
  return (
    <span
      aria-hidden="true"
      data-slot="approval-flow-marker"
      className={cn(
        "relative z-10 flex size-7 items-center justify-center rounded-full border bg-background",
        TONES[status],
        status === "waiting"
          ? "border-dashed border-edge"
          : "border-current/40",
        status === "pending" && "ring-4 ring-primary/10",
      )}
    >
      {Icon ? (
        <Icon className="size-3.5" />
      ) : (
        <span className="size-1.5 rounded-full bg-current opacity-50" />
      )}
    </span>
  )
}

function personText(
  person: ApprovalPerson,
  node: ApprovalNode,
  labels: ApprovalLabels,
) {
  if (node.kind === "start")
    return person.status === "pending" ? labels.resubmit : labels.submitted
  if (node.kind === "withdraw") return labels.nodeStatus.withdrawn
  // 抄送的状态整个节点只说一次
  if (node.kind === "copy") return ""
  if (person.status === "transferred" && person.target)
    return labels.transferredTo(person.target)
  if (person.status === "returned" && person.target)
    return labels.returnedTo(person.target)
  return labels.personStatus[person.status ?? "waiting"]
}

function Person({
  person,
  node,
  you,
  labels,
}: {
  person: ApprovalPerson
  node: ApprovalNode
  you: boolean
  labels: ApprovalLabels
}) {
  const status = person.status ?? "waiting"
  const tone =
    node.kind === "start" || node.kind === "withdraw"
      ? "text-muted-foreground"
      : status === "transferred" || status === "skipped"
        ? TONES.waiting
        : TONES[status]
  const text = personText(person, node, labels)
  return (
    <li data-slot="approval-flow-person" data-status={status}>
      <div className="flex min-h-7 flex-wrap items-center gap-x-2 text-sm">
        <Avatar size="sm" aria-hidden="true">
          {person.avatar && <AvatarImage src={person.avatar} alt="" />}
          <AvatarFallback className="bg-primary/10 text-[10px]! leading-none font-medium text-foreground">
            {initials(person.name)}
          </AvatarFallback>
        </Avatar>
        <span className="flex min-w-0 flex-1 items-center gap-1.5">
          <span
            className={cn(
              "max-w-full shrink-0 truncate",
              status === "skipped" && "text-muted-foreground",
            )}
          >
            {person.name}
          </span>
          {you && (
            <span className="shrink-0 rounded-sm bg-muted px-1 text-[10px] leading-4 text-muted-foreground">
              {labels.you}
            </span>
          )}
          {(person.addedBy || person.title) && (
            <span className="min-w-0 truncate text-xs text-muted-foreground">
              {person.addedBy ? labels.addedBy(person.addedBy) : person.title}
            </span>
          )}
        </span>
        {text && (
          <span className={cn("text-xs whitespace-nowrap", tone)}>{text}</span>
        )}
        {person.time && (
          // 窄容器放不下，时间换到姓名下面
          <span className="font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums @max-xs/approval-flow:w-full @max-xs/approval-flow:pl-8">
            {person.time}
          </span>
        )}
      </div>
      {person.comment && (
        <p
          data-slot="approval-flow-comment"
          className="mt-1 mb-1.5 ml-8 w-fit max-w-full rounded-md bg-muted/60 px-2.5 py-1.5 text-[13px] leading-5 wrap-break-word whitespace-pre-line"
        >
          {person.comment}
        </p>
      )}
    </li>
  )
}

export { NodeMarker, Person, TONES }
