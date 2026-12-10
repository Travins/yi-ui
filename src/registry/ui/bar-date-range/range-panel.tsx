"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { CalendarGrid } from "./calendar-grid"
import type { BarDateRangeLabels } from "./config"
import {
  parseDate,
  orderedRange,
  rangeIssue,
  type BarDateRangeValue,
  type RangeLimits,
} from "./dates"

type ResolvedPreset = { label: string; range: BarDateRangeValue }
type RangePanelProps = {
  value: BarDateRangeValue | null
  today: string
  sheet: boolean
  clearable: boolean
  labels: BarDateRangeLabels
  presets: ResolvedPreset[]
  limits: RangeLimits
  onCommit: (range: BarDateRangeValue | null, preset?: string) => void
  onCancel: () => void
}

function RangePanel({
  value,
  today,
  sheet,
  clearable,
  labels,
  presets,
  limits,
  onCommit,
  onCancel,
}: RangePanelProps) {
  const [fields, setFields] = React.useState(value ?? { from: "", to: "" })
  const [anchor, setAnchor] = React.useState<string | null>(null)
  const [error, setError] = React.useState("")
  const [presetName, setPresetName] = React.useState<string>()
  const [calendarDay, setCalendarDay] = React.useState(() => {
    const day = value?.from ?? today
    if (limits.min && day < limits.min) return limits.min
    if (limits.max && day > limits.max) return limits.max
    return day
  })
  const errorId = React.useId()
  const from = parseDate(fields.from)
  const to = parseDate(fields.to)
  const range = from && to ? { from, to } : null
  const empty = !fields.from && !fields.to

  function issueText(candidate: BarDateRangeValue) {
    const issue = rangeIssue(candidate, limits)
    if (issue === "min") return labels.min(limits.min!)
    if (issue === "max") return labels.max(limits.max!)
    if (issue === "maxDays") return labels.maxDays(limits.maxDays!)
    return issue ? labels[issue] : ""
  }

  function choose(candidate: BarDateRangeValue, preset?: string) {
    const message = issueText(candidate)
    setError(message)
    if (message) return
    setFields(candidate)
    setAnchor(null)
    setPresetName(preset)
    if (preset) setCalendarDay(candidate.from)
    if (!sheet) onCommit(candidate, preset)
  }

  function pick(day: string) {
    if (anchor) return choose(orderedRange(anchor, day))
    setAnchor(day)
    setFields({ from: day, to: "" })
    setError("")
    setPresetName(undefined)
  }

  function validateField(
    key: keyof BarDateRangeValue,
    target: EventTarget | null,
  ) {
    const date = parseDate(fields[key])
    if (!date) {
      setError(
        empty && clearable
          ? ""
          : fields[key]
            ? labels.invalid
            : labels.incomplete,
      )
      return
    }
    setFields((current) => ({ ...current, [key]: date }))
    const message =
      issueText({ from: date, to: date }) ||
      ((fields.from && !from) || (fields.to && !to) ? labels.invalid : "") ||
      (range ? issueText(range) : "")
    setError(message)
    if (
      !message &&
      !(
        target instanceof Element &&
        target.closest("[data-slot=bar-date-range-calendar]")
      )
    )
      setCalendarDay(date)
  }

  function confirm() {
    if (empty && clearable) return onCommit(null)
    const message = range
      ? issueText(range)
      : !fields.from || !fields.to
        ? labels.incomplete
        : labels.invalid
    setError(message)
    if (range && !message) onCommit(range, presetName)
  }

  return (
    <div
      data-slot="bar-date-range-panel"
      className="min-h-0 overflow-y-auto overscroll-contain"
    >
      {presets.length > 0 && (
        <div className="flex flex-wrap gap-1 border-b border-edge p-2">
          {presets.map((preset) => (
            <Button
              key={preset.label}
              type="button"
              size="sm"
              variant="ghost"
              aria-pressed={
                range?.from === preset.range.from &&
                range?.to === preset.range.to
              }
              className="rounded-sm text-xs aria-pressed:bg-primary/15 aria-pressed:font-semibold aria-pressed:text-foreground"
              onClick={() => choose(preset.range, preset.label)}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2 px-3 pt-3">
        {(["from", "to"] as const).map((key) => (
          <label
            key={key}
            className="grid min-w-0 gap-1 text-xs text-muted-foreground"
          >
            {labels[key]}
            <input
              value={fields[key]}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              placeholder={labels.format}
              className="h-8 w-full min-w-0 rounded-md border border-edge bg-muted/50 px-2 font-mono text-sm text-foreground tabular-nums outline-none focus:border-foreground/30 focus:bg-background max-sm:text-base pointer-coarse:h-10 pointer-coarse:text-base"
              onChange={(e) => {
                setFields({ ...fields, [key]: e.target.value })
                setAnchor(null)
                setPresetName(undefined)
                setError("")
              }}
              onBlur={(event) => validateField(key, event.relatedTarget)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault()
                  confirm()
                }
              }}
            />
          </label>
        ))}
      </div>
      <CalendarGrid
        key={calendarDay}
        initialDay={calendarDay}
        today={today}
        singleMonth={sheet}
        range={range}
        anchor={anchor}
        limits={limits}
        labels={labels}
        onPick={pick}
        allowed={(r) => !rangeIssue(r, limits)}
      />
      <div className="px-3 pb-2 text-xs">
        {error ? (
          <p
            id={errorId}
            data-slot="bar-date-range-error"
            aria-hidden="true"
            className="text-destructive"
          >
            {error}
          </p>
        ) : (
          <p className="text-muted-foreground">
            {anchor
              ? labels.selectEnd
              : range
                ? labels.range(range)
                : labels.selectStart}
          </p>
        )}
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          {error || (anchor ? labels.selectEnd : "")}
        </span>
      </div>
      <div
        className={cn(
          "flex items-center gap-2 border-t border-edge p-2",
          sheet &&
            "sticky bottom-0 bg-popover px-3 pb-[max(.75rem,env(safe-area-inset-bottom))]",
        )}
      >
        {clearable && (
          <Button
            type="button"
            variant="ghost"
            size={sheet ? "lg" : "default"}
            disabled={empty}
            onClick={() => {
              setFields({ from: "", to: "" })
              setAnchor(null)
              setPresetName(undefined)
              setError("")
              if (!sheet) onCommit(null)
            }}
          >
            {labels.clear}
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          size={sheet ? "lg" : "default"}
          className={cn("ml-auto", sheet && "flex-1")}
          onClick={onCancel}
        >
          {labels.cancel}
        </Button>
        <Button
          type="button"
          size={sheet ? "lg" : "default"}
          className={sheet ? "flex-1" : undefined}
          onClick={confirm}
        >
          {labels.confirm}
        </Button>
      </div>
    </div>
  )
}

export { RangePanel }
