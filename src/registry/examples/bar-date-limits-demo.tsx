"use client"

import * as React from "react"

import { BarDate } from "@/registry/ui/bar-date/bar-date"
import { weekday } from "@/registry/ui/bar-date-range/dates"

const TODAY = "2026-12-25"
const HOLIDAYS = new Set(["2027-01-01"])

const closed = (date: string) => weekday(date) >= 5 || HOLIDAYS.has(date)

export default function BarDateLimitsDemo() {
  const [date, setDate] = React.useState<string | null>(null)
  return (
    <BarDate
      label="上门日期"
      today={TODAY}
      min="2026-12-26"
      max="2027-01-31"
      disabledDate={closed}
      presets={[]}
      value={date}
      onValueChange={setDate}
      description="只能预约工作日，最晚到 1 月 31 日"
      labels={{ unavailable: "周末和元旦不上门" }}
      className="max-w-sm"
    />
  )
}
