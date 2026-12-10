import { useId, useRef, useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useNow } from "@/registry/hooks/use-now"
import { isValidPhone, PhoneInput } from "@/registry/ui/phone-input/phone-input"

import { useAccount01 } from "./context"
import {
  Account01Dialog,
  Account01DialogFooter,
  Account01Error,
  Account01Field,
  Account01Submit,
} from "./parts"
import type { Account01Contact } from "./types"
import { formatNumber, message, useAccountAction } from "./utils"

const EMAIL = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/

function Account01ContactDialog({
  kind,
  resendSeconds,
  bound,
}: {
  kind: Account01Contact
  resendSeconds: number
  bound: boolean
}) {
  const {
    labels,
    locale,
    callbacks,
    controlLabels,
    updateAccount,
    contactDeadlines,
    setContactDeadline,
  } = useAccount01()
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState("")
  const [code, setCode] = useState("")
  const [sentTo, setSentTo] = useState("")
  const [invalid, setInvalid] = useState("")
  const [codeError, setCodeError] = useState("")
  const deadline = contactDeadlines[kind]
  const action = useAccountAction(labels.error)
  const send = useAccountAction(labels.error)
  const now = useNow()
  const remaining =
    now === null ? 0 : Math.max(0, Math.ceil((deadline - now) / 1000))
  const id = useId()
  const codeRef = useRef<HTMLInputElement>(null)
  const contact = useRef<HTMLInputElement>(null)
  const phone = kind === "phone"
  const title = phone ? labels.changePhone : labels.changeEmail
  const inputValue = value.trim()
  const pending = action.pending || send.pending

  function changeOpen(next: boolean) {
    if (pending) return
    if (next) {
      setValue("")
      setCode("")
      setSentTo("")
      setInvalid("")
      setCodeError("")
      action.reset()
      send.reset()
    }
    setOpen(next)
  }

  async function sendCode() {
    if (remaining > 0 || pending) return
    const valid = phone ? isValidPhone(inputValue) : EMAIL.test(inputValue)
    if (!valid) {
      setInvalid(phone ? labels.phoneInvalid : labels.emailInvalid)
      contact.current?.focus()
      return
    }
    await send.run(async () => {
      await callbacks.onSendContactCode({ kind, value: inputValue })
      setSentTo(inputValue)
      setCode("")
      setCodeError("")
      setContactDeadline(kind, Date.now() + Math.max(0, resendSeconds) * 1000)
    })
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    if (!sentTo || sentTo !== inputValue) {
      setInvalid(labels.sendFirst)
      contact.current?.focus()
      return
    }
    if (!/^\d{6}$/.test(code)) {
      setCodeError(labels.codeInvalid)
      codeRef.current?.focus()
      return
    }
    const changed = await action.run(async () => {
      if (
        !(await callbacks.onReauthenticate(
          phone ? "change-phone" : "change-email",
        ))
      )
        return false
      await callbacks.onChangeContact({ kind, value: inputValue, code })
      updateAccount((previous) =>
        phone
          ? { ...previous, phone: inputValue }
          : { ...previous, email: { address: inputValue, verified: true } },
      )
    })
    if (changed) setOpen(false)
  }

  return (
    <Account01Dialog
      open={open}
      onOpenChange={changeOpen}
      trigger={
        <Button type="button" variant="outline" aria-label={title}>
          {bound ? labels.change : labels.add}
        </Button>
      }
      title={title}
      description={labels.contactDescription}
    >
      <form
        data-slot="account-01-contact"
        className="grid gap-4"
        noValidate
        onSubmit={submit}
      >
        <Account01Field
          id={id}
          label={labels[kind]}
          error={phone ? undefined : invalid}
        >
          {phone ? (
            <PhoneInput
              id={id}
              name="phone"
              ref={contact}
              value={value}
              readOnly={pending}
              error={invalid || undefined}
              labels={controlLabels?.phone}
              onValueChange={(next) => {
                setValue(next)
                setInvalid("")
                send.reset()
                action.reset()
              }}
            />
          ) : (
            <Input
              id={id}
              name="email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              ref={contact}
              value={value}
              readOnly={pending}
              aria-invalid={Boolean(invalid) || undefined}
              aria-describedby={invalid ? `${id}-error` : undefined}
              onChange={(event) => {
                setValue(event.target.value)
                setInvalid("")
                send.reset()
                action.reset()
              }}
            />
          )}
        </Account01Field>
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-24 flex-1">
            <Account01Field id={`${id}-code`} label={labels.code}>
              <Input
                id={`${id}-code`}
                name="code"
                ref={codeRef}
                inputMode="numeric"
                autoComplete="one-time-code"
                spellCheck={false}
                maxLength={6}
                value={code}
                readOnly={pending}
                aria-invalid={Boolean(codeError || action.error) || undefined}
                aria-describedby={
                  codeError || action.error ? `${id}-code-error` : undefined
                }
                onChange={(event) => {
                  setCode(event.target.value)
                  setCodeError("")
                  action.reset()
                }}
              />
            </Account01Field>
          </div>
          <Account01Submit
            type="button"
            variant="outline"
            pending={send.pending}
            labels={labels}
            disabled={action.pending || remaining > 0}
            onClick={sendCode}
          >
            {remaining > 0
              ? message(labels.countdown, {
                  seconds: formatNumber(remaining, locale),
                })
              : sentTo
                ? labels.resendCode
                : labels.sendCode}
          </Account01Submit>
        </div>
        <p role="status" className="sr-only">
          {send.done ? labels.codeSent : null}
        </p>
        <Account01Error>{send.error}</Account01Error>
        <Account01Error id={`${id}-code-error`}>
          {codeError || action.error}
        </Account01Error>
        <Account01DialogFooter labels={labels} pending={pending}>
          <Account01Submit
            type="submit"
            pending={action.pending}
            disabled={send.pending}
            labels={labels}
          >
            {labels.confirm}
          </Account01Submit>
        </Account01DialogFooter>
      </form>
    </Account01Dialog>
  )
}

export { Account01ContactDialog }
