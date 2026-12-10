"use client"

import {
  BarDateRange,
  type BarDateRangePreset,
} from "@/registry/ui/bar-date-range/bar-date-range"

const presets: BarDateRangePreset[] = [
  {
    label: "本月截至今天",
    getRange: (today) => ({ from: today.slice(0, 8) + "01", to: today }),
  },
  {
    label: "今年截至今天",
    getRange: (today) => ({ from: today.slice(0, 4) + "-01-01", to: today }),
  },
]

export default function BarDateRangePresetsDemo() {
  return (
    <div
      data-slot="bar-date-range-presets-demo"
      className="w-full max-w-md rounded-xl border border-edge bg-background p-4 shadow-xs"
    >
      <BarDateRange
        label="统计期间"
        today="2026-12-10"
        presets={presets}
        clearable
      />
    </div>
  )
}
