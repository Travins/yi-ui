"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import {
  ApprovalActions,
  ApprovalFlow,
} from "@/registry/ui/approval-flow/approval-flow"
import { localDate } from "@/registry/ui/bar-date-range/dates"
import { BarField } from "@/registry/ui/bar-field/bar-field"
import {
  FileUpload,
  type FileUploadItem,
} from "@/registry/ui/file-upload/file-upload"
import { MemberPicker } from "@/registry/ui/member-picker/member-picker"
import { useNow } from "@/registry/hooks/use-now"

import { ExpenseAttachments } from "./attachments"
import { draftOf, EMPTY_DRAFT, lastReturn, mergePlan, totalOf } from "./claim"
import { formatCents, type ExpenseLabels } from "./config"
import { ExpenseItems } from "./items"
import { ExpenseColumns, ExpenseSection, ExpenseTotal } from "./parts"
import type { Expense01Props, ExpenseCategory, ExpenseDraft } from "./types"

type ExpenseEditorProps = Pick<
  Expense01Props,
  | "claim"
  | "currentUserId"
  | "defaultDraft"
  | "members"
  | "onAction"
  | "onSubmit"
  | "planFlow"
  | "requireAttachment"
  | "today"
> & { categories: ExpenseCategory[]; labels: ExpenseLabels }

