"use client"

import * as React from "react"
import { Mail, Smartphone } from "lucide-react"
import { Button } from "@/components/ui/button"
import { StatBadge } from "@/registry/ui/stat-card/stat-card"
import { useAsyncAction, useTeam } from "./context"
import { FormError } from "./parts"
import { canInvite } from "./team"
import type { TeamInvite } from "./types"

function InviteRow({
  invite,
  onRevoked,
}: {
  invite: TeamInvite
  onRevoked: () => void
}) {
  const { labels, roles, seatsLeft, viewer, departmentNames, submit, notify } =
    useTeam()
  const { pending, error, setError, run } = useAsyncAction()
  // 不能处理角色比自己高的邀请
  const manageable = canInvite(viewer) && roles.includes(invite.role)
  const Icon = invite.contact.includes("@") ? Mail : Smartphone
  return (
    <li
      data-slot="team-invite"
      className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-dashed border-edge px-4 py-3 last:border-b-0 sm:px-6"
    >
      <span
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-md border border-edge bg-muted/50 text-muted-foreground"
      >
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1 basis-52">
        <p className="flex items-center gap-2 text-sm">
          <span className="min-w-0 truncate font-mono">{invite.contact}</span>
          {invite.expired && (
            <StatBadge tone="muted">{labels.expired}</StatBadge>
          )}
        </p>
        <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
          {[
            labels.roleNames[invite.role],
            departmentNames(invite.departmentIds),
            labels.invitedBy(invite.invitedBy),
            !invite.expired && labels.expiresAt(invite.expiresAt),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <FormError>{error}</FormError>
      </div>
      {manageable && (
        // 窄屏换到第二行时与文字对齐
        <div className="ml-12 flex gap-2 sm:ml-0">
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            aria-label={labels.resendTo(invite.contact)}
            onClick={async () => {
              // 失效的邀请不占席位，重新发送后会占用一个
              if (invite.expired && seatsLeft < 1)
                return setError(labels.seatsExceeded(0))
              if (await run(() => submit({ type: "resend", id: invite.id })))
                notify(labels.resent)
            }}
          >
            {labels.resend}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            aria-label={labels.revokeOf(invite.contact)}
            onClick={async () => {
              if (await run(() => submit({ type: "revoke", id: invite.id }))) {
                notify(labels.revoked)
                onRevoked()
              }
            }}
          >
            {labels.revoke}
          </Button>
        </div>
      )}
    </li>
  )
}

function Invites() {
  const { data, labels } = useTeam()
  const ref = React.useRef<HTMLDivElement>(null)
  return (
    <div
      ref={ref}
      tabIndex={-1}
      data-slot="team-invites"
      className="outline-none"
    >
      {data.invites.length ? (
        <ul aria-label={labels.invites}>
          {data.invites.map((invite) => (
            <InviteRow
              key={invite.id}
              invite={invite}
              // 撤回的那一行会消失，焦点留在列表上
              onRevoked={() => ref.current?.focus()}
            />
          ))}
        </ul>
      ) : (
        <p className="bg-dots px-4 py-16 text-center text-sm text-muted-foreground">
          {labels.noInvites}
        </p>
      )}
    </div>
  )
}

export { Invites }
