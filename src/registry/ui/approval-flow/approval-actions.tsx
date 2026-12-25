"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { BarSelect } from "@/registry/ui/bar-select/bar-select"
import {
  MemberPicker,
  type MemberPickerSource,
} from "@/registry/ui/member-picker/member-picker"
import { SegmentedControl } from "@/registry/ui/segmented-control/segmented-control"

import { DEFAULT_LABELS, type ApprovalLabels } from "./config"
import type { ApprovalAction, ApprovalActionType } from "./types"

type ApprovalActionsProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** 可以执行的操作，按显示顺序排列；为空时只保留结果播报 */
  actions: ApprovalActionType[]
  /** 转交和加签时选人用的通讯录 */
  members?: MemberPickerSource
  /** 可以退回到的节点 */
  returnTargets?: { id: string; title: string }[]
  /**
   * 必须填写意见的操作
   * @default ["reject", "return"]
   */
  requireComment?: ApprovalActionType[]
  /** 提交操作。抛出的 `Error.message` 会显示在表单里，已填内容保留 */
  onAction: (action: ApprovalAction) => Promise<void>
  /** 覆盖默认文案 */
  labels?: Partial<ApprovalLabels>
}

const REQUIRE_COMMENT: ApprovalActionType[] = ["reject", "return"]

