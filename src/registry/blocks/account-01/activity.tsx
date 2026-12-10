import {
  AlertTriangle,
  Monitor,
  ShieldCheck,
  Smartphone,
  Tablet,
} from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Timeline,
  TimelineConnector,
  TimelineContent,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from "@/registry/ui/timeline/timeline"

import { useAccount01 } from "./context"
import { Account01Confirm, Account01Group, Account01Row } from "./parts"
import type { Account01Login, Account01Session } from "./types"
import { formatDate, maskIp, message, useAccountAction } from "./utils"

const DEVICE_ICONS = {
  desktop: Monitor,
  mobile: Smartphone,
  tablet: Tablet,
} as const

function Account01Sessions() {
  const { labels, sessions, callbacks, updateSessions } = useAccount01()
  const [open, setOpen] = useState(false)
  const action = useAccountAction(labels.error)
  const [busy, setBusy] = useState(false)
  const hasOthers = sessions.some((session) => !session.current)

  return (
    <Account01Group title={labels.sessions}>
      {sessions.length ? (
        sessions.map((session) => (
          <Account01SessionRow
            key={session.id}
            session={session}
            busy={busy || action.pending}
            onBusyChange={setBusy}
          />
        ))
      ) : (
        <p className="py-3 text-sm text-muted-foreground">
          {labels.noSessions}
        </p>
      )}
      <div className="pt-3">
        <Account01Confirm
          open={open}
          onOpenChange={(next) => {
            if (!action.pending && !busy) {
              action.reset()
              setOpen(next)
            }
          }}
          trigger={
            <Button
              type="button"
              variant="outline"
              disabled={!hasOthers || busy}
            >
              {labels.revokeOthers}
            </Button>
          }
          title={labels.revokeOthers}
          description={labels.revokeOthersDescription}
          labels={labels}
          action={action}
          destructive
          confirm={async () => {
            if (
              await action.run(async () => {
                if (
                  !(await callbacks.onReauthenticate("revoke-other-sessions"))
                )
                  return false
                await callbacks.onRevokeOtherSessions()
                updateSessions((previous) =>
                  previous.filter(({ current }) => current),
                )
              })
            )
              setOpen(false)
          }}
        />
      </div>
    </Account01Group>
  )
}

function Account01SessionRow({
  session,
  busy,
  onBusyChange,
}: {
  session: Account01Session
  busy: boolean
  onBusyChange: (next: boolean) => void
}) {
  const { labels, callbacks, locale, updateSessions } = useAccount01()
  const [open, setOpen] = useState(false)
  const action = useAccountAction(labels.error)

  return (
    <Account01Row
      data-slot="account-01-session"
      data-current={Boolean(session.current)}
      icon={DEVICE_ICONS[session.deviceType ?? "desktop"]}
      title={
        <>
          {session.device}
          {session.current ? (
            <span className="ms-2 rounded-sm bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
              {labels.current}
            </span>
          ) : null}
        </>
      }
      detail={
        <>
          <p>
            {[session.browser, session.region, maskIp(session.ip)]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p>
            {message(labels.activeAt, {
              date: formatDate(session.lastActiveAt, locale, true),
            })}
          </p>
        </>
      }
      actions={
        !session.current ? (
          <Account01Confirm
            open={open}
            onOpenChange={(next) => {
              if (!action.pending) {
                action.reset()
                setOpen(next)
              }
            }}
            trigger={
              <Button type="button" variant="outline" disabled={busy}>
                {labels.revoke}
              </Button>
            }
            title={labels.revokeSession}
            description={message(labels.revokeDescription, {
              device: session.device,
            })}
            labels={labels}
            action={action}
            destructive
            confirm={async () => {
              onBusyChange(true)
              try {
                if (
                  await action.run(async () => {
                    await callbacks.onRevokeSession({ id: session.id })
                    updateSessions((previous) =>
                      previous.filter(
                        ({ id, current }) => id !== session.id || current,
                      ),
                    )
                  })
                )
                  setOpen(false)
              } finally {
                onBusyChange(false)
              }
            }}
          />
        ) : null
      }
    />
  )
}

function Account01History({ history }: { history: readonly Account01Login[] }) {
  const { labels, locale } = useAccount01()
  const [expanded, setExpanded] = useState(false)
  const items = expanded ? history : history.slice(0, 3)

  return (
    <Account01Group title={labels.history}>
      {items.length ? (
        <Timeline className="py-3">
          {items.map((item, index) => (
            <TimelineItem key={item.id} data-unusual={Boolean(item.unusual)}>
              <TimelineMarker
                className={item.unusual ? "text-destructive" : undefined}
              >
                {item.unusual ? <AlertTriangle /> : <ShieldCheck />}
              </TimelineMarker>
              {index < items.length - 1 ? <TimelineConnector /> : null}
              <TimelineContent>
                <TimelineTitle className="wrap-anywhere">
                  {item.device} · {item.region}
                </TimelineTitle>
                <TimelineTime dateTime={new Date(item.at).toISOString()}>
                  {formatDate(item.at, locale, true)}
                </TimelineTime>
                {item.unusual ? (
                  <p className="text-xs font-medium text-destructive">
                    {labels.unusual}
                  </p>
                ) : null}
              </TimelineContent>
            </TimelineItem>
          ))}
        </Timeline>
      ) : (
        <p className="py-3 text-sm text-muted-foreground">{labels.noHistory}</p>
      )}
      {history.length > 3 ? (
        <div className="pt-3">
          <Button
            type="button"
            variant="outline"
            aria-expanded={expanded}
            onClick={() => setExpanded((previous) => !previous)}
          >
            {expanded ? labels.showLess : labels.showMore}
          </Button>
        </div>
      ) : null}
    </Account01Group>
  )
}

export { Account01History, Account01Sessions }
