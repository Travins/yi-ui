import { useId, useRef, useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import { useAccount01 } from "./context"
import {
  Account01Dialog,
  Account01DialogFooter,
  Account01Error,
  Account01Field,
  Account01Submit,
} from "./parts"
import type { Account01Passkey } from "./types"
import { useAccountAction } from "./utils"

function Account01AuthenticatorDialog() {
  const { callbacks, labels, updateAccount } = useAccount01()
  const setup = useAccountAction(labels.error)
  const action = useAccountAction(labels.error)
  const [open, setOpen] = useState(false)
  const [secret, setSecret] = useState("")
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const input = useRef<HTMLInputElement>(null)
  const id = useId()

  function start() {
    void setup.run(async () => {
      const result = await callbacks.onStartAuthenticator()
      setSecret(result.secret)
    })
  }

  function changeOpen(next: boolean) {
    if (action.pending || setup.pending) return
    setOpen(next)
    if (next) {
      setSecret("")
      setCode("")
      setError("")
      action.reset()
      start()
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!/^\d{6}$/.test(code)) {
      setError(labels.codeInvalid)
      input.current?.focus()
      return
    }
    if (
      await action.run(async () => {
        await callbacks.onEnableAuthenticator({ code })
        updateAccount((previous) => ({
          ...previous,
          authenticatorEnabled: true,
        }))
      })
    ) {
      setSecret("")
      setCode("")
      setOpen(false)
    }
  }

  return (
    <Account01Dialog
      open={open}
      onOpenChange={changeOpen}
      trigger={
        <Button type="button" variant="outline">
          {labels.enableAuthenticator}
        </Button>
      }
      title={labels.enableAuthenticator}
      description={labels.authenticatorSetup}
    >
      <form
        data-slot="account-01-authenticator-form"
        className="grid gap-4"
        noValidate
        onSubmit={submit}
      >
        {setup.pending ? (
          <p role="status" className="text-sm text-muted-foreground">
            {labels.loading}
          </p>
        ) : null}
        {secret ? (
          <>
            <p className="rounded-md bg-muted p-2 text-sm wrap-anywhere">
              <span className="me-2 text-muted-foreground">
                {labels.authenticatorSecret}
              </span>
              <code translate="no">{secret}</code>
            </p>
            <Account01Field id={id} label={labels.code} error={error}>
              <Input
                id={id}
                name="code"
                ref={input}
                autoComplete="one-time-code"
                spellCheck={false}
                inputMode="numeric"
                maxLength={6}
                readOnly={action.pending}
                value={code}
                aria-invalid={Boolean(error) || undefined}
                aria-describedby={error ? `${id}-error` : undefined}
                onChange={(event) => {
                  setCode(event.target.value)
                  setError("")
                  action.reset()
                }}
              />
            </Account01Field>
          </>
        ) : null}
        <Account01Error>{setup.error || action.error}</Account01Error>
        <Account01DialogFooter
          pending={setup.pending || action.pending}
          labels={labels}
        >
          {setup.error ? (
            <Button type="button" onClick={start}>
              {labels.retry}
            </Button>
          ) : (
            <Account01Submit
              type="submit"
              pending={action.pending}
              disabled={!secret}
              labels={labels}
            >
              {labels.confirm}
            </Account01Submit>
          )}
        </Account01DialogFooter>
      </form>
    </Account01Dialog>
  )
}

function Account01PasskeyNameDialog({
  passkey,
}: {
  passkey: Account01Passkey
}) {
  const { callbacks, labels, updatePasskeys } = useAccount01()
  const action = useAccountAction(labels.error)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(passkey.name)
  const [invalid, setInvalid] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const id = useId()

  function changeOpen(next: boolean) {
    if (action.pending) return
    if (next) {
      setName(passkey.name)
      setInvalid(false)
      action.reset()
    }
    setOpen(next)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = name.trim()
    if (!next) {
      setInvalid(true)
      input.current?.focus()
      return
    }
    if (
      await action.run(async () => {
        await callbacks.onRenamePasskey({ id: passkey.id, name: next })
        updatePasskeys((previous) =>
          previous.map((item) =>
            item.id === passkey.id ? { ...item, name: next } : item,
          ),
        )
      })
    )
      setOpen(false)
  }

  return (
    <Account01Dialog
      open={open}
      onOpenChange={changeOpen}
      trigger={
        <Button type="button" variant="outline">
          {labels.rename}
        </Button>
      }
      title={labels.renamePasskey}
      description={labels.renamePasskeyDescription}
    >
      <form
        data-slot="account-01-passkey-name"
        className="grid gap-4"
        noValidate
        onSubmit={submit}
      >
        <Account01Field
          id={id}
          label={labels.passkeyName}
          error={invalid ? labels.passkeyNameRequired : undefined}
        >
          <Input
            id={id}
            name="passkey-name"
            ref={input}
            autoComplete="off"
            value={name}
            maxLength={64}
            readOnly={action.pending}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? `${id}-error` : undefined}
            onChange={(event) => {
              setName(event.target.value)
              setInvalid(false)
              action.reset()
            }}
          />
        </Account01Field>
        <Account01Error>{action.error}</Account01Error>
        <Account01DialogFooter labels={labels} pending={action.pending}>
          <Account01Submit
            type="submit"
            pending={action.pending}
            labels={labels}
          >
            {labels.save}
          </Account01Submit>
        </Account01DialogFooter>
      </form>
    </Account01Dialog>
  )
}

export { Account01AuthenticatorDialog, Account01PasskeyNameDialog }
