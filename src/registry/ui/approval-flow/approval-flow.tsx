"use client"

import * as React from "react"
import { ChevronDown } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { ApprovalActions } from "./approval-actions"
import { DEFAULT_LABELS, type ApprovalLabels } from "./config"
import {
  applyApprovalAction,
  availableActions,
  currentNode,
  nodeStatus,
  returnTargets,
  voters,
} from "./flow"
import { NodeMarker, Person, TONES } from "./parts"
import type { ApprovalFlowProps, ApprovalNode } from "./types"

function FlowNode({
  node,
  last,
  currentUserId,
  maxPeople,
  labels,
}: {
  node: ApprovalNode
  last: boolean
  currentUserId?: string
  maxPeople: number
  labels: ApprovalLabels
}) {
  const [expanded, setExpanded] = React.useState(false)
  const status = nodeStatus(node)
  const people = voters(node)
  const mode = node.mode ?? "all"
  const shown = expanded ? node.people : node.people.slice(0, maxPeople)
  const approval = !node.kind || node.kind === "approval"
  const detail = [
    approval &&
      people.length > 1 &&
      `${labels.modes[mode]} · ${
        mode === "any"
          ? labels.anyOne
          : labels.progress(
              people.filter((person) => person.status === "approved").length,
              people.length,
            )
      }`,
    node.note,
  ].filter(Boolean)
  const statusText =
    node.kind === "copy"
      ? status === "approved"
        ? labels.copied
        : labels.copyLater
      : // 发起和撤销的状态写在人那一行
        approval
        ? labels.nodeStatus[status]
        : ""
  return (
    <li
      data-slot="approval-flow-node"
      data-status={status}
      data-kind={node.kind ?? "approval"}
      aria-current={status === "pending" ? "step" : undefined}
      className="relative grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 pb-6 last:pb-0"
    >
      {!last && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute top-7 bottom-0 left-3.5 border-l border-edge",
            (status === "pending" || status === "waiting") && "border-dashed",
          )}
        />
      )}
      <NodeMarker node={node} status={status} />
      <div className="min-w-0">
        <div className="flex min-h-7 items-start gap-x-3 leading-7">
          <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
            <h3
              className={cn(
                "text-sm leading-7 font-medium",
                status === "waiting" && "text-muted-foreground",
              )}
            >
              {node.title || labels.nodeStatus[status]}
            </h3>
            {detail.length > 0 && (
              <span className="text-xs text-muted-foreground">
                {detail.join(" · ")}
              </span>
            )}
          </div>
          {statusText && (
            <span
              className={cn(
                "shrink-0 text-xs leading-7 font-medium",
                TONES[status],
              )}
            >
              {statusText}
            </span>
          )}
        </div>
        <ul className="mt-1.5 grid gap-1.5">
          {shown.map((person, i) => (
            <Person
              // 同一个人可能先转交出去、又被转交回来
              key={`${person.id}-${i}`}
              person={person}
              node={node}
              you={person.id === currentUserId}
              labels={labels}
            />
          ))}
        </ul>
        {node.people.length > maxPeople && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-expanded={expanded}
            className="mt-1 -ml-2 text-muted-foreground"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded
              ? labels.showLess
              : labels.showMore(node.people.length - maxPeople)}
            <ChevronDown
              aria-hidden="true"
              className={cn("transition-transform", expanded && "rotate-180")}
            />
          </Button>
        )}
      </div>
    </li>
  )
}

/** 审批流程：每个节点的审批方式、处理人、意见和时间。 */
function ApprovalFlow({
  nodes,
  currentUserId,
  maxPeople = 5,
  labels: overrides,
  className,
  ...props
}: ApprovalFlowProps) {
  const labels = { ...DEFAULT_LABELS, ...overrides }
  return (
    <ol
      aria-label={labels.flow}
      {...props}
      data-slot="approval-flow"
      className={cn(
        "@container/approval-flow isolate w-full min-w-0",
        className,
      )}
    >
      {nodes.map((node, i) => (
        <FlowNode
          key={node.id}
          node={node}
          last={i === nodes.length - 1}
          currentUserId={currentUserId}
          maxPeople={maxPeople}
          labels={labels}
        />
      ))}
    </ol>
  )
}

export {
  ApprovalActions,
  ApprovalFlow,
  applyApprovalAction,
  availableActions,
  currentNode,
  nodeStatus,
  returnTargets,
}
export type { ApprovalActionsProps } from "./approval-actions"
export type { ApprovalLabels } from "./config"
export type {
  ApprovalAction,
  ApprovalActionType,
  ApprovalFlowProps,
  ApprovalMode,
  ApprovalNode,
  ApprovalNodeKind,
  ApprovalNodeStatus,
  ApprovalPerson,
  ApprovalPersonStatus,
} from "./types"