/** 填写或修改报销单。 */
function ExpenseEditor({
  claim,
  currentUserId,
  defaultDraft,
  categories,
  members,
  planFlow,
  requireAttachment = true,
  today: fixedToday,
  onSubmit,
  onAction,
  labels,
}: ExpenseEditorProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const locked = React.useRef(false)
  const [draft, setDraft] = React.useState<ExpenseDraft>(() =>
    claim ? draftOf(claim) : { ...EMPTY_DRAFT, ...defaultDraft },
  )
  const [files, setFiles] = React.useState<FileUploadItem[]>([])
  const [active, setActive] = React.useState<string | null>(null)
  const [attempted, setAttempted] = React.useState(false)
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState("")
  const now = useNow(60_000)
  const today = fixedToday ?? (now === null ? undefined : localDate(now))
  const total = totalOf(draft.items)
  const returned = claim && lastReturn(claim)
  const errors = {
    reason: !draft.reason.trim() && labels.reasonRequired,
    department: !draft.departmentId && labels.departmentRequired,
    items:
      (active && labels.itemUnsaved) ||
      (!draft.items.length && labels.itemsRequired),
    attachments:
      requireAttachment &&
      !draft.attachments.length &&
      !files.length &&
      labels.attachmentsRequired,
  }
  const show = (message: string | false) => (attempted && message) || undefined

  function patch(next: Partial<ExpenseDraft>) {
    setDraft((current) => ({ ...current, ...next }))
  }

  /** 校验并提交；没填完时抛出提示，由调用的地方显示 */
  async function send(comment: string) {
    if (locked.current) return
    setAttempted(true)
    const invalid = Object.entries(errors).find(([, message]) => message)
    if (invalid) {
      const field = root.current?.querySelector<HTMLElement>(
        `[data-field=${invalid[0]}]`,
      )
      requestAnimationFrame(() => {
        const target =
          field?.querySelector<HTMLElement>("[aria-invalid=true]") ??
          field?.querySelector<HTMLElement>(
            "input:not([type=hidden], [type=file]), button:enabled",
          )
        target?.focus()
        target?.scrollIntoView({ block: "center" })
      })
      throw new Error(labels.incomplete)
    }
    locked.current = true
    setPending(true)
    try {
      await onSubmit({
        ...draft,
        reason: draft.reason.trim(),
        totalCents: total,
        files: files.map((item) => item.file),
        comment,
      })
    } finally {
      locked.current = false
      setPending(false)
    }
  }

  async function submit() {
    setError("")
    try {
      await send("")
    } catch (reason) {
      setError(
        reason instanceof Error && reason.message
          ? reason.message
          : labels.failed,
      )
    }
  }

  const plan = planFlow?.(draft, total)
  const submitButton = (
    <Button
      type="button"
      size="lg"
      disabled={pending}
      onClick={() => void submit()}
    >
      {pending ? labels.submitting : labels.submit}
    </Button>
  )
  const problem = error && (
    <p role="alert" className="text-sm text-destructive">
      {error}
    </p>
  )

  return (
    // 每笔费用和审批操作各有自己的表单，外层不能再套 form
    <div
      ref={root}
      data-slot="expense-01-editor"
      className="flex grow flex-col"
    >
      {returned && (
        <div
          data-slot="expense-01-returned"
          className="border-b border-edge bg-[color:var(--flow-amber)]/10 px-4 py-3 text-sm @4xl/expense:px-6"
        >
          <p className="font-medium">{labels.returnedBy(returned.name)}</p>
          {returned.comment && (
            <p className="mt-0.5 wrap-break-word">{returned.comment}</p>
          )}
        </div>
      )}
      <ExpenseColumns
        aside={
          <>
            {plan && (
              <ExpenseSection
                title={labels.flow}
                extra={claim ? undefined : labels.flowHint}
              >
                <ApprovalFlow
                  className="border-t border-edge"
                  nodes={mergePlan(claim?.nodes, plan)}
                  currentUserId={currentUserId}
                />
              </ExpenseSection>
            )}
            {claim ? (
              <ApprovalActions
                className="bg-muted/30 px-4 py-3"
                actions={["resubmit", "withdraw"]}
                onAction={(action) =>
                  action.type === "resubmit"
                    ? send(action.comment)
                    : onAction(action)
                }
              />
            ) : (
              <div className="hidden gap-3 bg-muted/30 px-4 py-4 @4xl/expense:grid">
                {problem}
                {submitButton}
              </div>
            )}
          </>
        }
      >
        <ExpenseSection title={labels.basics}>
          {/* 每格不窄于 20rem：再窄，选人控件的标签会挪到上方 */}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(20rem,100%),1fr))] gap-3 px-(--expense-x) pb-5">
            <div data-field="reason" className="col-span-full">
              <BarField
                label={labels.reason}
                placeholder={labels.reasonPlaceholder}
                maxLength={50}
                disabled={pending}
                value={draft.reason}
                onValueChange={(reason) => patch({ reason })}
                error={show(errors.reason)}
              />
            </div>
            <div data-field="department">
              <MemberPicker
                select="department"
                data={members}
                label={labels.department}
                disabled={pending}
                fallbackNames={
                  claim?.departmentId
                    ? { [claim.departmentId]: claim.departmentName }
                    : undefined
                }
                value={draft.departmentId}
                onValueChange={(departmentId) => patch({ departmentId })}
                error={show(errors.department)}
              />
            </div>
            <MemberPicker
              multiple
              data={members}
              label={labels.copyTo}
              placeholder={labels.copyToPlaceholder}
              disabled={pending}
              value={draft.copyTo}
              onValueChange={(copyTo) => patch({ copyTo })}
            />
          </div>
        </ExpenseSection>
        <ExpenseSection
          title={labels.items}
          extra={labels.itemCount(draft.items.length)}
          data-field="items"
        >
          <ExpenseItems
            items={draft.items}
            categories={categories}
            labels={labels}
            edit={{
              active,
              onActiveChange: setActive,
              onChange: (items) => patch({ items }),
              today,
              disabled: pending,
              error: show(errors.items),
            }}
          />
          <ExpenseTotal cents={total} labels={labels} />
        </ExpenseSection>
        <ExpenseSection
          title={labels.attachments}
          extra={labels.attachmentCount(
            draft.attachments.length + files.length,
          )}
          data-field="attachments"
        >
          <div className="grid gap-3 px-(--expense-x) pb-5">
            <ExpenseAttachments
              attachments={draft.attachments}
              labels={labels}
              disabled={pending}
              onRemove={(id) =>
                patch({
                  attachments: draft.attachments.filter(
                    (file) => file.id !== id,
                  ),
                })
              }
            />
            <FileUpload
              accept="image/*,.pdf"
              maxSize={10 * 1024 * 1024}
              maxFiles={20}
              disabled={pending}
              value={files}
              onValueChange={setFiles}
              error={show(errors.attachments)}
            />
          </div>
        </ExpenseSection>
      </ExpenseColumns>
      {!claim && (
        <div
          data-slot="expense-01-bar"
          className="sticky bottom-0 z-10 grid gap-2 border-t border-edge bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] @4xl/expense:hidden"
        >
          {problem}
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              {labels.total}{" "}
              <span className="font-mono text-lg font-semibold text-foreground tabular-nums">
                ¥{formatCents(total)}
              </span>
            </p>
            {submitButton}
          </div>
        </div>
      )}
    </div>
  )
}

export { ExpenseEditor }
