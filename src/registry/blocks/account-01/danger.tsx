import { Download, TriangleAlert } from "lucide-react"
import {
  useId,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from "react"

import { AlertDialogCancel } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useNow } from "@/registry/hooks/use-now"

import { DAY_MS } from "./config"
import { useAccount01 } from "./context"
import {
  Account01Confirm,
  Account01Error,
  Account01Field,
  Account01Row,
  Account01Submit,
  footerClass,
} from "./parts"
import { formatDate, formatNumber, message, useAccountAction } from "./utils"

function Account01Danger({
  coolingOffDays,
  exportId,
  setExportId,
}: {
  coolingOffDays: number
  exportId: string | null
  setExportId: Dispatch<SetStateAction<string | null>>
}) {
  const { account, callbacks, labels, locale, updateAccount } = useAccount01()
  const prepare = useAccountAction(labels.error)
  const download = useAccountAction(labels.error)
  const cancel = useAccountAction(labels.error)
  const scheduled = account.deletionScheduledAt
  const days = Math.max(1, Math.ceil(coolingOffDays))
  const exportAction = exportId === null ? prepare : download

  return (
    <div data-slot="account-01-danger" className="grid gap-5">
      <div className="border-y border-edge">
        <Account01Row
          icon={Download}
          title={labels.export}
          detail={
            <>
              <p>{labels.exportDescription}</p>
              <p role="status">
                {prepare.pending
                  ? labels.preparing
                  : exportId !== null
                    ? labels.exportReady
                    : null}
              </p>
              <Account01Error>{exportAction.error}</Account01Error>
            </>
          }
          actions={
            <Account01Submit
              type="button"
              labels={labels}
              pending={exportAction.pending}
              variant="outline"
              onClick={() => {
                if (exportId !== null)
                  void download.run(() =>
                    callbacks.onDownloadExport({ id: exportId }),
                  )
                else
                  void prepare.run(async () => {
                    const result = await callbacks.onPrepareExport()
                    setExportId(result.id)
                  })
              }}
            >
              {exportId !== null ? labels.download : labels.startExport}
            </Account01Submit>
          }
        />
      </div>
      <div className="rounded-lg border border-destructive/35 bg-destructive/5 px-3 sm:px-4">
        <Account01Row
          icon={TriangleAlert}
          title={scheduled !== null ? labels.coolingOff : labels.deleteAccount}
          detail={
            <>
              {scheduled !== null ? (
                <Account01CoolingOff scheduled={scheduled} />
              ) : (
                message(labels.deleteDescription, {
                  days: formatNumber(days, locale),
                })
              )}
              <Account01Error>{cancel.error}</Account01Error>
            </>
          }
          actions={
            scheduled !== null ? (
              <Account01CancelDeletion
                scheduled={scheduled}
                action={cancel}
                onCancel={() => {
                  void cancel.run(async () => {
                    await callbacks.onCancelDeletion()
                    updateAccount((previous) => ({
                      ...previous,
                      deletionScheduledAt: null,
                    }))
                  })
                }}
              />
            ) : (
              <Account01DeleteDialog coolingOffDays={days} />
            )
          }
        />
      </div>
    </div>
  )
}

function Account01CoolingOff({ scheduled }: { scheduled: number }) {
  const { labels, locale } = useAccount01()
  const now = useNow()
  const date = formatDate(scheduled, locale, true)
  const remaining = now === null ? null : Math.ceil((scheduled - now) / DAY_MS)
  return (
    <p data-slot="account-01-cooling-off" role="status">
      {remaining === null
        ? date
        : remaining <= 0
          ? labels.coolingOffEnded
          : message(labels.coolingOffRemaining, {
              days: formatNumber(remaining, locale),
              date,
            })}
    </p>
  )
}

function Account01CancelDeletion({
  scheduled,
  action,
  onCancel,
}: {
  scheduled: number
  action: ReturnType<typeof useAccountAction>
  onCancel: () => void
}) {
  const { labels } = useAccount01()
  const now = useNow()
  return (
    <Account01Submit
      type="button"
      labels={labels}
      pending={action.pending}
      disabled={now === null || now >= scheduled}
      variant="outline"
      onClick={onCancel}
    >
      {labels.cancelDeletion}
    </Account01Submit>
  )
}

function Account01DeleteDialog({ coolingOffDays }: { coolingOffDays: number }) {
  const { account, callbacks, labels, locale, updateAccount } = useAccount01()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState("")
  const [invalid, setInvalid] = useState(false)
  const action = useAccountAction(labels.error)
  const field = useRef<HTMLInputElement>(null)
  const id = useId()

  function changeOpen(next: boolean) {
    if (action.pending) return
    if (next) {
      setInput("")
      setInvalid(false)
      action.reset()
    }
    setOpen(next)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const username = account.profile.username
    if (!username || input !== username) {
      setInvalid(true)
      field.current?.focus()
      return
    }
    if (
      await action.run(async () => {
        if (!(await callbacks.onReauthenticate("delete-account"))) return false
        const { scheduledAt } = await callbacks.onScheduleDeletion({
          username,
          coolingOffDays,
        })
        updateAccount((previous) => ({
          ...previous,
          deletionScheduledAt: scheduledAt,
        }))
      })
    )
      setOpen(false)
  }

  return (
    <Account01Confirm
      open={open}
      onOpenChange={changeOpen}
      trigger={
        <Button type="button" variant="destructive">
          {labels.deleteAccount}
        </Button>
      }
      title={labels.deleteAccount}
      description={message(labels.deleteDescription, {
        days: formatNumber(coolingOffDays, locale),
      })}
      labels={labels}
    >
      <form
        data-slot="account-01-delete-form"
        onSubmit={submit}
        noValidate
        className="grid gap-4"
      >
        <ul className="grid list-disc gap-1 ps-4 text-sm leading-5 text-muted-foreground">
          <li>{labels.deleteConsequenceAccess}</li>
          <li>{labels.deleteConsequenceData}</li>
          <li>{labels.deleteConsequenceBindings}</li>
        </ul>
        <Account01Field
          id={id}
          label={message(labels.deleteConfirmation, {
            username: account.profile.username,
          })}
          error={invalid ? labels.deleteMismatch : undefined}
        >
          <Input
            id={id}
            name="confirm-username"
            ref={field}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={input}
            readOnly={action.pending}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? `${id}-error` : undefined}
            onChange={(event) => {
              setInput(event.target.value)
              setInvalid(false)
              action.reset()
            }}
          />
        </Account01Field>
        <Account01Error>{action.error}</Account01Error>
        <div className={footerClass}>
          <AlertDialogCancel disabled={action.pending}>
            {labels.cancel}
          </AlertDialogCancel>
          <Account01Submit
            type="submit"
            pending={action.pending}
            labels={labels}
            variant="destructive"
          >
            {labels.deleteAccount}
          </Account01Submit>
        </div>
      </form>
    </Account01Confirm>
  )
}

export { Account01Danger }
