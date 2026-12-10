"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { BarDateRange } from "@/registry/ui/bar-date-range/bar-date-range"

export default function BarDateRangeFormDemo() {
  const [result, setResult] = React.useState("")
  return (
    <form
      data-slot="bar-date-range-form-demo"
      className="grid w-full max-w-md gap-3 rounded-xl border border-edge bg-background p-4 shadow-xs"
      onReset={() => setResult("")}
      onSubmit={(event) => {
        event.preventDefault()
        setResult(
          JSON.stringify(
            Object.fromEntries(new FormData(event.currentTarget)),
            null,
            2,
          ),
        )
      }}
    >
      <BarDateRange
        name="period"
        label="对账日期"
        today="2026-12-10"
        defaultValue={{ from: "2026-12-01", to: "2026-12-03" }}
        clearable
      />
      <div className="flex justify-end gap-2">
        <Button type="reset" variant="outline">
          重置
        </Button>
        <Button type="submit">提交</Button>
      </div>
      {result && (
        <pre
          role="status"
          className="overflow-x-auto rounded-md bg-muted p-3 text-xs"
        >
          {result}
        </pre>
      )}
    </form>
  )
}
