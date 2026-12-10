import { KeyRound } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { DialogClose } from "@/components/ui/dialog"

import { useAccount01 } from "./context"
import { Account01PasskeyNameDialog } from "./credential-dialogs"
import {
  Account01Confirm,
  Account01Dialog,
  Account01Error,
  Account01Row,
  Account01Submit,
  footerClass,
} from "./parts"
import type { Account01Passkey } from "./types"
import { formatDate, formatNumber, message, useAccountAction } from "./utils"

function Account01Passkeys() {
  const { passkeys, callbacks, labels, updatePasskeys } = useAccount01()
  const [adding, setAdding] = useState(false)
  const action = useAccountAction(labels.error)

  return (
    <div data-slot="account-01-passkeys" className="py-1">
      <Account01Row
        title={labels.passkeys}
        icon={KeyRound}
        detail={passkeys.length ? undefined : labels.noPasskeys}
        actions={
          <Account01Confirm
            open={adding}
            onOpenChange={(open) => {
              if (!action.pending) {
                action.reset()
                setAdding(open)
              }
            }}
            title={labels.addPasskey}
            description={labels.addPasskeyDescription}
            labels={labels}
            action={action}
            trigger={
              <Button type="button" variant="outline">
                {labels.addPasskey}
              </Button>
            }
            confirm={async () => {
              if (
                await action.run(async () => {
                  const key = await callbacks.onAddPasskey()
                  updatePasskeys((previous) =>
                    previous.some(({ id }) => id === key.id)
                      ? previous.map((item) =>
                          item.id === key.id ? key : item,
                        )
                      : [...previous, key],
                  )
                })
              )
                setAdding(false)
            }}
          />
        }
      />
      <div className="divide-y divide-edge sm:ps-11">
        {passkeys.map((passkey) => (
          <Account01PasskeyRow key={passkey.id} passkey={passkey} />
        ))}
      </div>
    </div>
  )
}

function Account01PasskeyRow({ passkey }: { passkey: Account01Passkey }) {
  const { callbacks, labels, locale, updatePasskeys } = useAccount01()
  const [open, setOpen] = useState(false)
  const action = useAccountAction(labels.error)
  const description = (
    <>
      <span>
        {message(labels.passkeyAdded, {
          date: formatDate(passkey.addedAt, locale),
        })}
      </span>
      <span className="ms-2">
        {passkey.lastUsedAt === null
          ? labels.neverUsed
          : message(labels.passkeyUsed, {
              date: formatDate(passkey.lastUsedAt, locale, true),
            })}
      </span>
    </>
  )

  return (
    <Account01Row
      title={passkey.name}
      detail={description}
      actions={
        <>
          <Account01PasskeyNameDialog passkey={passkey} />
          <Account01Confirm
            open={open}
            onOpenChange={(next) => {
              if (!action.pending) {
                action.reset()
                setOpen(next)
              }
            }}
            trigger={
              <Button type="button" variant="outline">
                {labels.remove}
              </Button>
            }
            title={labels.deletePasskey}
            description={message(labels.deletePasskeyDescription, {
              name: passkey.name,
            })}
            labels={labels}
            action={action}
            destructive
            confirm={async () => {
              if (
                await action.run(async () => {
                  if (!(await callbacks.onReauthenticate("delete-passkey")))
                    return false
                  await callbacks.onDeletePasskey({ id: passkey.id })
                  updatePasskeys((previous) =>
                    previous.filter(({ id }) => id !== passkey.id),
                  )
                })
              )
                setOpen(false)
            }}
          />
        </>
      }
    />
  )
}

function Account01Recovery() {
  const { labels, locale, account, callbacks, updateAccount } = useAccount01()
  const [open, setOpen] = useState(false)
  const [codes, setCodes] = useState<string[] | null>(null)
  const action = useAccountAction(labels.error)

  return (
    <Account01Row
      title={labels.recovery}
      detail={message(labels.recoveryRemaining, {
        count: formatNumber(account.recoveryCodesRemaining, locale),
      })}
      actions={
        <Account01Dialog
          open={open}
          onOpenChange={(next) => {
            if (action.pending) return
            setCodes(null)
            action.reset()
            setOpen(next)
          }}
          trigger={
            <Button type="button" variant="outline">
              {labels.regenerate}
            </Button>
          }
          title={labels.regenerateTitle}
          description={
            codes ? labels.recoveryReady : labels.regenerateDescription
          }
        >
          {codes ? (
            <>
              <ul
                className="grid gap-1 rounded-md bg-muted p-3 font-mono text-sm break-all sm:grid-cols-2"
                aria-live="polite"
              >
                {codes.map((code) => (
                  <li key={code} translate="no">
                    {code}
                  </li>
                ))}
              </ul>
              <div className={footerClass}>
                <DialogClose
                  render={<Button type="button" variant="outline" />}
                >
                  {labels.close}
                </DialogClose>
              </div>
            </>
          ) : (
            <>
              <Account01Error>{action.error}</Account01Error>
              <div className={footerClass}>
                <DialogClose
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      disabled={action.pending}
                    />
                  }
                >
                  {labels.cancel}
                </DialogClose>
                <Account01Submit
                  type="button"
                  pending={action.pending}
                  labels={labels}
                  onClick={() => {
                    void action.run(async () => {
                      if (
                        !(await callbacks.onReauthenticate(
                          "regenerate-recovery-codes",
                        ))
                      )
                        return false
                      const result = await callbacks.onRegenerateRecoveryCodes()
                      setCodes(result.codes)
                      updateAccount((previous) => ({
                        ...previous,
                        recoveryCodesRemaining: result.codes.length,
                      }))
                    })
                  }}
                >
                  {labels.regenerate}
                </Account01Submit>
              </div>
            </>
          )}
        </Account01Dialog>
      }
    />
  )
}

export { Account01Passkeys, Account01Recovery }
