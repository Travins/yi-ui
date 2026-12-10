"use client"
import { BarDateRange } from "@/registry/ui/bar-date-range/bar-date-range"

export default function BarDateRangeLimitsDemo() {
  return (
    <div
      data-slot="bar-date-range-limits-demo"
      className="w-full max-w-md rounded-xl border border-edge bg-background p-4 shadow-xs"
    >
      <BarDateRange
        label="排班日期"
        today="2026-12-10"
        min="2026-12-02"
        max="2026-12-28"
        maxDays={5}
        disabled={(day) =>
          [0, 6].includes(new Date(day + "T00:00:00Z").getUTCDay())
        }
        clearable
      />
      <p className="mt-2 text-xs text-muted-foreground">
        12 月 2 日至 28 日内可排班，最多连续 5 天，周末休息。
      </p>
    </div>
  )
}
