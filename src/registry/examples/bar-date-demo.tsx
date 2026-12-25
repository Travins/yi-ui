"use client"

import * as React from "react"

import { BarDate } from "@/registry/ui/bar-date/bar-date"
import { addDays } from "@/registry/ui/bar-date-range/dates"
import { BarField } from "@/registry/ui/bar-field/bar-field"

const TODAY = "2026-12-25"
const PRESETS = [
  { label: "今天", getDate: (today: string) => today },
  { label: "明天", getDate: (today: string) => addDays(today, 1) },
  { label: "一周后", getDate: (today: string) => addDays(today, 7) },
]

export default function BarDateDemo() {
  const [start, setStart] = React.useState<string | null>(TODAY)
  const [due, setDue] = React.useState<string | null>(null)
  return (
    <section
      data-slot="bar-date-demo"
      className="grid w-full max-w-sm gap-3 rounded-xl border border-edge bg-background p-4 shadow-xs"
    >
      <h3 className="text-sm font-medium">新建任务</h3>
      <BarField label="任务名称" defaultValue="首页改版" />
      <BarDate
        label="开始日期"
        today={TODAY}
        presets={PRESETS}
        value={start}
        onValueChange={(next) => {
          setStart(next)
          // 截止日期不能早于开始日期
          if (next && due && due < next) setDue(null)
        }}
      />
      <BarDate
        label="截止日期"
        today={TODAY}
        presets={PRESETS}
        min={start ?? undefined}
        value={due}
        onValueChange={setDue}
      />
    </section>
  )
}
