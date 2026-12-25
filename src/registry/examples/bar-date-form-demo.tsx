"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { BarDate } from "@/registry/ui/bar-date/bar-date"

export default function BarDateFormDemo() {
  const [submitted, setSubmitted] = React.useState("")
  return (
    <form
      data-slot="bar-date-form-demo"
      className="grid w-full max-w-sm gap-3 rounded-xl border border-edge bg-background p-4 shadow-xs"
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        setSubmitted(
          `entry=${data.get("entry")}&regular=${data.get("regular")}`,
        )
      }}
      onReset={() => setSubmitted("")}
    >
      <BarDate
        label="入职日期"
        name="entry"
        today="2026-12-25"
        defaultValue="2026-12-28"
        required
      />
      <BarDate label="转正日期" name="regular" today="2026-12-25" />
      <div className="flex items-center gap-2">
        <output className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground">
          {submitted}
        </output>
        <Button type="reset" variant="outline">
          重置
        </Button>
        <Button type="submit">提交</Button>
      </div>
    </form>
  )
}
