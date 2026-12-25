"use client"

import * as React from "react"

import { BarDate } from "@/registry/ui/bar-date/bar-date"

const TODAY = "2026-12-25"

function ageOf(birthday: string) {
  const years = Number(TODAY.slice(0, 4)) - Number(birthday.slice(0, 4))
  return TODAY.slice(5) < birthday.slice(5) ? years - 1 : years
}

export default function BarDateBirthdayDemo() {
  const [birthday, setBirthday] = React.useState<string | null>(null)
  return (
    <BarDate
      label="生日"
      autoComplete="bday"
      startView="year"
      presets={[]}
      today={TODAY}
      min="1900-01-01"
      max={TODAY}
      value={birthday}
      onValueChange={setBirthday}
      description={birthday ? `${ageOf(birthday)} 岁` : "先选年份，再选月和日"}
      className="max-w-sm"
    />
  )
}
