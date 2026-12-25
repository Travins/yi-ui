"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { MemberPicker } from "@/registry/ui/member-picker/member-picker"
import { SegmentedControl } from "@/registry/ui/segmented-control/segmented-control"
import { useAsyncAction, useTeam } from "./context"
import { InviteForm } from "./invite-form"
import { DepartmentField, FormError, RoleField, SubmitButton } from "./parts"
import type { Operation } from "./team"
import type { TeamAction, TeamMember, TeamRole } from "./types"

type MemberCommand = "department" | "role" | "suspend" | "restore" | "remove"
type DialogRequest =
  { kind: "invite" } | { kind: MemberCommand; members: TeamMember[] }

const OPERATIONS: Record<MemberCommand, Operation> = {
  department: "department",
  role: "role",
  suspend: "status",
  restore: "status",
  remove: "remove",
}

/** 关闭动画播放时还要显示原来的内容，所以打开状态和内容分开存。 */
function useTeamDialog() {
  const [state, setState] = React.useState<{
    open: boolean
    request: DialogRequest | null
    /** 每次打开都是一张新表单 */
    key: number
  }>({ open: false, request: null, key: 0 })
  return {
    ...state,
    show: (request: DialogRequest) =>
      setState(({ key }) => ({ open: true, request, key: key + 1 })),
    close: () => setState((current) => ({ ...current, open: false })),
  }
}

/** 哪些人真正会被操作：没有权限的、状态已经一致的都跳过。 */
function useTargets(kind: MemberCommand, members: TeamMember[]) {
  const { blocked, data } = useTeam()
  const latest = new Map(data.members.map((member) => [member.id, member]))
  return members
    .map((member) => latest.get(member.id) ?? member)
    .filter(
      (member) =>
        !blocked(member, OPERATIONS[kind]) &&
        (kind !== "suspend" || member.status === "active") &&
        (kind !== "restore" || member.status === "suspended"),
    )
}

