import { useId, useRef, useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import { useAccount01 } from "./context"
import {
  Account01Dialog,
  Account01DialogFooter,
  Account01Error,
  Account01Field,
  Account01Submit,
} from "./parts"
import { passwordStrength, useAccountAction } from "./utils"

function Account01PasswordDialog() {
  const { account, callbacks, labels, updateAccount } = useAccount01()
  const action = useAccountAction(labels.error)
  const [open, setOpen] = useState(false)
  const [current, setCurrent] = useState("")
  const [password, setPassword] = useState("")
  const [repeat, setRepeat] = useState("")
  const [errors, setErrors] = useState<{
    current?: string
    password?: string
    repeat?: string
  }>({})
  const form = useRef<HTMLFormElement>(null)
  const prefix = useId()
  const hasPassword = Boolean(account.password)
  const strength = password ? passwordStrength(password) : 0
  const levels = [
    labels.strengthWeak,
    labels.strengthFair,
    labels.strengthGood,
    labels.strengthStrong,
  ]

  function changeOpen(next: boolean) {
    if (action.pending) return
    if (next) {
      setCurrent("")
      setPassword("")
      setRepeat("")
      setErrors({})
      action.reset()
    }
    setOpen(next)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const invalid: typeof errors = {}
    if (hasPassword && !current)
      invalid.current = labels.currentPasswordRequired
    if (password.length < 8) invalid.password = labels.passwordTooShort
    else if (password === current) invalid.password = labels.passwordSame
    if (password !== repeat) invalid.repeat = labels.passwordMismatch
    setErrors(invalid)
    const first = Object.keys(invalid)[0]
    if (first) {
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
      return
    }
    if (
      await action.run(async () => {
        await callbacks.onChangePassword({
          currentPassword: hasPassword ? current : "",
          newPassword: password,
        })
        updateAccount((previous) => ({
          ...previous,
          password: {
            updatedAt: Date.now(),
            strength: passwordStrength(password),
          },
        }))
      })
    ) {
      setCurrent("")
      setPassword("")
      setRepeat("")
      setOpen(false)
    }
  }

  return (
    <Account01Dialog
      open={open}
      onOpenChange={changeOpen}
      trigger={
        <Button type="button" variant="outline">
          {labels.changePassword}
        </Button>
      }
      title={labels.changePassword}
      description={
        hasPassword ? labels.passwordDescription : labels.setPasswordDescription
      }
    >
      <form
        ref={form}
        data-slot="account-01-password-form"
        className="grid gap-4"
        noValidate
        onSubmit={submit}
      >
        {hasPassword ? (
          <Account01Field
            id={`${prefix}-current`}
            label={labels.currentPassword}
            error={errors.current}
          >
            <Input
              id={`${prefix}-current`}
              name="current"
              type="password"
              autoComplete="current-password"
              value={current}
              readOnly={action.pending}
              aria-invalid={Boolean(errors.current) || undefined}
              aria-describedby={
                errors.current ? `${prefix}-current-error` : undefined
              }
              onChange={(event) => {
                setCurrent(event.target.value)
                setErrors((previous) => ({ ...previous, current: undefined }))
                action.reset()
              }}
            />
          </Account01Field>
        ) : null}
        <Account01Field
          id={`${prefix}-new`}
          label={labels.newPassword}
          error={errors.password}
        >
          <Input
            id={`${prefix}-new`}
            name="password"
            type="password"
            autoComplete="new-password"
            value={password}
            readOnly={action.pending}
            aria-invalid={Boolean(errors.password) || undefined}
            aria-describedby={
              errors.password ? `${prefix}-new-error` : undefined
            }
            onChange={(event) => {
              setPassword(event.target.value)
              setErrors((previous) => ({
                ...previous,
                password: undefined,
                repeat: undefined,
              }))
              action.reset()
            }}
          />
        </Account01Field>
        <div data-slot="account-01-password-strength" className="grid gap-1.5">
          <div className="flex justify-between gap-2 text-xs text-muted-foreground">
            <span>{labels.strength}</span>
            <span role="status">{strength ? levels[strength - 1] : null}</span>
          </div>
          <div className="grid grid-cols-4 gap-1" aria-hidden>
            {levels.map((_, index) => (
              <span
                key={index}
                className={cn(
                  "h-1 rounded-full",
                  index < strength
                    ? strength === 1
                      ? "bg-destructive"
                      : "bg-primary"
                    : "bg-edge",
                )}
              />
            ))}
          </div>
        </div>
        <Account01Field
          id={`${prefix}-repeat`}
          label={labels.repeatPassword}
          error={errors.repeat}
        >
          <Input
            id={`${prefix}-repeat`}
            name="repeat"
            type="password"
            autoComplete="new-password"
            value={repeat}
            readOnly={action.pending}
            aria-invalid={Boolean(errors.repeat) || undefined}
            aria-describedby={
              errors.repeat ? `${prefix}-repeat-error` : undefined
            }
            onChange={(event) => {
              setRepeat(event.target.value)
              setErrors((previous) => ({ ...previous, repeat: undefined }))
              action.reset()
            }}
          />
        </Account01Field>
        <Account01Error>{action.error}</Account01Error>
        <Account01DialogFooter pending={action.pending} labels={labels}>
          <Account01Submit
            type="submit"
            pending={action.pending}
            labels={labels}
          >
            {labels.changePassword}
          </Account01Submit>
        </Account01DialogFooter>
      </form>
    </Account01Dialog>
  )
}

export { Account01PasswordDialog }
