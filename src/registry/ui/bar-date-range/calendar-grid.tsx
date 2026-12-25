"use client"

import * as React from "react"
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { CalendarJump, type JumpView } from "./calendar-jump"
import type { CalendarLabels } from "./config"
import {
  FIRST,
  LAST,
  addDays,
  monthEnd,
  monthStart,
  orderedRange,
  shiftMonth,
  weekday,
  type BarDateRangeValue,
  type RangeLimits,
} from "./dates"

type CalendarGridProps = {
  initialDay: string
  today: string
  singleMonth: boolean
  range: BarDateRangeValue | null
  anchor: string | null
  limits: RangeLimits
  labels: CalendarLabels
  /** 只选一天：不预览区间 */
  single?: boolean
  /** 一开始就选年份，适合生日这类离今天很远的日期 */
  startView?: "day" | "year"
  onPick: (day: string) => void
  allowed: (range: BarDateRangeValue) => boolean
}

function CalendarGrid({
  initialDay,
  today,
  singleMonth,
  range,
  anchor,
  limits,
  labels,
  single,
  startView = "day",
  onPick,
  allowed,
}: CalendarGridProps) {
  const [focusDay, setFocusDay] = React.useState(initialDay)
  const [firstMonth, setFirstMonth] = React.useState(monthStart(initialDay))
  const [hover, setHover] = React.useState<string | null>(null)
  /** 正在给第几个月份选年月，`null` 时显示日历 */
  const [jump, setJump] = React.useState<{
    index: number
    view: JumpView
    /** 弹层打开时就显示的，不抢焦点 */
    initial?: boolean
  } | null>(
    startView === "year" ? { index: 0, view: "year", initial: true } : null,
  )
  const gridRef = React.useRef<HTMLDivElement>(null)
  const moveFocus = React.useRef(false)
  const lastMonth = singleMonth
    ? firstMonth
    : monthStart(shiftMonth(firstMonth, 1))
  const months =
    lastMonth === firstMonth ? [firstMonth] : [firstMonth, lastMonth]
  const candidate = anchor && hover ? orderedRange(anchor, hover) : null
  const preview = candidate && allowed(candidate) ? candidate : null

  React.useLayoutEffect(() => {
    if (!moveFocus.current) return
    moveFocus.current = false
    gridRef.current
      ?.querySelector<HTMLButtonElement>(`[data-day="${focusDay}"]`)
      ?.focus()
  }, [focusDay, jump])

  function navigate(event: React.KeyboardEvent, date: string) {
    let next: string
    switch (event.key) {
      case "ArrowLeft":
        next = addDays(date, -1)
        break
      case "ArrowRight":
        next = addDays(date, 1)
        break
      case "ArrowUp":
        next = addDays(date, -7)
        break
      case "ArrowDown":
        next = addDays(date, 7)
        break
      case "Home":
        next = addDays(date, -weekday(date))
        break
      case "End":
        next = addDays(date, 6 - weekday(date))
        break
      case "PageUp":
        next = shiftMonth(date, -1)
        break
      case "PageDown":
        next = shiftMonth(date, 1)
        break
      default:
        return
    }
    event.preventDefault()
    if (next === date) return
    moveFocus.current = true
    if (next < firstMonth) setFirstMonth(monthStart(next))
    if (next > monthEnd(lastMonth))
      setFirstMonth(monthStart(shiftMonth(next, 1 - months.length)))
    setFocusDay(next)
    setHover(next)
  }

  function page(offset: number) {
    const first = monthStart(shiftMonth(firstMonth, offset))
    setFirstMonth(first)
    setFocusDay(first)
    setHover(null)
  }

  function closeJump(month?: string) {
    moveFocus.current = true
    if (month && jump) {
      const start = limits.min && month < limits.min ? limits.min : month
      setFirstMonth(monthStart(shiftMonth(month, -jump.index)))
      setFocusDay(
        initialDay.slice(0, 7) === month.slice(0, 7) ? initialDay : start,
      )
    }
    setHover(null)
    setJump(null)
  }

  if (jump)
    return (
      <CalendarJump
        month={months[jump.index] ?? firstMonth}
        startView={jump.view}
        autoFocus={!jump.initial}
        today={today}
        limits={limits}
        labels={labels}
        onPick={closeJump}
        onBack={() => closeJump()}
      />
    )

  return (
    <div
      data-slot="bar-date-range-calendar"
      ref={gridRef}
      className="relative px-3 py-2"
      onMouseLeave={() => setHover(null)}
    >
      <div className="pointer-events-none absolute inset-x-3 top-2 flex justify-between">
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          className="pointer-events-auto"
          aria-label={labels.previous}
          disabled={firstMonth <= monthStart(limits.min ?? FIRST)}
          onClick={() => page(-1)}
        >
          <ChevronLeft aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          className="pointer-events-auto"
          aria-label={labels.next}
          disabled={lastMonth >= monthStart(limits.max ?? LAST)}
          onClick={() => page(1)}
        >
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
      <div className={cn("grid gap-4", months.length === 2 && "grid-cols-2")}>
        {months.map((month, monthIndex) => {
          const title = labels.month(month)
          const offset = weekday(month)
          const length = Number(monthEnd(month).slice(8))
          return (
            <table
              key={month}
              role="grid"
              aria-label={title}
              aria-multiselectable={!single}
              className="w-full table-fixed border-collapse text-center text-sm"
            >
              <caption className="h-7 leading-7 font-medium pointer-coarse:h-9 pointer-coarse:leading-9">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  aria-label={`${title}，${labels.jump}`}
                  data-slot="bar-date-range-month"
                  className="gap-1 px-2 text-sm font-medium"
                  onClick={() => setJump({ index: monthIndex, view: "month" })}
                >
                  {title}
                  <ChevronDown
                    aria-hidden="true"
                    className="size-3.5 text-muted-foreground"
                  />
                </Button>
              </caption>
              <thead>
                <tr>
                  {labels.weekdays.map((day, i) => (
                    <th
                      key={i}
                      scope="col"
                      className="py-1.5 text-xs font-normal text-muted-foreground"
                    >
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from(
                  { length: Math.ceil((offset + length) / 7) },
                  (_, week) => (
                    <tr key={week}>
                      {Array.from({ length: 7 }, (_, i) => {
                        const number = week * 7 + i - offset + 1
                        if (number < 1 || number > length) return <td key={i} />
                        const date =
                          month.slice(0, 8) + String(number).padStart(2, "0")
                        const disabled = Boolean(
                          (limits.min && date < limits.min) ||
                          (limits.max && date > limits.max) ||
                          limits.disabled?.(date),
                        )
                        const selected = anchor
                          ? date === anchor
                          : !!range && date >= range.from && date <= range.to
                        const inPreview =
                          !!preview &&
                          date >= preview.from &&
                          date <= preview.to
                        const edge =
                          date === anchor ||
                          (!anchor &&
                            (date === range?.from || date === range?.to))
                        return (
                          <td key={i} aria-selected={selected} className="p-0">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              data-day={date}
                              data-preview={inPreview || undefined}
                              tabIndex={date === focusDay ? 0 : -1}
                              aria-label={date}
                              aria-current={date === today ? "date" : undefined}
                              aria-disabled={disabled || undefined}
                              className={cn(
                                "w-full rounded-none px-0 font-mono text-xs tabular-nums focus-visible:ring-inset",
                                (selected || inPreview) &&
                                  "bg-primary/12 hover:bg-primary/20",
                                edge &&
                                  "rounded-sm bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground",
                                date === today &&
                                  "underline underline-offset-4",
                                disabled &&
                                  "text-muted-foreground/60 line-through",
                              )}
                              onMouseEnter={() => setHover(date)}
                              onFocus={() => setFocusDay(date)}
                              onKeyDown={(event) => navigate(event, date)}
                              onClick={() => {
                                if (!disabled) onPick(date)
                              }}
                            >
                              {number}
                            </Button>
                          </td>
                        )
                      })}
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          )
        })}
      </div>
    </div>
  )
}
export { CalendarGrid }
