"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { StatBadge } from "@/registry/ui/stat-card/stat-card"
import { useAsyncAction, useTeam } from "./context"
import { TeamDialog, useTeamDialog, type MemberCommand } from "./dialogs"
import { DepartmentField, FormError, RoleField, SubmitButton } from "./parts"
import type { TeamMember } from "./types"

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section data-slot="team-detail-section" className="grid gap-3">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  )
}

function AccessForm({ member }: { member: TeamMember }) {
  const { labels, blocked, submit, notify } = useTeam()
  const { pending, error, setError, run } = useAsyncAction()
  const [role, setRole] = React.useState(member.role)
  const [departmentIds, setDepartmentIds] = React.useState(member.departmentIds)
  const roleBlocked = !!blocked(member, "role")
  const departmentBlocked = !!blocked(member, "department")
  const departmentsChanged =
    [...departmentIds].sort().join() !== [...member.departmentIds].sort().join()
  const changed = role !== member.role || departmentsChanged
  return (
    <form
      data-slot="team-access-form"
      noValidate
      className="grid gap-3"
      onSubmit={async (event) => {
        event.preventDefault()
        if (
          await run(() =>
            submit({
              type: "update",
              ids: [member.id],
              // 只提交改过的字段，不覆盖别人同时改动的另一项
              ...(role !== member.role && { role }),
              ...(departmentsChanged && {
                departmentIds,
                departmentMode: "replace" as const,
              }),
            }),
          )
        )
          notify(labels.saved)
      }}
    >
      <DepartmentField
        value={departmentIds}
        disabled={departmentBlocked || pending}
        onValueChange={(next) => {
          setDepartmentIds(next)
          setError("")
        }}
      />
      <RoleField
        value={role}
        disabled={roleBlocked || pending}
        onValueChange={(next) => {
          setRole(next)
          setError("")
        }}
      />
      <FormError>{error}</FormError>
      {!departmentBlocked && (
        <SubmitButton
          pending={pending}
          disabled={!changed}
          className="justify-self-end"
        >
          {labels.save}
        </SubmitButton>
      )}
    </form>
  )
}

function MemberDetail({
  member,
  onRemoved,
}: {
  member: TeamMember
  onRemoved: () => void
}) {
  const { labels, blocked } = useTeam()
  const dialog = useTeamDialog()
  const reason = blocked(member, "status")
  const facts = [
    [labels.contact, [member.email, member.phone].filter(Boolean).join(" / ")],
    [labels.joinedAt, member.joinedAt],
    [labels.lastActiveAt, member.lastActiveAt ?? labels.neverActive],
  ]
  const open = (kind: MemberCommand) => dialog.show({ kind, members: [member] })
  return (
    <div
      data-slot="team-member-detail"
      className="grid gap-6 border-t border-edge pt-5 text-sm"
    >
      <Section title={labels.profile}>
        <dl className="grid gap-2">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">{labels.status}</dt>
            <dd>
              <MemberStatus member={member} />
            </dd>
          </div>
          {member.title && (
            <div className="flex items-baseline justify-between gap-4">
              <dt className="shrink-0 text-muted-foreground">
                {labels.position}
              </dt>
              <dd className="min-w-0 text-right">{member.title}</dd>
            </div>
          )}
          {facts.map(
            ([label, value]) =>
              value && (
                <div
                  key={label}
                  className="flex items-baseline justify-between gap-4"
                >
                  <dt className="shrink-0 text-muted-foreground">{label}</dt>
                  <dd className="min-w-0 text-right font-mono text-xs break-all">
                    {value}
                  </dd>
                </div>
              ),
          )}
        </dl>
      </Section>
      <Section title={labels.access}>
        {/* 保存成功后以新数据为准，重新建立表单 */}
        <AccessForm
          key={`${member.role}/${member.departmentIds.join()}`}
          member={member}
        />
      </Section>
      {reason ? (
        <p className="text-xs leading-5 text-muted-foreground">
          {labels[reason]}
        </p>
      ) : (
        <Section title={labels.account}>
          <div className="flex flex-wrap gap-2">
            {member.status === "active" ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => open("suspend")}
              >
                {labels.suspend}
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => open("restore")}
              >
                {labels.restore}
              </Button>
            )}
            <Button
              type="button"
              variant="destructive"
              onClick={() => open("remove")}
            >
              {labels.remove}
            </Button>
          </div>
        </Section>
      )}
      <TeamDialog
        dialog={dialog}
        onDone={({ kind }) => {
          if (kind === "remove") onRemoved()
        }}
      />
    </div>
  )
}

function MemberStatus({ member }: { member: TeamMember }) {
  const { labels } = useTeam()
  return (
    <StatBadge tone={member.status === "active" ? "green" : "muted"}>
      {labels.statusNames[member.status]}
    </StatBadge>
  )
}

export { MemberDetail, MemberStatus }
