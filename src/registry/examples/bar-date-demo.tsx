"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { BarDate } from "@/registry/ui/bar-date/bar-date"
import { addDays } from "@/registry/ui/bar-date-range/dates"

const TODAY = "2026-12-25"
const PRESETS = [
  { label: "今天", getDate: (today: string) => today },
  { label: "明天", getDate: (today: string) => addDays(today, 1) },
  { label: "一周后", getDate: (today: string) => addDays(today, 7) },
]

export default function BarDateDemo() {
  const [start, setStart] = React.useState<string | null>(TODAY)
  const [due, setDue] = React.useState<string | null>(null)
  const [submitted, setSubmitted] = React.useState("")
  return (
    <form
      data-slot="bar-date-demo"
      className="grid w-full max-w-sm gap-3 rounded-xl border border-edge bg-background p-4 shadow-xs"
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        setSubmitted(`${data.get("start")} 至 ${data.get("due") || "未定"}`)
      }}
      onReset={() => setSubmitted("")}
    >
      <h3 className="text-sm font-medium">安排首页改版</h3>
      <BarDate
        label="开始日期"
        name="start"
        required
        today={TODAY}
        presets={PRESETS}
        value={start}
        defaultValue={TODAY}
        onValueChange={(next) => {
          setStart(next)
          // 截止日期不能早于开始日期
          if (next && due && due < next) setDue(null)
        }}
      />
      <BarDate
        label="截止日期"
        name="due"
        today={TODAY}
        presets={PRESETS}
        min={start ?? undefined}
        value={due}
        onValueChange={setDue}
      />
      <div className="flex items-center gap-2">
        <output className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground">
          {submitted}
        </output>
        <Button type="reset" variant="outline">
          重置
        </Button>
        <Button type="submit">保存</Button>
      </div>
    </form>
  )
}
