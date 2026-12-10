"use client"

import * as React from "react"
import { Check, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import type {
  DataTableColumn,
  DataTableHandle,
} from "@/registry/blocks/data-table-01/types"
import { StatBadge } from "@/registry/ui/stat-card/stat-card"
import { STATUS_TONES } from "./config"
import { isUnpaidStatus, money } from "./money"
import type { Order, OrderLabels } from "./types"

function CopyOrder({ id, labels }: { id: string; labels: OrderLabels }) {
  const [message, setMessage] = React.useState("")
  async function copy() {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(id)
      } else {
        const previous = document.activeElement
        const field = document.createElement("textarea")
        field.value = id
        field.readOnly = true
        field.className = "sr-only"
        ;(previous?.closest("[role=dialog]") ?? document.body).append(field)
        try {
          field.select()
          if (!document.execCommand("copy")) throw new Error(labels.copyFailed)
        } finally {
          field.remove()
          if (previous instanceof HTMLElement)
            previous.focus({ preventScroll: true })
        }
      }
      setMessage(labels.copied)
    } catch {
      setMessage(labels.copyFailed)
    }
  }
  return (
    <span data-slot="order-copy" className="inline-flex items-center">
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={labels.copy + " " + id}
        title={message || labels.copy}
        onClick={copy}
      >
        {message === labels.copied ? (
          <Check aria-hidden />
        ) : (
          <Copy aria-hidden />
        )}
      </Button>
      <span role="status" className="sr-only">
        {message}
      </span>
    </span>
  )
}
function useOrderColumns(labels: OrderLabels) {
  const apiRef = React.useRef<DataTableHandle>(null)
  const columns = React.useMemo<DataTableColumn<Order>[]>(
    () => [
      {
        accessorKey: "id",
        header: labels.id,
        enableSorting: false,
        size: 187,
        cell: ({ row: { original } }) => (
          <span className="inline-flex items-center">
            <Button
              variant="link"
              size="sm"
              className="px-0 font-mono text-xs"
              onClick={() => apiRef.current?.openDetails(original.id)}
            >
              {original.id}
            </Button>
            <CopyOrder id={original.id} labels={labels} />
          </span>
        ),
      },
      {
        accessorKey: "createdAt",
        header: labels.createdAt,
        size: 165,
        cell: ({ row }) => (
          <time
            className="font-mono text-xs"
            dateTime={row.original.createdAt.replace(" ", "T")}
          >
            {row.original.createdAt}
          </time>
        ),
      },
      {
        accessorKey: "status",
        header: labels.statuses,
        size: 95,
        enableSorting: false,
        cell: ({ row }) => (
          <StatBadge tone={STATUS_TONES[row.original.status]}>
            {labels.statusNames[row.original.status]}
          </StatBadge>
        ),
      },
      {
        accessorKey: "paidCents",
        header: labels.paid,
        size: 113,
        meta: { align: "right" },
        cell: ({ row }) =>
          row.original.paidCents === 0 &&
          isUnpaidStatus(row.original.status) ? (
            <span className="text-muted-foreground">{labels.notPaid}</span>
          ) : (
            <span className="font-mono font-medium tabular-nums">
              {money(row.original.paidCents)}
            </span>
          ),
      },
      {
        accessorKey: "recipient",
        header: labels.recipient,
        size: 138,
        enableSorting: false,
        cell: ({ row }) => (
          <span>
            {row.original.recipient}
            <span className="block font-mono text-xs text-muted-foreground">
              •••• {row.original.phoneLast4}
            </span>
          </span>
        ),
      },
      {
        id: "items",
        accessorFn: (order) =>
          labels.itemsSummary(
            order.items[0]?.name ?? "—",
            order.items.reduce((sum, item) => sum + item.quantity, 0),
          ),
        header: labels.products,
        size: 182,
        enableSorting: false,
      },
      {
        accessorKey: "payMethod",
        header: labels.payMethods,
        size: 98,
        enableSorting: false,
        cell: ({ row }) => labels.payNames[row.original.payMethod],
      },
    ],
    [labels],
  )
  return { apiRef, columns }
}
export { CopyOrder, useOrderColumns }
