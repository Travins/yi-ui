"use client"

import * as React from "react"
import {
  BarDateRange,
  type BarDateRangeValue,
} from "@/registry/ui/bar-date-range/bar-date-range"
import {
  GridToolbar,
  GridToolbarItem,
} from "@/registry/ui/grid-toolbar/grid-toolbar"

const orders = [
  { id: "YD-1201", date: "2026-12-01" },
  { id: "YD-1209", date: "2026-12-09" },
  { id: "YD-1210", date: "2026-12-10" },
]
export default function BarDateRangeToolbarDemo() {
  const [range, setRange] = React.useState<BarDateRangeValue | null>(null)
  const visible = orders.filter(
    (o) => !range || (o.date >= range.from && o.date <= range.to),
  )
  return (
    <section
      data-slot="bar-date-range-toolbar-demo"
      className="w-full max-w-md overflow-hidden rounded-xl border border-edge bg-background shadow-xs"
    >
      <GridToolbar bordered={false} aria-label="订单筛选">
        <GridToolbarItem grow>
          <BarDateRange
            label="下单日期"
            today="2026-12-10"
            clearable
            value={range}
            onValueChange={setRange}
          />
        </GridToolbarItem>
      </GridToolbar>
      <ul
        aria-label="订单"
        className="divide-y divide-dashed divide-edge border-t border-edge"
      >
        {visible.map((o) => (
          <li
            key={o.id}
            className="flex justify-between px-4 py-2 font-mono text-xs"
          >
            <span>{o.id}</span>
            <time className="text-muted-foreground">{o.date}</time>
          </li>
        ))}
      </ul>
      {!visible.length && (
        <p role="status" className="p-3 text-xs text-muted-foreground">
          没有符合日期的订单
        </p>
      )}
    </section>
  )
}
