"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { currentNode } from "@/registry/ui/approval-flow/approval-flow"

import { canEdit, claimStatus } from "./claim"
import { DEFAULT_CATEGORIES, DEFAULT_LABELS } from "./config"
import { ExpenseEditor } from "./editor"
import { ExpenseHeader } from "./parts"
import type { Expense01Props } from "./types"
import { ExpenseView } from "./view"

/** 一张费用报销单：填写、审批、退回修改都在这里完成。 */
function Expense01({
  currentUserId,
  claim = null,
  defaultDraft,
  categories = DEFAULT_CATEGORIES,
  members,
  planFlow,
  requireAttachment,
  today,
  onSubmit,
  onAction,
  onCreate,
  labels: overrides,
  className,
  ...props
}: Expense01Props) {
  const labels = {
    ...DEFAULT_LABELS,
    ...overrides,
    status: { ...DEFAULT_LABELS.status, ...overrides?.status },
  }
  const heading = React.useRef<HTMLHeadingElement>(null)
  const status = claimStatus(claim)
  const editing = canEdit(claim, currentUserId)

  // 提交后表单换成单据，原来的按钮没有了，焦点移到标题上，不丢到页面开头
  const previous = React.useRef(status)
  React.useEffect(() => {
    if (previous.current === status) return
    previous.current = status
    if (!document.activeElement || document.activeElement === document.body)
      heading.current?.focus()
  }, [status])

  return (
    <div
      data-slot="expense-01"
      data-status={status}
      className={cn(
        "@container/expense mx-auto flex w-full max-w-6xl flex-col border-edge bg-background text-foreground [--expense-x:1rem] sm:border-x",
        className,
      )}
      {...props}
    >
      <ExpenseHeader
        ref={heading}
        title={claim?.reason ?? labels.newTitle}
        status={status}
        facts={
          claim
            ? [
                { label: labels.applicant, value: claim.applicant.name },
                { label: labels.department, value: claim.departmentName },
                { label: labels.number, value: claim.number },
                { label: labels.createdAt, value: claim.createdAt },
              ]
            : []
        }
        labels={labels}
      />
      {editing ? (
        <ExpenseEditor
          // 每次被退回都从单据的最新内容开始改
          key={claim ? `${claim.id}-${currentNode(claim.nodes)?.id}` : "new"}
          claim={claim}
          currentUserId={currentUserId}
          defaultDraft={defaultDraft}
          categories={categories}
          members={members}
          planFlow={planFlow}
          requireAttachment={requireAttachment}
          today={today}
          onSubmit={onSubmit}
          onAction={onAction}
          labels={labels}
        />
      ) : (
        claim && (
          <ExpenseView
            claim={claim}
            currentUserId={currentUserId}
            categories={categories}
            members={members}
            onAction={onAction}
            onCreate={onCreate}
            labels={labels}
          />
        )
      )}
    </div>
  )
}

export { Expense01 }
export { DEFAULT_CATEGORIES, DEFAULT_LABELS } from "./config"
export type { ExpenseLabels } from "./config"
export type {
  Expense01Props,
  ExpenseAttachment,
  ExpenseCategory,
  ExpenseClaim,
  ExpenseDraft,
  ExpenseItem,
  ExpenseSubmission,
} from "./types"
