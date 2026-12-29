import {
  currentNode,
  nodeStatus,
  type ApprovalNode,
} from "@/registry/ui/approval-flow/approval-flow"

import type { ExpenseClaim, ExpenseDraft, ExpenseItem } from "./types"

type ExpenseStatus =
  "draft" | "revising" | "pending" | "approved" | "rejected" | "withdrawn"

const EMPTY_DRAFT: ExpenseDraft = {
  reason: "",
  departmentId: null,
  items: [],
  attachments: [],
  copyTo: [],
}

const totalOf = (items: ExpenseItem[]) =>
  items.reduce((sum, item) => sum + item.amountCents, 0)

function claimStatus(claim?: ExpenseClaim | null): ExpenseStatus {
  if (!claim) return "draft"
  const current = currentNode(claim.nodes)
  if (current) return current.kind === "start" ? "revising" : "pending"
  const statuses = claim.nodes.map(nodeStatus)
  if (statuses.includes("withdrawn")) return "withdrawn"
  if (statuses.includes("rejected")) return "rejected"
  return "approved"
}

/** 退回给发起人后，只有发起人能改 */
function canEdit(claim: ExpenseClaim | null | undefined, userId: string) {
  if (!claim) return true
  const node = currentNode(claim.nodes)
  return (
    node?.kind === "start" && node.people.some((person) => person.id === userId)
  )
}

/** 最近一次退回的人和原因 */
function lastReturn(claim: ExpenseClaim) {
  return claim.nodes
    .flatMap((node) => node.people)
    .filter((person) => person.status === "returned")
    .at(-1)
}

const draftOf = ({
  reason,
  departmentId,
  items,
  attachments,
  copyTo,
}: ExpenseClaim): ExpenseDraft => ({
  reason,
  departmentId,
  items,
  attachments,
  copyTo,
})

/**
 * 已经发生的经过，加上按新内容算出的后续节点。
 * 重新提交时金额可能变了，后面的审批人要重新算，不能沿用上一轮的。
 */
function mergePlan(
  nodes: ApprovalNode[] | undefined,
  plan: ApprovalNode[],
): ApprovalNode[] {
  const start = nodes && currentNode(nodes)
  if (!start) return plan
  const round = /#\d+$/.exec(start.id)?.[0] ?? ""
  return [
    ...nodes.slice(0, nodes.indexOf(start) + 1),
    ...plan.map((node) => ({ ...node, id: node.id + round })),
  ]
}

export {
  canEdit,
  claimStatus,
  draftOf,
  EMPTY_DRAFT,
  lastReturn,
  mergePlan,
  totalOf,
}
export type { ExpenseStatus }