/** 审批操作：点一个操作，在下方展开对应的表单，填完再确认。 */
function ApprovalActions({
  actions,
  members,
  returnTargets = [],
  requireComment = REQUIRE_COMMENT,
  onAction,
  labels: overrides,
  className,
  ...props
}: ApprovalActionsProps) {
  const labels = { ...DEFAULT_LABELS, ...overrides }
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const locked = React.useRef(false)
  const [chosen, setChosen] = React.useState<ApprovalActionType | null>(null)
  const [comment, setComment] = React.useState("")
  const [people, setPeople] = React.useState<string[]>([])
  const [position, setPosition] = React.useState<"before" | "after">("before")
  const [nodeId, setNodeId] = React.useState<string | null>(null)
  const [error, setError] = React.useState("")
  const [pending, setPending] = React.useState(false)
  const [message, setMessage] = React.useState("")
  // 选人和选节点都要有数据，缺了就不显示这个操作
  const visible = actions.filter((action) =>
    action === "transfer" || action === "addSign"
      ? !!members
      : action !== "return" || returnTargets.length > 0,
  )
  // 流程变化后，原来打开的操作可能已经不能用了
  const active = chosen && visible.includes(chosen) ? chosen : null
  const required = !!active && requireComment.includes(active)
  const commentError = error === labels.commentRequired
  const controlError =
    error === labels.peopleRequired || error === labels.returnRequired
      ? error
      : undefined

  function choose(next: ApprovalActionType | null) {
    setChosen(next)
    setPeople([])
    setPosition("before")
    // 只有一个节点可退时直接选上
    setNodeId(returnTargets.length === 1 ? returnTargets[0]!.id : null)
    setError("")
    setMessage("")
  }

  function build(type: ApprovalActionType): ApprovalAction | string {
    const text = comment.trim()
    if (type === "transfer" || type === "addSign") {
      if (!people[0]) return labels.peopleRequired
      if (required && !text) return labels.commentRequired
      return type === "transfer"
        ? { type, to: people[0], comment: text }
        : { type, to: people, position, comment: text }
    }
    if (type === "return") {
      if (!nodeId) return labels.returnRequired
      if (required && !text) return labels.commentRequired
      return { type, nodeId, comment: text }
    }
    if (required && !text) return labels.commentRequired
    return { type, comment: text }
  }

  async function submit(type: ApprovalActionType) {
    if (locked.current) return
    const action = build(type)
    if (typeof action === "string") {
      setError(action)
      // 等错误状态渲染出来，再把焦点放到出错的字段
      requestAnimationFrame(() =>
        root.current
          ?.querySelector<HTMLElement>("[aria-invalid=true]")
          ?.focus(),
      )
      return
    }
    locked.current = true
    setPending(true)
    setError("")
    try {
      await onAction(action)
      choose(null)
      setComment("")
      setMessage(labels.done[type])
      // 表单和按钮可能一起消失，焦点留在这一块
      root.current?.focus()
    } catch (reason) {
      setError(
        reason instanceof Error && reason.message
          ? reason.message
          : labels.error,
      )
    } finally {
      locked.current = false
      setPending(false)
    }
  }

  return (
    <div
      role="group"
      aria-label={labels.actionGroup}
      {...props}
      ref={root}
      tabIndex={-1}
      data-slot="approval-actions"
      className={cn("grid min-w-0 gap-3 outline-none", className)}
    >
      {visible.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {visible.map((type, i) => (
            <Button
              key={type}
              type="button"
              // 还没选时突出第一个，选了之后突出选中的
              variant={
                active === type
                  ? "secondary"
                  : !active && i === 0
                    ? "default"
                    : "outline"
              }
              disabled={pending}
              aria-expanded={type === "remind" ? undefined : active === type}
              onClick={() => {
                if (type === "remind") void submit(type)
                else choose(active === type ? null : type)
              }}
            >
              {labels.actions[type]}
            </Button>
          ))}
        </div>
      )}
      {active && (
        <form
          noValidate
          data-slot="approval-actions-form"
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void submit(active)
          }}
        >
          {members && active === "transfer" && (
            <MemberPicker
              data={members}
              label={labels.to}
              disabled={pending}
              error={controlError}
              value={people[0] ?? null}
              onValueChange={(next) => {
                setPeople(next ? [next] : [])
                setError("")
              }}
            />
          )}
          {members && active === "addSign" && (
            <>
              <MemberPicker
                data={members}
                multiple
                label={labels.addSignTo}
                disabled={pending}
                error={controlError}
                value={people}
                onValueChange={(next) => {
                  setPeople(next)
                  setError("")
                }}
              />
              <SegmentedControl
                label={labels.position}
                disabled={pending}
                value={position}
                onValueChange={(next) => setPosition(next as typeof position)}
                options={[
                  { value: "before", label: labels.before },
                  { value: "after", label: labels.after },
                ]}
              />
              <p className="text-xs text-muted-foreground">
                {labels.positionNotes[position]}
              </p>
            </>
          )}
          {active === "return" && (
            <BarSelect
              label={labels.returnTo}
              clearable={false}
              disabled={pending}
              error={controlError}
              value={nodeId}
              options={returnTargets.map((target) => ({
                value: target.id,
                label: target.title,
              }))}
              onValueChange={(next) => {
                setNodeId(next)
                setError("")
              }}
            />
          )}
          <div className="grid gap-1.5">
            <Label
              htmlFor={`${id}-comment`}
              className="text-xs font-normal text-muted-foreground"
            >
              {labels.comment}
            </Label>
            <Textarea
              id={`${id}-comment`}
              rows={2}
              value={comment}
              readOnly={pending}
              placeholder={required ? undefined : labels.commentOptional}
              aria-required={required || undefined}
              aria-invalid={commentError || undefined}
              aria-describedby={commentError ? `${id}-error` : undefined}
              onChange={(event) => {
                setComment(event.target.value)
                setError("")
              }}
            />
          </div>
          {error && !controlError && (
            <p
              id={`${id}-error`}
              role="alert"
              className="text-sm text-destructive"
            >
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => {
                choose(null)
                root.current?.focus()
              }}
            >
              {labels.cancel}
            </Button>
            <Button
              type="submit"
              variant={active === "reject" ? "destructive" : "default"}
              disabled={pending}
              aria-busy={pending || undefined}
            >
              <span className="inline-grid place-items-center *:col-start-1 *:row-start-1">
                <span className={pending ? "invisible" : undefined}>
                  {labels.confirm(labels.actions[active])}
                </span>
                <span
                  aria-hidden={!pending || undefined}
                  className={pending ? undefined : "invisible"}
                >
                  {labels.busy}
                </span>
              </span>
            </Button>
          </div>
        </form>
      )}
      {error && !active && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <p role="status" className="text-xs text-muted-foreground empty:hidden">
        {message}
      </p>
    </div>
  )
}

export { ApprovalActions }
export type { ApprovalActionsProps }