function CommandForm({
  kind,
  members,
  onDone,
}: {
  kind: MemberCommand
  members: TeamMember[]
  onDone: () => void
}) {
  const { data, labels, overrides, seatsLeft, handover, submit, notify } =
    useTeam()
  const { pending, error, setError, run } = useAsyncAction()
  const targets = useTargets(kind, members)
  // 提交成功后数据会更新，标题里的人数不能跟着变成 0
  const [initial] = React.useState(targets)
  const ids = initial.map((member) => member.id)
  const [role, setRole] = React.useState<TeamRole>("member")
  const [departmentIds, setDepartmentIds] = React.useState<string[]>([])
  const [mode, setMode] = React.useState<"replace" | "add">("replace")
  const [receiver, setReceiver] = React.useState<string | null>(null)
  const names = labels.names(initial[0]?.name ?? "", initial.length)
  const count = initial.length
  const text = {
    department: {
      title: labels.editDepartment,
      description: labels.editPeople(count),
      done: labels.updated(count),
      confirm: labels.save,
    },
    role: {
      title: labels.editRole,
      description: labels.editPeople(count),
      done: labels.updated(count),
      confirm: labels.save,
    },
    suspend: {
      title: labels.suspendTitle(names),
      description: labels.suspendDescription,
      done: labels.suspended(count),
      confirm: labels.suspend,
    },
    restore: {
      title: labels.restoreTitle(names),
      description: labels.restoreDescription,
      done: labels.restored(count),
      confirm: labels.restore,
    },
    remove: {
      title: labels.removeTitle(names),
      description: labels.removeDescription,
      done: labels.removed(count),
      confirm: labels.remove,
    },
  }[kind]
  // 交接人不能是即将移除的人，也不能是停用的人
  const receivers = React.useMemo(() => {
    const leaving = new Set(members.map((member) => member.id))
    return {
      departments: data.departments,
      members: data.members.filter(
        (member) => !leaving.has(member.id) && member.status === "active",
      ),
    }
  }, [data, members])

  async function send(event: React.FormEvent) {
    event.preventDefault()
    // 弹层是 Portal，React 事件仍会冒泡到外层表单
    event.stopPropagation()
    let action: TeamAction
    if (kind === "department") {
      if (!departmentIds.length) return setError(labels.departmentRequired)
      action = { type: "update", ids, departmentIds, departmentMode: mode }
    } else if (kind === "role") action = { type: "update", ids, role }
    else if (kind === "remove") {
      if (handover && !receiver) return setError(labels.handoverRequired)
      action = { type: "remove", ids, handoverTo: receiver ?? undefined }
    } else {
      if (kind === "restore" && count > seatsLeft)
        return setError(labels.restoreExceeded)
      action = { type: kind, ids }
    }
    if (await run(() => submit(action))) {
      notify(text.done)
      onDone()
    }
  }

  return (
    <form
      data-slot="team-command-form"
      noValidate
      onSubmit={send}
      className="grid gap-4"
    >
      <div className="grid gap-2">
        <DialogTitle className="pr-8 leading-snug">{text.title}</DialogTitle>
        <DialogDescription>
          {text.description}
          {members.length > count && (
            <span className="mt-1 block">
              {labels.skipped(members.length - count)}
            </span>
          )}
        </DialogDescription>
      </div>
      {kind === "department" && (
        <>
          <SegmentedControl
            aria-label={labels.departmentMode}
            disabled={pending}
            value={mode}
            onValueChange={(next) => setMode(next as typeof mode)}
            options={[
              { value: "replace", label: labels.replaceDepartment },
              { value: "add", label: labels.addDepartment },
            ]}
          />
          <DepartmentField
            value={departmentIds}
            disabled={pending}
            onValueChange={(next) => {
              setDepartmentIds(next)
              setError("")
            }}
          />
        </>
      )}
      {kind === "role" && (
        <RoleField value={role} disabled={pending} onValueChange={setRole} />
      )}
      {kind === "remove" && handover && (
        <MemberPicker
          data={receivers}
          label={labels.handover}
          description={labels.handoverDescription}
          labels={overrides?.picker}
          disabled={pending}
          value={receiver}
          onValueChange={(next) => {
            setReceiver(next)
            setError("")
          }}
        />
      )}
      <FormError>{error}</FormError>
      <div className="flex justify-end gap-2">
        <DialogClose
          render={<Button type="button" variant="outline" disabled={pending} />}
        >
          {labels.cancel}
        </DialogClose>
        <SubmitButton
          pending={pending}
          disabled={!count}
          variant={kind === "remove" ? "destructive" : "default"}
        >
          {text.confirm}
        </SubmitButton>
      </div>
    </form>
  )
}

/** 邀请、批量修改、停用、恢复、移除共用的对话框。 */
function TeamDialog({
  dialog,
  onDone,
}: {
  dialog: ReturnType<typeof useTeamDialog>
  /** 操作成功后调用，取消时不调用 */
  onDone?: (request: DialogRequest) => void
}) {
  const { request, open, key, close } = dialog
  const popup = React.useRef<HTMLDivElement>(null)
  function done() {
    close()
    if (request) onDone?.(request)
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close()
      }}
    >
      <DialogContent
        ref={popup}
        data-slot="team-dialog"
        showCloseButton={false}
        // 触屏上不直接聚焦输入框，免得键盘挡住说明
        initialFocus={() =>
          window.matchMedia("(pointer: coarse)").matches ? popup.current : true
        }
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain motion-reduce:animate-none"
      >
        {request?.kind === "invite" ? (
          <InviteForm key={key} onDone={done} />
        ) : (
          request && (
            <CommandForm
              key={key}
              kind={request.kind}
              members={request.members}
              onDone={done}
            />
          )
        )}
      </DialogContent>
    </Dialog>
  )
}

export { TeamDialog, useTeamDialog }
export type { DialogRequest, MemberCommand }
