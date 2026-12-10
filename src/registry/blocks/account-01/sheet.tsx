import {
  AlertTriangle,
  Check,
  Copy,
  Link2,
  ShieldCheck,
  UserRound,
} from "lucide-react"
import { useState, type ReactNode } from "react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { SegmentedControl } from "@/registry/ui/segmented-control/segmented-control"

import { SECTIONS, type Account01Labels } from "./config"
import { Account01Error } from "./parts"
import type { Account01Data, Account01Section } from "./types"
import { formatDate, formatNumber, message, useAccountAction } from "./utils"

const ICONS = {
  profile: UserRound,
  bindings: Link2,
  security: ShieldCheck,
  danger: AlertTriangle,
}

function Account01Avatar({
  profile,
  className,
}: {
  profile: Account01Data["profile"]
  className?: string
}) {
  return (
    <Avatar
      data-slot="account-01-avatar"
      className={cn("size-14 rounded-xl border border-edge", className)}
      aria-hidden
    >
      {profile.avatarUrl ? (
        <AvatarImage src={profile.avatarUrl} alt="" />
      ) : null}
      <AvatarFallback className="rounded-xl bg-primary/10 text-base font-semibold text-primary">
        {profile.nickname.trim().slice(0, 1) || (
          <UserRound className="size-5" />
        )}
      </AvatarFallback>
    </Avatar>
  )
}

function Account01Summary({
  account,
  labels,
  locale,
  navigate,
}: {
  account: Account01Data
  labels: Account01Labels
  locale: string
  navigate: (section: Account01Section, target?: string) => void
}) {
  const { profile } = account
  const fields = [
    { key: "avatar", filled: Boolean(profile.avatarUrl) },
    { key: "nickname", filled: Boolean(profile.nickname.trim()) },
    { key: "username", filled: Boolean(profile.username) },
    { key: "bio", filled: Boolean(profile.bio.trim()) },
    { key: "region", filled: Boolean(profile.regionCode) },
    { key: "website", filled: Boolean(profile.website) },
  ] as const
  const missing = fields.find(({ filled }) => !filled)
  const filled = fields.filter((field) => field.filled).length
  const copy = useAccountAction(labels.copyFailed)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const copied = copiedId === account.id

  return (
    <header
      data-slot="account-01-summary"
      className="grid gap-5 px-4 py-5 sm:px-6 @min-[48rem]:grid-cols-[minmax(0,1fr)_14rem] @min-[48rem]:items-center"
    >
      <div className="flex min-w-0 items-start gap-3 sm:gap-4">
        <Account01Avatar profile={profile} />
        <div className="min-w-0">
          <h1 className="text-xs font-medium text-muted-foreground">
            {labels.title}
          </h1>
          <p className="mt-1 text-xl leading-tight font-semibold tracking-tight wrap-anywhere">
            {profile.nickname || labels.noNickname}
          </p>
          {profile.username ? (
            <p
              translate="no"
              className="mt-1 font-mono text-xs wrap-anywhere text-muted-foreground"
            >
              @{profile.username}
            </p>
          ) : null}
          <dl className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <div className="flex min-w-0 items-center gap-1.5">
              <dt className="shrink-0">{labels.accountId}</dt>
              <dd
                translate="no"
                className="font-mono break-all text-foreground"
              >
                {account.id}
              </dd>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={labels.copyId}
                title={labels.copyId}
                onClick={() => {
                  const id = account.id
                  void copy.run(async () => {
                    if (navigator.clipboard) {
                      await navigator.clipboard.writeText(id)
                    } else {
                      const previous = document.activeElement
                      const field = document.createElement("textarea")
                      field.value = id
                      field.readOnly = true
                      field.className = "sr-only"
                      document.body.append(field)
                      try {
                        field.select()
                        if (!document.execCommand("copy"))
                          throw new Error(labels.copyFailed)
                      } finally {
                        field.remove()
                        if (previous instanceof HTMLElement) previous.focus()
                      }
                    }
                    setCopiedId(id)
                  })
                }}
              >
                {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
              </Button>
              <span className="sr-only" role="status">
                {copied ? labels.copied : null}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <dt>{labels.created}</dt>
              <dd className="font-mono text-foreground">
                <time dateTime={new Date(account.createdAt).toISOString()}>
                  {formatDate(account.createdAt, locale)}
                </time>
              </dd>
            </div>
          </dl>
          <Account01Error>{copy.error}</Account01Error>
        </div>
      </div>
      <div className="min-w-0 rounded-lg border border-edge bg-muted/30 px-3 py-2">
        <div className="flex min-h-7 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
          <span className="font-medium">{labels.completeness}</span>
          <span className="font-mono text-muted-foreground tabular-nums">
            {message(labels.completenessCount, {
              count: formatNumber(filled, locale),
              total: formatNumber(fields.length, locale),
            })}
          </span>
        </div>
        <div className="grid grid-cols-6 gap-1 py-1" aria-hidden>
          {fields.map(({ key }, index) => (
            <span
              key={key}
              className={cn(
                "h-1 rounded-full",
                index < filled ? "bg-primary" : "bg-edge",
              )}
            />
          ))}
        </div>
        {missing ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="-ms-2 mt-1 max-w-full whitespace-normal text-primary"
            onClick={() => navigate("profile", missing.key)}
          >
            {message(labels.completenessNext, { field: labels[missing.key] })}
          </Button>
        ) : null}
      </div>
    </header>
  )
}

function Account01Nav({
  section,
  labels,
  navigate,
}: {
  section: Account01Section
  labels: Account01Labels
  navigate: (section: Account01Section) => void
}) {
  return (
    <>
      <nav
        data-slot="account-01-nav"
        aria-label={labels.nav}
        className="hidden w-44 shrink-0 flex-col gap-1 px-3 py-5 @min-[48rem]:flex"
      >
        {SECTIONS.map((id) => {
          const Icon = ICONS[id]
          return (
            <Button
              key={id}
              type="button"
              variant="ghost"
              aria-current={section === id ? "true" : undefined}
              className="justify-start text-muted-foreground aria-[current=true]:bg-primary/10 aria-[current=true]:text-primary"
              onClick={() => navigate(id)}
            >
              <Icon aria-hidden />
              {labels[id]}
            </Button>
          )
        })}
      </nav>
      <div
        data-slot="account-01-tabs"
        className="min-w-0 border-b border-edge px-4 py-3 @min-[48rem]:hidden"
      >
        <SegmentedControl
          aria-label={labels.nav}
          value={section}
          onValueChange={(next) => {
            const selected = SECTIONS.find((id) => id === next)
            if (selected) navigate(selected)
          }}
          tone="primary"
          options={SECTIONS.map((id) => ({
            value: id,
            label: (
              <>
                <span aria-hidden="true">{labels[`${id}Short`]}</span>
                <span className="sr-only">{labels[id]}</span>
              </>
            ),
          }))}
        />
      </div>
    </>
  )
}

function Account01Panel({
  section,
  labels,
  headingId,
  children,
}: {
  section: Account01Section
  labels: Account01Labels
  headingId: string
  children: ReactNode
}) {
  return (
    <section
      data-slot="account-01-section"
      data-section={section}
      aria-labelledby={headingId}
      className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-5"
    >
      <header>
        <h2
          id={headingId}
          data-account-focus="heading"
          tabIndex={-1}
          className="text-lg font-semibold tracking-tight focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {labels[section]}
        </h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          {labels[`${section}Description`]}
        </p>
      </header>
      {children}
    </section>
  )
}

export { Account01Avatar, Account01Nav, Account01Panel, Account01Summary }
