"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import {
  DialogClose,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useAsyncAction, useTeam } from "./context"
import { DepartmentField, FormError, RoleField, SubmitButton } from "./parts"
import { parseContacts } from "./team"
import type { TeamRole } from "./types"

function InviteForm({ onDone }: { onDone: () => void }) {
  const { data, labels, seatsLeft, submit, notify } = useTeam()
  const { pending, error, setError, run } = useAsyncAction()
  const id = React.useId()
  const field = React.useRef<HTMLTextAreaElement>(null)
  const [text, setText] = React.useState("")
  const [role, setRole] = React.useState<TeamRole>("member")
  const [departmentIds, setDepartmentIds] = React.useState<string[]>([])
  const [checked, setChecked] = React.useState(false)
  // 提交成功后数据里就有这些人了，识别结果要停在提交前的样子
  const [snapshot] = React.useState(data)
  const parsed = React.useMemo(
    () => parseContacts(text, snapshot),
    [text, snapshot],
  )
  const count = parsed.ready.length
  const exceeded = count > seatsLeft && !pending
  // 正在输入的最后一个还没写完，失焦或提交后才提示格式错误
  const invalid = checked && parsed.invalid.length > 0
  const problem = invalid
    ? labels.contactsInvalid(parsed.invalid)
    : exceeded
      ? labels.seatsExceeded(seatsLeft)
      : error

  async function send(event: React.FormEvent) {
    event.preventDefault()
    event.stopPropagation()
    setChecked(true)
    if (parsed.invalid.length || !count || exceeded) {
      if (!parsed.invalid.length && !count) setError(labels.contactsRequired)
      field.current?.focus()
      return
    }
    const contacts = parsed.ready
    if (
      await run(() => submit({ type: "invite", contacts, role, departmentIds }))
    ) {
      notify(labels.invited(contacts.length))
      onDone()
    }
  }

  return (
    <form
      data-slot="team-invite-form"
      noValidate
      onSubmit={send}
      className="grid gap-4"
    >
      <div className="grid gap-2">
        <DialogTitle>{labels.invite}</DialogTitle>
        <DialogDescription>{labels.inviteDescription}</DialogDescription>
      </div>
      <div className="grid gap-2">
        <Label htmlFor={id}>{labels.contacts}</Label>
        <Textarea
          ref={field}
          id={id}
          rows={4}
          value={text}
          readOnly={pending}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder={labels.contactsPlaceholder}
          aria-invalid={!!problem || undefined}
          aria-describedby={`${id}-summary ${id}-error`}
          className="max-h-48 min-h-24"
          onBlur={() => setChecked(true)}
          onChange={(event) => {
            setText(event.target.value)
            setChecked(false)
            setError("")
          }}
        />
        <p
          id={`${id}-summary`}
          aria-live="polite"
          className="min-h-4 text-xs text-muted-foreground"
        >
          {[
            count > 0 && labels.contactsReady(count),
            (parsed.members.length > 0 || parsed.invites.length > 0) &&
              labels.contactsSkipped(
                parsed.members.length,
                parsed.invites.length,
              ),
          ]
            .filter(Boolean)
            .join("；") ||
            (Number.isFinite(seatsLeft) ? labels.seatsLeft(seatsLeft) : "")}
        </p>
        <FormError id={`${id}-error`}>{problem}</FormError>
      </div>
      <RoleField value={role} disabled={pending} onValueChange={setRole} />
      <DepartmentField
        value={departmentIds}
        disabled={pending}
        onValueChange={setDepartmentIds}
      />
      <div className="flex justify-end gap-2">
        <DialogClose
          render={<Button type="button" variant="outline" disabled={pending} />}
        >
          {labels.cancel}
        </DialogClose>
        <SubmitButton pending={pending}>{labels.sendInvites}</SubmitButton>
      </div>
    </form>
  )
}

export { InviteForm }
