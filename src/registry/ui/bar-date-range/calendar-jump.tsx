"use client"

import * as React from "react"
import { ChevronDown, ChevronLeft } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { CalendarLabels } from "./config"
import type { RangeLimits } from "./dates"

type JumpView = "year" | "month"

const COLUMNS = 4
/** 没有限制时，可选的年份从今年往前、往后各多少年 */
const PAST_YEARS = 120
const FUTURE_YEARS = 50

type JumpOption = { value: number; label: string; disabled?: boolean }

/** 一格一格的选项，方向键移动，整组只占一个 Tab 停靠点。 */
function OptionGrid({
  label,
  options,
  value,
  current,
  autoFocus,
  onPick,
}: {
  label: string
  options: JumpOption[]
  value: number
  /** 今年或本月，加下划线 */
  current?: number
  autoFocus: boolean
  onPick: (value: number) => void
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [active, setActive] = React.useState(() =>
    Math.max(
      0,
      options.findIndex((option) => option.value === value),
    ),
  )

  // 打开时把当前值滚到中间
  React.useLayoutEffect(() => {
    const box = ref.current
    const item = box?.querySelector<HTMLButtonElement>("[tabindex='0']")
    if (!box || !item) return
    box.scrollTop = item.offsetTop - (box.clientHeight - item.offsetHeight) / 2
    if (autoFocus) item.focus({ preventScroll: true })
  }, [autoFocus])

  function move(event: React.KeyboardEvent) {
    const step = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -COLUMNS,
      ArrowDown: COLUMNS,
      PageUp: -COLUMNS * 5,
      PageDown: COLUMNS * 5,
      Home: -options.length,
      End: options.length,
    }[event.key]
    if (!step) return
    event.preventDefault()
    const next = Math.max(0, Math.min(options.length - 1, active + step))
    setActive(next)
    ref.current?.querySelectorAll("button")[next]?.focus()
  }

  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      data-slot="bar-date-range-options"
      className="relative grid max-h-52 grid-cols-4 gap-1 overflow-y-auto overscroll-contain p-0.5"
      onKeyDown={move}
    >
      {options.map((option, i) => (
        <Button
          key={option.value}
          type="button"
          size="sm"
          variant="ghost"
          tabIndex={i === active ? 0 : -1}
          aria-pressed={option.value === value}
          aria-current={option.value === current ? "date" : undefined}
          aria-disabled={option.disabled || undefined}
          className={cn(
            "px-0 font-normal tabular-nums focus-visible:ring-inset",
            option.value === current && "underline underline-offset-4",
            option.value === value &&
              "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground",
            option.disabled && "text-muted-foreground/60 line-through",
          )}
          onFocus={() => setActive(i)}
          onClick={() => {
            if (!option.disabled) onPick(option.value)
          }}
        >
          {option.label}
        </Button>
      ))}
    </div>
  )
}

/** 先选年份再选月份，选完回到日历。 */
function CalendarJump({
  month,
  startView,
  today,
  limits: { min, max },
  labels,
  autoFocus = true,
  onPick,
  onBack,
}: {
  /** 当前月份的第一天 */
  month: string
  startView: JumpView
  today: string
  limits: RangeLimits
  labels: CalendarLabels
  /** 弹层刚打开时为 `false`，焦点由弹层决定 @default true */
  autoFocus?: boolean
  onPick: (month: string) => void
  onBack: () => void
}) {
  const [view, setView] = React.useState(startView)
  const [year, setYear] = React.useState(Number(month.slice(0, 4)))
  const thisYear = Number(today.slice(0, 4))
  const first = min
    ? Number(min.slice(0, 4))
    : Math.max(1, Math.min(year, thisYear - PAST_YEARS))
  const last = max
    ? Number(max.slice(0, 4))
    : Math.min(9999, Math.max(year, thisYear + FUTURE_YEARS))
  const prefix = String(year).padStart(4, "0")
  const monthOf = (value: number) =>
    `${prefix}-${String(value).padStart(2, "0")}`

  return (
    <div
      data-slot="bar-date-range-jump"
      data-view={view}
      className="mx-auto w-full max-w-sm px-3 py-2"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return
        // 先回到日历，再按一次才关闭弹层
        event.preventDefault()
        event.stopPropagation()
        onBack()
      }}
    >
      <div className="mb-1.5 flex items-center">
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label={labels.back}
          onClick={onBack}
        >
          <ChevronLeft aria-hidden="true" />
        </Button>
        <div className="flex flex-1 justify-center pr-7 pointer-coarse:pr-9">
          {view === "month" ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-label={`${labels.yearName(year)}，${labels.years}`}
              className="gap-1 px-2 text-sm font-medium"
              onClick={() => setView("year")}
            >
              {labels.yearName(year)}
              <ChevronDown
                aria-hidden="true"
                className="size-3.5 text-muted-foreground"
              />
            </Button>
          ) : (
            <span className="text-sm font-medium">{labels.years}</span>
          )}
        </div>
      </div>
      {view === "year" ? (
        <OptionGrid
          key="year"
          // 从月份退回来时，焦点要接着落在年份上
          autoFocus={autoFocus || startView !== "year"}
          label={labels.years}
          value={year}
          current={thisYear}
          options={Array.from({ length: last - first + 1 }, (_, i) => ({
            value: first + i,
            label: String(first + i),
          }))}
          onPick={(next) => {
            setYear(next)
            setView("month")
          }}
        />
      ) : (
        <OptionGrid
          key="month"
          autoFocus={autoFocus || startView !== "month"}
          label={labels.jump}
          value={prefix === month.slice(0, 4) ? Number(month.slice(5, 7)) : 0}
          current={year === thisYear ? Number(today.slice(5, 7)) : undefined}
          options={Array.from({ length: 12 }, (_, i) => ({
            value: i + 1,
            label: labels.monthName(i + 1),
            disabled: Boolean(
              (min && monthOf(i + 1) < min.slice(0, 7)) ||
              (max && monthOf(i + 1) > max.slice(0, 7)),
            ),
          }))}
          onPick={(value) => onPick(`${monthOf(value)}-01`)}
        />
      )}
    </div>
  )
}

export { CalendarJump }
export type { JumpView }
