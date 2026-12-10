import { Fingerprint, LockKeyhole, ShieldCheck } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"

import { Account01AuthenticatorDialog } from "./credential-dialogs"
import { Account01History, Account01Sessions } from "./activity"
import { Account01Passkeys, Account01Recovery } from "./factors"
import { Account01PasswordDialog } from "./password-dialog"
import { useAccount01 } from "./context"
import { Account01Confirm, Account01Group, Account01Row } from "./parts"
import type { Account01Login } from "./types"
import {
  countLoginMethods,
  formatDate,
  message,
  useAccountAction,
} from "./utils"

function Account01Security({
  history,
}: {
  history: readonly Account01Login[]
}) {
  const {
    account,
    callbacks,
    labels,
    locale,
    connections,
    navigate,
    updateAccount,
  } = useAccount01()
  const [disabling, setDisabling] = useState(false)
  const disable = useAccountAction(labels.error)
  const advice = [
    {
      show: (account.password?.strength ?? 0) < 3,
      label: labels.improvePassword,
      section: "security",
      target: "password",
    },
    {
      show: !account.authenticatorEnabled,
      label: labels.improveTwoFactor,
      section: "security",
      target: "factors",
    },
    {
      show: countLoginMethods(account, connections) < 2,
      label: labels.improveBindings,
      section: "bindings",
      target: "connections",
    },
  ] as const
  const suggestions = advice.filter(({ show }) => show)
  const level =
    suggestions.length === 0
      ? labels.high
      : suggestions.length === 3
        ? labels.low
        : labels.medium

  return (
    <div data-slot="account-01-security" className="grid gap-5">
      <div
        data-slot="account-01-security-summary"
        className="grid gap-2 rounded-lg border border-edge bg-primary/5 p-3"
      >
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <ShieldCheck aria-hidden className="size-4 text-primary" />
          <span>{labels.securityLevel}</span>
          <strong className="rounded-sm bg-primary/10 px-2 py-0.5 text-xs text-primary">
            {level}
          </strong>
        </div>
        {suggestions.length ? (
          <div className="flex flex-wrap gap-1.5">
            {suggestions.map(({ label, section, target }) => (
              <Button
                key={target}
                type="button"
                size="sm"
                variant="ghost"
                className="whitespace-normal text-primary"
                onClick={() => navigate(section, target)}
              >
                {label}
              </Button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">{labels.securityGood}</p>
        )}
      </div>
      <div className="border-y border-edge">
        <Account01Row
          data-account-focus="password"
          tabIndex={-1}
          className="focus-visible:ring-3 focus-visible:ring-ring/50"
          title={labels.password}
          icon={LockKeyhole}
          detail={
            account.password
              ? message(labels.passwordChanged, {
                  date: formatDate(account.password.updatedAt, locale),
                })
              : labels.unbound
          }
          actions={<Account01PasswordDialog />}
        />
      </div>
      <Account01Group
        title={labels.factors}
        data-account-focus="factors"
        tabIndex={-1}
      >
        <Account01Row
          title={labels.authenticator}
          icon={Fingerprint}
          detail={
            account.authenticatorEnabled
              ? labels.authenticatorOn
              : labels.authenticatorOff
          }
          actions={
            account.authenticatorEnabled ? (
              <Account01Confirm
                open={disabling}
                onOpenChange={(open) => {
                  if (!disable.pending) {
                    disable.reset()
                    setDisabling(open)
                  }
                }}
                trigger={
                  <Button type="button" variant="outline">
                    {labels.disableAuthenticator}
                  </Button>
                }
                title={labels.disableAuthenticator}
                description={labels.disableAuthenticatorDescription}
                labels={labels}
                action={disable}
                confirm={async () => {
                  if (
                    await disable.run(async () => {
                      if (
                        !(await callbacks.onReauthenticate(
                          "disable-authenticator",
                        ))
                      )
                        return false
                      await callbacks.onDisableAuthenticator()
                      updateAccount((previous) => ({
                        ...previous,
                        authenticatorEnabled: false,
                      }))
                    })
                  )
                    setDisabling(false)
                }}
                destructive
              />
            ) : (
              <Account01AuthenticatorDialog />
            )
          }
        />
        <Account01Passkeys />
        <Account01Recovery />
      </Account01Group>
      <Account01Sessions />
      <Account01History history={history} />
    </div>
  )
}

export { Account01Security }
