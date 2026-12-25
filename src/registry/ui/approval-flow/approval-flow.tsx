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
import { NodeProgress, NodeStatus, Person } from "./parts"
import type { ApprovalFlowProps, ApprovalNode } from "./types"

function FlowNode({
  node,
  round,
  currentUserId,
  maxPeople,
  labels,
}: {
  node: ApprovalNode
  /** 新一轮的第一个节点才有 */
  round?: number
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
  const many = approval && people.length > 1
  const meta = many
    ? `${labels.modes[mode]} · ${
        mode === "any"
          ? labels.anyOne
          : labels.progress(
              people.filter((person) => person.status === "approved").length,
              people.length,
            )
      }`
    : ""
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
      className="border-edge not-first:border-t"
    >
      {round && (
        <p
          data-slot="approval-flow-round"
          className="border-b border-dashed border-edge bg-muted/50 px-4 py-1.5 text-xs text-muted-foreground"
        >
          {labels.round(round)}
        </p>
      )}
      <div
        className={cn(
          "grid grid-cols-[10rem_minmax(0,1fr)] @max-[26rem]/approval-flow:grid-cols-1",
          // 正在处理的一行：左侧加粗线
          status === "pending" && "shadow-[inset_2px_0_0_var(--primary)]",
        )}
      >
        <div
          className={cn(
            "flex min-w-0 flex-col items-start gap-1 border-r border-edge px-4 py-3",
            "@max-[26rem]/approval-flow:flex-row @max-[26rem]/approval-flow:flex-wrap @max-[26rem]/approval-flow:items-center @max-[26rem]/approval-flow:gap-x-3 @max-[26rem]/approval-flow:border-r-0 @max-[26rem]/approval-flow:pb-0",
            status === "pending" &&
              "bg-primary/5 @max-[26rem]/approval-flow:bg-transparent",
          )}
        >
          <h3
            className={cn(
              "text-sm leading-6 font-medium",
              status === "waiting" && "text-muted-foreground",
            )}
          >
            {node.title || labels.nodeStatus[status]}
          </h3>
          {statusText && <NodeStatus status={status}>{statusText}</NodeStatus>}
          {many && (
            <div className="flex w-full flex-col gap-1.5 text-xs text-muted-foreground">
              <span>{meta}</span>
              {mode !== "any" && <NodeProgress people={people} />}
            </div>
          )}
          {node.note && (
            <p className="text-xs text-muted-foreground">{node.note}</p>
          )}
        </div>
        <div className="@container/approval-people min-w-0 px-4 py-2.5">
          <ul className="grid gap-1.5">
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
      </div>
    </li>
  )
}

/** 每退回一次算新的一轮，返回新一轮从哪个节点开始。 */
function roundStarts(nodes: ApprovalNode[]) {
  const starts = new Map<string, number>()
  let round = 1
  nodes.forEach((node, i) => {
    const previous = nodes[i - 1]
    if (
      previous &&
      node.kind !== "withdraw" &&
      nodeStatus(previous) === "returned"
    )
      starts.set(node.id, ++round)
  })
  return starts
}

/** 审批流程：左栏是节点和进度，右栏是处理人、意见和时间，窄容器里上下排列。 */
function ApprovalFlow({
  nodes,
  currentUserId,
  maxPeople = 5,
  labels: overrides,
  className,
  ...props
}: ApprovalFlowProps) {
  const labels = { ...DEFAULT_LABELS, ...overrides }
  const rounds = roundStarts(nodes)
  return (
    <ol
      aria-label={labels.flow}
      {...props}
      data-slot="approval-flow"
      className={cn("@container/approval-flow w-full min-w-0", className)}
    >
      {nodes.map((node) => (
        <FlowNode
          key={node.id}
          node={node}
          round={rounds.get(node.id)}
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
