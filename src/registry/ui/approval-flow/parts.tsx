import {
  Check,
  CircleDashed,
  Clock,
  CornerUpLeft,
  Undo2,
  X,
  type LucideIcon,
} from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import { initials } from "@/registry/ui/member-picker/org"

import type { ApprovalLabels } from "./config"
import type {
  ApprovalNode,
  ApprovalNodeStatus,
  ApprovalPerson,
  ApprovalPersonStatus,
} from "./types"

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

const ICONS: Record<ApprovalNodeStatus, LucideIcon> = {
  waiting: CircleDashed,
  pending: Clock,
  approved: Check,
  rejected: X,
  returned: CornerUpLeft,
  withdrawn: Undo2,
}

function NodeStatus({
  status,
  children,
}: {
  status: ApprovalNodeStatus
  children: string
}) {
  const Icon = ICONS[status]
  return (
    <span
      data-slot="approval-flow-status"
      className={cn(
        "inline-flex shrink-0 items-center gap-1 text-xs leading-5 font-medium",
        TONES[status],
      )}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {children}
    </span>
  )
}

const SEGMENTS: Partial<Record<ApprovalPersonStatus, string>> = {
  approved: "bg-[color:var(--flow-green)]",
  rejected: "bg-destructive",
  returned: "bg-[color:var(--flow-amber)]",
  pending: "bg-primary/45",
}

/** 一人一格的进度，人数写在旁边的文字里。 */
function NodeProgress({ people }: { people: ApprovalPerson[] }) {
  return (
    <span
      aria-hidden="true"
      data-slot="approval-flow-progress"
      className="flex w-full max-w-24 gap-0.5"
    >
      {people.map((person, i) => (
        <span
          key={`${person.id}-${i}`}
          className={cn(
            "h-1 min-w-0 flex-1 bg-foreground/12",
            SEGMENTS[person.status ?? "waiting"],
          )}
        />
      ))}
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
          <span className="font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums @max-[17rem]/approval-people:w-full @max-[17rem]/approval-people:pl-8">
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

export { NodeProgress, NodeStatus, Person }
