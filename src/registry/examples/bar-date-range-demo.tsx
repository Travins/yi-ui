"use client"

import * as React from "react"
import {
  BarDateRange,
  type BarDateRangeValue,
} from "@/registry/ui/bar-date-range/bar-date-range"

const payouts = [
  { date: "2026-12-10", label: "线上渠道", amount: "4,280.00" },
  { date: "2026-12-07", label: "门店收款", amount: "1,650.00" },
  { date: "2026-12-02", label: "企业采购", amount: "8,300.00" },
]

export default function BarDateRangeDemo() {
  const [range, setRange] = React.useState<BarDateRangeValue | null>({
    from: "2026-12-04",
    to: "2026-12-10",
  })
  const visible = payouts.filter(
    (p) => !range || (p.date >= range.from && p.date <= range.to),
  )
  return (
    <section
      data-slot="bar-date-range-demo"
      className="w-full max-w-md rounded-xl border border-edge bg-background p-4 shadow-xs"
    >
      <h3 className="mb-3 text-sm font-medium">到账明细</h3>
      <BarDateRange
        label="到账日期"
        today="2026-12-10"
        clearable
        value={range}
        onValueChange={setRange}
      />
      <ul className="mt-3 divide-y divide-dashed divide-edge border-t border-edge">
        {visible.map((p) => (
          <li
            key={p.date}
            className="flex items-center gap-3 py-2 text-xs last:pb-0"
          >
            <time className="font-mono text-muted-foreground">
              {p.date.slice(5)}
            </time>
            <span>{p.label}</span>
            <span className="ml-auto font-mono tabular-nums">¥{p.amount}</span>
          </li>
        ))}
      </ul>
      {!visible.length && (
        <p role="status" className="pt-2 text-xs text-muted-foreground">
          这段时间没有到账记录
        </p>
      )}
    </section>
  )
}
