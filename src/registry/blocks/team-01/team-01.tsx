"use client"

import * as React from "react"
import { UserPlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useControllableState } from "@/registry/hooks/use-controllable-state"
import {
  GridContainer,
  GridSection,
} from "@/registry/ui/grid-layout/grid-layout"
import { createOrgIndex, formatPath } from "@/registry/ui/member-picker/org"
import { SegmentedControl } from "@/registry/ui/segmented-control/segmented-control"
import {
  StatCard,
  StatLabel,
  StatValue,
} from "@/registry/ui/stat-card/stat-card"
import { DEFAULT_LABELS, ROLE_RANK } from "./config"
import { TeamContext, type TeamContextValue } from "./context"
import { TeamDialog, useTeamDialog } from "./dialogs"
import { Invites } from "./invites"
import { Members } from "./members"
import { SAMPLE_TEAM } from "./sample"
import {
  applyTeamAction,
  assignableRoles,
  blockReason,
  canInvite,
  inviteExpiry,
  usedSeats,
} from "./team"
import type { Team01Props, TeamAction, TeamData } from "./types"

function Summary({
  data,
  seats,
  labels,
}: {
  data: TeamData
  seats?: number
  labels: TeamContextValue["labels"]
}) {
  const used = usedSeats(data)
  const active = data.members.filter((member) => member.status === "active")
  const cells = [
    {
      label: labels.seats,
      value: seats === undefined ? used : `${used} / ${seats}`,
      note:
        seats === undefined
          ? labels.seatsUnlimited
          : labels.seatsLeft(seats - used),
    },
    {
      label: labels.managers,
      value: active.filter(
        (member) => ROLE_RANK[member.role] >= ROLE_RANK.admin,
      ).length,
      note: labels.managersNote,
    },
    {
      label: labels.suspendedCount,
      value: data.members.length - active.length,
      note: labels.suspendedNote,
    },
  ]
  return (
    <GridSection className="grid grid-cols-3 divide-x divide-dashed divide-edge">
      {cells.map(({ label, value, note }) => (
        <StatCard
          key={label}
          className="gap-2 rounded-none border-0 bg-transparent px-3 py-4 first:pl-4 sm:px-6 sm:py-5 sm:first:pl-6"
        >
          <StatLabel className="whitespace-normal">{label}</StatLabel>
          <StatValue
            value={value}
            className="text-xl whitespace-nowrap sm:text-2xl"
          />
          <p className="text-xs leading-5 text-muted-foreground">{note}</p>
        </StatCard>
      ))}
    </GridSection>
  )
}

/** 团队成员管理：成员与邀请列表、席位、部门和角色调整、停用与移除交接。 */
function Team01({
  data: dataProp,
  defaultData = SAMPLE_TEAM,
  onDataChange,
  currentUserId = "u1001",
  seats,
  handover = true,
  onAction,
  labels: overrides,
  className,
  ...props
}: Team01Props) {
  const labels = React.useMemo(
    () => ({ ...DEFAULT_LABELS, ...overrides }),
    [overrides],
  )
  const [data, setData] = useControllableState<TeamData>({
    prop: dataProp,
    defaultProp: defaultData,
    onChange: onDataChange,
  })
  const [view, setView] = React.useState("members")
  const [message, setMessage] = React.useState("")
  const dialog = useTeamDialog()
  const viewer = data.members.find((member) => member.id === currentUserId)

  // 提交要等接口返回，期间数据可能又变了，更新时以最新的为准
  const latest = React.useRef(data)
  React.useEffect(() => {
    latest.current = data
  })
  async function submit(action: TeamAction) {
    const result = await onAction?.(action)
    setData(
      result ??
        applyTeamAction(latest.current, action, {
          invitedBy: viewer?.name ?? "",
          expiresAt: inviteExpiry(),
        }),
    )
  }

  const departmentNames = React.useMemo(() => {
    const org = createOrgIndex({ departments: data.departments })
    return (ids: string[]) =>
      ids
        .flatMap((id) => {
          const path = org.departments.get(id)?.path
          return path ? [formatPath(org, path)] : []
        })
        .join("、") || labels.noDepartment
  }, [data.departments, labels.noDepartment])

  const context: TeamContextValue = {
    data,
    viewer,
    roles: assignableRoles(viewer),
    seatsLeft:
      seats === undefined ? Infinity : Math.max(0, seats - usedSeats(data)),
    handover,
    labels,
    overrides,
    blocked: (member, operation) => blockReason(viewer, member, operation),
    departmentNames,
    submit,
    notify: setMessage,
  }

  return (
    <TeamContext value={context}>
      <div
        {...props}
        data-slot="team-01"
        className={cn(
          "overflow-clip bg-background py-4 text-foreground sm:py-8",
          className,
        )}
      >
        <GridContainer className="[--grid-gutter:1rem] [--grid-width:76rem] sm:[--grid-gutter:3rem]">
          <GridSection
            topLine
            className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 sm:px-6"
          >
            <div className="min-w-0">
              <h1 className="text-xl font-semibold tracking-tight">
                {labels.title}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {labels.description}
              </p>
            </div>
            {canInvite(viewer) && (
              <Button
                type="button"
                size="lg"
                onClick={() => dialog.show({ kind: "invite" })}
              >
                <UserPlus aria-hidden="true" />
                {labels.invite}
              </Button>
            )}
          </GridSection>
          <Summary data={data} seats={seats} labels={labels} />
          <GridSection className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
            <SegmentedControl
              aria-label={labels.views}
              className="w-fit"
              value={view}
              onValueChange={setView}
              options={[
                {
                  value: "members",
                  label: `${labels.members} ${data.members.length}`,
                },
                {
                  value: "invites",
                  label: `${labels.invites} ${data.invites.length}`,
                },
              ]}
            />
            <p
              role="status"
              data-slot="team-message"
              className="text-xs text-muted-foreground"
            >
              {message}
            </p>
          </GridSection>
          <GridSection>
            {view === "members" ? <Members /> : <Invites />}
          </GridSection>
        </GridContainer>
        <TeamDialog dialog={dialog} onDone={() => setView("invites")} />
      </div>
    </TeamContext>
  )
}

export { Team01 }
export type {
  Team01Props,
  TeamAction,
  TeamData,
  TeamDepartment,
  TeamInvite,
  TeamMember,
  TeamRole,
  TeamStatus,
} from "./types"
