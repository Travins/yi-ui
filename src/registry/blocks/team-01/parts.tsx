"use client"

import * as React from "react"
import { LoaderCircle } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { BarSelect } from "@/registry/ui/bar-select/bar-select"
import { initials } from "@/registry/ui/member-picker/org"
import { MemberPicker } from "@/registry/ui/member-picker/member-picker"
import { useTeam } from "./context"
import type { TeamMember, TeamRole } from "./types"

function TeamAvatar({ member }: { member: TeamMember }) {
  return (
    <Avatar aria-hidden="true" data-slot="team-avatar">
      {member.avatar && <AvatarImage src={member.avatar} alt="" />}
      <AvatarFallback className="bg-primary/10 text-xs font-medium text-foreground">
        {initials(member.name)}
      </AvatarFallback>
    </Avatar>
  )
}

/** 提交按钮：等待时文字换成「正在提交」，宽度不变。 */
function SubmitButton({
  pending,
  disabled,
  children,
  ...props
}: React.ComponentProps<typeof Button> & { pending: boolean }) {
  const { labels } = useTeam()
  return (
    <Button
      type="submit"
      disabled={pending || disabled}
      aria-busy={pending || undefined}
      {...props}
    >
      <span className="inline-grid place-items-center *:col-start-1 *:row-start-1">
        <span
          aria-hidden={pending || undefined}
          className={pending ? "invisible" : undefined}
        >
          {children}
        </span>
        <span
          aria-hidden={!pending || undefined}
          className={pending ? "inline-flex items-center gap-1.5" : "invisible"}
        >
          <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
          {labels.busy}
        </span>
      </span>
    </Button>
  )
}

function FormError({ children, id }: { children?: string; id?: string }) {
  if (!children) return null
  return (
    <p
      data-slot="team-error"
      id={id}
      role="alert"
      className="text-sm wrap-break-word text-destructive"
    >
      {children}
    </p>
  )
}

function RoleField({
  value,
  onValueChange,
  disabled,
}: {
  value: TeamRole
  onValueChange: (value: TeamRole) => void
  disabled?: boolean
}) {
  const { labels, overrides, roles } = useTeam()
  // 当前角色可能高于自己能授予的范围，仍要显示出来
  const options = roles.includes(value) ? roles : [value, ...roles]
  return (
    <BarSelect
      data-slot="team-role-field"
      label={labels.role}
      clearable={false}
      disabled={disabled}
      value={value}
      description={labels.roleNotes[value]}
      labels={overrides?.select}
      options={options.map((role) => ({
        value: role,
        label: labels.roleNames[role],
      }))}
      onValueChange={(next) => {
        if (next) onValueChange(next as TeamRole)
      }}
    />
  )
}

function DepartmentField({
  value,
  onValueChange,
  disabled,
  error,
}: {
  value: string[]
  onValueChange: (value: string[]) => void
  disabled?: boolean
  error?: string
}) {
  const { data, labels, overrides } = useTeam()
  return (
    <MemberPicker
      data-slot="team-department-field"
      data={data}
      select="department"
      multiple
      label={labels.department}
      placeholder={labels.noDepartment}
      disabled={disabled}
      error={error}
      labels={overrides?.picker}
      value={value}
      onValueChange={onValueChange}
    />
  )
}

export { DepartmentField, FormError, RoleField, SubmitButton, TeamAvatar }
