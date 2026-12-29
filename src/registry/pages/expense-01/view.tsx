"use client"

import { Button } from "@/components/ui/button"
import {
  ApprovalActions,
  ApprovalFlow,
  availableActions,
  returnTargets,
} from "@/registry/ui/approval-flow/approval-flow"

import { ExpenseAttachments } from "./attachments"
import { claimStatus, draftOf, totalOf } from "./claim"
import type { ExpenseLabels } from "./config"
import { ExpenseItems } from "./items"
import { ExpenseColumns, ExpenseSection, ExpenseTotal } from "./parts"
import type { Expense01Props, ExpenseCategory, ExpenseClaim } from "./types"

type ExpenseViewProps = Pick<
  Expense01Props,
  "currentUserId" | "members" | "onAction" | "onCreate"
> & {
  claim: ExpenseClaim
  categories: ExpenseCategory[]
  labels: ExpenseLabels
}

/** 查看已经提交的报销单，审批人在右侧处理。 */
function ExpenseView({
  claim,
  currentUserId,
  categories,
  members,
  onAction,
  onCreate,
  labels,
}: ExpenseViewProps) {
  const status = claimStatus(claim)
  const actions = availableActions(claim.nodes, currentUserId)
  const mine = claim.applicant.id === currentUserId
  const failed = status === "rejected" || status === "withdrawn"
  return (
    <ExpenseColumns
      aside={
        <ExpenseSection title={labels.flow}>
          <ApprovalFlow
            className="border-t border-edge"
            nodes={claim.nodes}
            currentUserId={currentUserId}
          />
          <ApprovalActions
            // 换一个人就是另一张表单
            key={currentUserId}
            className={
              actions.length
                ? "border-t border-edge bg-muted/30 px-4 py-3"
                : undefined
            }
            actions={actions}
            members={members}
            returnTargets={returnTargets(claim.nodes)}
            onAction={onAction}
          />
          {mine && onCreate && (failed || status === "approved") && (
            <div className="border-t border-edge bg-muted/30 px-4 py-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => onCreate(failed ? draftOf(claim) : undefined)}
              >
                {failed ? labels.copy : labels.create}
              </Button>
            </div>
          )}
        </ExpenseSection>
      }
    >
      <ExpenseSection
        title={labels.items}
        extra={labels.itemCount(claim.items.length)}
      >
        <ExpenseItems
          items={claim.items}
          categories={categories}
          labels={labels}
        />
        <ExpenseTotal cents={totalOf(claim.items)} labels={labels} />
      </ExpenseSection>
      {claim.attachments.length > 0 && (
        <ExpenseSection
          title={labels.attachments}
          extra={labels.attachmentCount(claim.attachments.length)}
        >
          <div className="px-(--expense-x) pb-5">
            <ExpenseAttachments
              attachments={claim.attachments}
              labels={labels}
            />
          </div>
        </ExpenseSection>
      )}
    </ExpenseColumns>
  )
}

export { ExpenseView }
