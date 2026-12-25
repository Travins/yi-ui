"use client"

import * as React from "react"
import type {
  DataTableColumn,
  DataTableHandle,
} from "@/registry/blocks/data-table-01/types"
import { useTeam } from "./context"
import { MemberStatus } from "./member-detail"
import { TeamAvatar } from "./parts"
import type { TeamMember } from "./types"

function useMemberColumns(apiRef: React.RefObject<DataTableHandle | null>) {
  const { labels, viewer, departmentNames } = useTeam()
  const viewerId = viewer?.id
  return React.useMemo<DataTableColumn<TeamMember>[]>(
    () => [
      {
        accessorKey: "name",
        header: labels.name,
        enableSorting: false,
        size: 236,
        cell: ({ row: { original: member } }) => (
          <button
            type="button"
            aria-label={labels.openMember(member.name)}
            onClick={() => apiRef.current?.openDetails(member.id)}
            className="flex max-w-full min-w-0 items-center gap-2.5 rounded-md text-left outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
          >
            <TeamAvatar member={member} />
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 font-medium">
                <span className="truncate">{member.name}</span>
                {member.id === viewerId && (
                  <span className="shrink-0 rounded-sm bg-muted px-1 text-[10px] leading-4 font-normal text-muted-foreground">
                    {labels.you}
                  </span>
                )}
              </span>
              <span className="block truncate font-mono text-[11px] text-muted-foreground">
                {member.email ?? member.phone}
              </span>
            </span>
          </button>
        ),
      },
      {
        accessorKey: "status",
        header: labels.status,
        enableSorting: false,
        size: 92,
        cell: ({ row }) => <MemberStatus member={row.original} />,
      },
      {
        accessorKey: "role",
        header: labels.role,
        enableSorting: false,
        size: 92,
        cell: ({ row }) => labels.roleNames[row.original.role],
      },
      {
        id: "department",
        accessorFn: (member) => departmentNames(member.departmentIds),
        header: labels.department,
        enableSorting: false,
        size: 190,
      },
      {
        accessorKey: "joinedAt",
        header: labels.joinedAt,
        size: 124,
        cell: ({ row }) => (
          <time
            dateTime={row.original.joinedAt}
            className="font-mono text-xs whitespace-nowrap"
          >
            {row.original.joinedAt}
          </time>
        ),
      },
      {
        id: "lastActiveAt",
        accessorFn: (member) => member.lastActiveAt ?? labels.neverActive,
        header: labels.lastActiveAt,
        size: 156,
        cell: ({ row: { original: member } }) =>
          member.lastActiveAt ? (
            <time
              dateTime={member.lastActiveAt.replace(" ", "T")}
              className="font-mono text-xs whitespace-nowrap"
            >
              {member.lastActiveAt}
            </time>
          ) : (
            <span className="text-xs text-muted-foreground">
              {labels.neverActive}
            </span>
          ),
      },
    ],
    [apiRef, departmentNames, labels, viewerId],
  )
}

export { useMemberColumns }
