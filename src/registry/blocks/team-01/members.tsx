"use client"

import * as React from "react"
import {
  Ban,
  Copy,
  FolderInput,
  Pencil,
  RotateCcw,
  UserCog,
  UserMinus,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/registry/blocks/data-table-01/data-table"
import {
  DataTableRowActions,
  type DataTableRowAction,
} from "@/registry/blocks/data-table-01/data-table-row-actions"
import type { DataTableHandle } from "@/registry/blocks/data-table-01/types"
import { BarSelect } from "@/registry/ui/bar-select/bar-select"
import { GridToolbarItem } from "@/registry/ui/grid-toolbar/grid-toolbar"
import { MemberPicker } from "@/registry/ui/member-picker/member-picker"
import { useMemberColumns } from "./columns"
import { ROLES, STATUSES } from "./config"
import { useTeam } from "./context"
import { TeamDialog, useTeamDialog, type MemberCommand } from "./dialogs"
import { MemberDetail } from "./member-detail"
import { canInvite, filterMembers, type TeamFilter } from "./team"
import type { TeamMember, TeamRole, TeamStatus } from "./types"

const getId = (member: TeamMember) => member.id
const EMPTY: TeamFilter = {
  keyword: "",
  status: null,
  roles: [],
  departmentIds: [],
  sort: null,
}

/** 批量按钮放在反色的操作坞里，窄屏只留图标。 */
function BulkButton({
  icon,
  label,
  ...props
}: React.ComponentProps<typeof Button> & {
  icon: React.ReactNode
  label: string
}) {
  return (
    <Button type="button" variant="ghost" aria-label={label} {...props}>
      {icon}
      <span data-label>{label}</span>
    </Button>
  )
}

function Members() {
  const { data, viewer, labels, overrides, blocked, notify } = useTeam()
  const apiRef = React.useRef<DataTableHandle>(null)
  const columns = useMemberColumns(apiRef)
  const dialog = useTeamDialog()
  const [filter, setFilter] = React.useState(EMPTY)
  const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 10,
  })
  const [selection, setSelection] = React.useState<Record<string, boolean>>({})
  // 拼音搜索和「含下级部门」表格不认识，所以筛选、排序和分页都在这里做
  const matching = React.useMemo(
    () => filterMembers(data, filter),
    [data, filter],
  )
  const lastPage = Math.max(
    0,
    Math.ceil(matching.length / pagination.pageSize) - 1,
  )
  // 移除成员后当前页可能已经不存在
  const pageIndex = Math.min(pagination.pageIndex, lastPage)
  const rows = matching.slice(
    pageIndex * pagination.pageSize,
    (pageIndex + 1) * pagination.pageSize,
  )
  const selected = data.members.filter((member) => selection[member.id])
  const manager = canInvite(viewer)

  function change(patch: Partial<TeamFilter>) {
    setFilter((current) => ({ ...current, ...patch }))
    setPagination((current) => ({ ...current, pageIndex: 0 }))
    // 看不见的人不应该留在批量操作里
    setSelection({})
  }
  async function copy(members: TeamMember[]) {
    const contacts = members.map((member) => member.email ?? member.phone ?? "")
    try {
      await navigator.clipboard.writeText(contacts.filter(Boolean).join("\n"))
      notify(labels.copied(contacts.length))
    } catch {
      notify(labels.copyFailed)
    }
  }
  function rowActions(member: TeamMember) {
    const open = (kind: MemberCommand) =>
      dialog.show({ kind, members: [member] })
    const actions: DataTableRowAction[] = [
      {
        label: labels.open,
        icon: <Pencil />,
        onSelect: () => apiRef.current?.openDetails(member.id),
      },
      {
        label: labels.copyContact,
        icon: <Copy />,
        onSelect: () => void copy([member]),
      },
    ]
    if (!blocked(member, "status"))
      actions.push(
        "separator",
        member.status === "active"
          ? {
              label: labels.suspend,
              icon: <Ban />,
              onSelect: () => open("suspend"),
            }
          : {
              label: labels.restore,
              icon: <RotateCcw />,
              onSelect: () => open("restore"),
            },
        {
          label: labels.remove,
          icon: <UserMinus />,
          destructive: true,
          onSelect: () => open("remove"),
        },
      )
    return (
      <DataTableRowActions
        label={member.name}
        labels={{ rowActions: labels.rowActions }}
        actions={actions}
      />
    )
  }
  const bulk = (kind: MemberCommand) => ({
    onClick: () => dialog.show({ kind, members: selected }),
  })

  return (
    <>
      <DataTable
        apiRef={apiRef}
        mode="manual"
        columns={columns}
        data={rows}
        rowCount={matching.length}
        getRowId={getId}
        filtered={!!filter.roles.length || !!filter.departmentIds.length}
        onClearFilters={() => change(EMPTY)}
        globalFilter={filter.keyword}
        onGlobalFilterChange={(keyword) => change({ keyword })}
        columnFilters={
          filter.status ? [{ id: "status", value: filter.status }] : []
        }
        onColumnFiltersChange={(filters) =>
          change({
            status:
              (filters.find(({ id }) => id === "status")?.value as
                TeamStatus | undefined) ?? null,
          })
        }
        statusFilter={{
          columnId: "status",
          options: [
            { value: "", label: labels.allStatuses },
            ...STATUSES.map((value) => ({
              value,
              label: labels.statusNames[value],
              tone:
                value === "active"
                  ? "var(--flow-green)"
                  : "var(--muted-foreground)",
            })),
          ],
        }}
        counts={Object.fromEntries(
          STATUSES.map((status) => [
            status,
            data.members.filter((member) => member.status === status).length,
          ]),
        )}
        sorting={
          filter.sort ? [{ id: filter.sort.field, desc: filter.sort.desc }] : []
        }
        onSortingChange={(sorting) => {
          const sort = sorting.at(-1)
          setFilter((current) => ({
            ...current,
            sort:
              sort?.id === "joinedAt" || sort?.id === "lastActiveAt"
                ? { field: sort.id, desc: sort.desc }
                : null,
          }))
        }}
        pagination={{ ...pagination, pageIndex }}
        onPaginationChange={setPagination}
        rowSelection={selection}
        onRowSelectionChange={setSelection}
        onSelectAll={() =>
          setSelection(
            Object.fromEntries(matching.map((member) => [member.id, true])),
          )
        }
        rowActions={rowActions}
        bulkActions={() => (
          <>
            {manager && (
              <>
                <BulkButton
                  icon={<FolderInput />}
                  label={labels.editDepartment}
                  {...bulk("department")}
                />
                <BulkButton
                  icon={<UserCog />}
                  label={labels.editRole}
                  {...bulk("role")}
                />
                <BulkButton
                  icon={<Ban />}
                  label={labels.suspend}
                  {...bulk("suspend")}
                />
                <BulkButton
                  icon={<UserMinus />}
                  label={labels.remove}
                  // 反色坞里混入背景色，亮暗两种模式都看得清
                  className="text-[color-mix(in_oklab,var(--destructive)_75%,var(--background))]!"
                  {...bulk("remove")}
                />
              </>
            )}
            {!manager && (
              <BulkButton
                icon={<Copy />}
                label={labels.copyContact}
                onClick={() => void copy(selected)}
              />
            )}
          </>
        )}
        labels={{
          dataset: labels.list,
          search: labels.search,
          searchField: labels.searchField,
          detailDescription: labels.detailDescription,
          ...overrides?.table,
        }}
        toolbar={
          <>
            <GridToolbarItem
              grow
              className="basis-0 @min-[40rem]:max-w-36 @min-[40rem]:basis-32"
            >
              <BarSelect
                multiple
                aria-label={labels.role}
                placeholder={labels.allRoles}
                value={filter.roles}
                labels={overrides?.select}
                options={ROLES.map((role) => ({
                  value: role,
                  label: labels.roleNames[role],
                }))}
                onValueChange={(roles) =>
                  change({ roles: roles as TeamRole[] })
                }
              />
            </GridToolbarItem>
            <GridToolbarItem
              grow
              className="basis-0 @min-[40rem]:max-w-52 @min-[40rem]:basis-40"
            >
              <MemberPicker
                data={data}
                select="department"
                multiple
                aria-label={labels.department}
                placeholder={labels.allDepartments}
                labels={overrides?.picker}
                value={filter.departmentIds}
                onValueChange={(departmentIds) => change({ departmentIds })}
              />
            </GridToolbarItem>
          </>
        }
        renderDetail={(row) => (
          <MemberDetail
            key={row.id}
            // 保存后这一行可能移出当前筛选，从完整名单里取最新资料
            member={data.members.find((item) => item.id === row.id) ?? row}
            onRemoved={() => apiRef.current?.closeDetails()}
          />
        )}
      />
      <TeamDialog dialog={dialog} onDone={() => setSelection({})} />
    </>
  )
}

export { Members }
