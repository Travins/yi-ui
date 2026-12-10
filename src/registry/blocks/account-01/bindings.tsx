import { Fingerprint, Mail, Smartphone } from "lucide-react"
import { useId, useState } from "react"

import { Button } from "@/components/ui/button"
import { maskIdNumber } from "@/registry/ui/id-number-input/id-number-input"
import { maskPhone } from "@/registry/ui/phone-input/phone-input"

import { Account01ContactDialog } from "./contact-dialog"
import { useAccount01 } from "./context"
import {
  Account01Confirm,
  Account01Error,
  Account01Group,
  Account01Row,
  Account01Submit,
} from "./parts"
import type { Account01Connection } from "./types"
import {
  countLoginMethods,
  maskEmail,
  message,
  useAccountAction,
} from "./utils"

function Account01Bindings({ resendSeconds }: { resendSeconds: number }) {
  const { account, labels, connections, callbacks } = useAccount01()
  const resend = useAccountAction(labels.error)
  const verify = useAccountAction(labels.error)
  const connectionAction = useAccountAction(labels.error)
  const [selected, setSelected] = useState<Account01Connection | null>(null)
  const [connectionErrorId, setConnectionErrorId] = useState<string | null>(
    null,
  )
  const lastMethod = countLoginMethods(account, connections) <= 1

  return (
    <div data-slot="account-01-bindings" className="grid gap-5">
      <div className="divide-y divide-edge border-y border-edge">
        <Account01Row
          icon={Smartphone}
          title={labels.phone}
          detail={
            account.phone ? (
              <span className="font-mono">
                {maskPhone(account.phone, "••••")}
              </span>
            ) : (
              labels.unbound
            )
          }
          actions={
            <Account01ContactDialog
              kind="phone"
              bound={Boolean(account.phone)}
              resendSeconds={resendSeconds}
            />
          }
        />
        <Account01Row
          icon={Mail}
          title={labels.email}
          detail={
            account.email ? (
              <>
                <span className="font-mono">
                  {maskEmail(account.email.address)}
                </span>
                <span className="ms-2">
                  {account.email.verified ? labels.verified : labels.unverified}
                </span>
              </>
            ) : (
              labels.unbound
            )
          }
          actions={
            <>
              <Account01ContactDialog
                kind="email"
                bound={Boolean(account.email)}
                resendSeconds={resendSeconds}
              />
              {account.email && !account.email.verified ? (
                <Account01Submit
                  type="button"
                  variant="ghost"
                  pending={resend.pending}
                  labels={labels}
                  onClick={() => {
                    const address = account.email?.address
                    if (address)
                      void resend.run(() =>
                        callbacks.onResendEmailVerification({ address }),
                      )
                  }}
                >
                  {labels.resendEmail}
                </Account01Submit>
              ) : null}
            </>
          }
        />
      </div>
      <Account01Error>{resend.error}</Account01Error>
      {resend.done && account.email && !account.email.verified ? (
        <p role="status" className="text-xs text-muted-foreground">
          {labels.emailSent}
        </p>
      ) : null}

      <Account01Group
        title={labels.connections}
        data-account-focus="connections"
        tabIndex={-1}
      >
        {connections.length ? (
          connections.map((connection) => (
            <Account01ConnectionRow
              key={connection.id}
              connection={connection}
              lastMethod={lastMethod}
              selected={selected?.id === connection.id}
              onSelect={setSelected}
              busy={connectionAction.pending}
              onRun={(operation) => {
                setConnectionErrorId(connection.id)
                return connectionAction.run(operation)
              }}
              onReset={connectionAction.reset}
              action={connectionAction}
              error={
                connectionErrorId === connection.id
                  ? connectionAction.error
                  : ""
              }
            />
          ))
        ) : (
          <p className="py-3 text-sm text-muted-foreground">
            {labels.noConnections}
          </p>
        )}
      </Account01Group>

      <Account01Group title={labels.identity}>
        <Account01Row
          icon={Fingerprint}
          title={
            account.identity ? labels.identityVerified : labels.identityPending
          }
          detail={
            account.identity ? (
              <>
                <span>{account.identity.maskedName}</span>
                <span className="ms-2 font-mono">
                  {maskIdNumber("idcard", account.identity.number)}
                </span>
              </>
            ) : null
          }
          actions={
            account.identity ? null : (
              <Account01Submit
                type="button"
                variant="outline"
                labels={labels}
                pending={verify.pending}
                onClick={() => {
                  void verify.run(callbacks.onStartVerification)
                }}
              >
                {labels.verifyIdentity}
              </Account01Submit>
            )
          }
        />
        <Account01Error>{verify.error}</Account01Error>
      </Account01Group>
    </div>
  )
}

function Account01ConnectionRow({
  connection,
  lastMethod,
  selected,
  onSelect,
  busy,
  onRun,
  onReset,
  action,
  error,
}: {
  connection: Account01Connection
  lastMethod: boolean
  selected: boolean
  onSelect: (connection: Account01Connection | null) => void
  busy: boolean
  onRun: ReturnType<typeof useAccountAction>["run"]
  onReset: () => void
  action: ReturnType<typeof useAccountAction>
  error: string
}) {
  const { callbacks, labels, updateConnections } = useAccount01()
  const { id, name, connected } = connection
  const why = useId()
  const blocked = connected && lastMethod
  const actionText = message(
    connected ? labels.disconnectProvider : labels.connectProvider,
    { provider: name },
  )

  async function changeConnection(connect: boolean) {
    if (!connect && blocked) return
    if (
      await onRun(async () => {
        await (connect ? callbacks.onConnect : callbacks.onDisconnect)({ id })
        updateConnections((previous) =>
          previous.map((item) =>
            item.id === id ? { ...item, connected: connect } : item,
          ),
        )
      })
    )
      onSelect(null)
  }

  return (
    <div data-slot="account-01-connection" data-connected={connected}>
      <Account01Row
        title={
          <span className="inline-flex max-w-full items-center gap-2">
            <span
              aria-hidden
              className="grid size-7 shrink-0 place-items-center rounded-md border border-edge bg-muted/50 text-xs"
            >
              {connection.initials || name.slice(0, 1)}
            </span>
            <span className="min-w-0 wrap-anywhere">{name}</span>
          </span>
        }
        detail={
          <>
            <span>{connected ? labels.connected : labels.unbound}</span>
            {blocked ? (
              <span id={why} className="block">
                {labels.lastLoginMethod}
              </span>
            ) : null}
          </>
        }
        actions={
          <>
            {connected ? (
              <Account01Confirm
                open={selected}
                onOpenChange={(open) => {
                  if (busy) return
                  onReset()
                  onSelect(open && !blocked ? connection : null)
                }}
                trigger={
                  <Button
                    type="button"
                    variant="outline"
                    aria-label={actionText}
                    aria-disabled={blocked || undefined}
                    aria-describedby={blocked ? why : undefined}
                  >
                    {labels.disconnect}
                  </Button>
                }
                title={actionText}
                description={message(labels.disconnectDescription, {
                  provider: name,
                })}
                labels={labels}
                action={action}
                confirm={() => {
                  void changeConnection(false)
                }}
                destructive
              />
            ) : (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                aria-label={actionText}
                onClick={() => {
                  void changeConnection(true)
                }}
              >
                {labels.connect}
              </Button>
            )}
          </>
        }
      />
      {!selected ? <Account01Error>{error}</Account01Error> : null}
    </div>
  )
}

export { Account01Bindings }
