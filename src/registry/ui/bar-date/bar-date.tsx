"use client"

import * as React from "react"
import { CalendarDays, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { useControllableState } from "@/registry/hooks/use-controllable-state"
import { useNow } from "@/registry/hooks/use-now"
import { CalendarGrid } from "@/registry/ui/bar-date-range/calendar-grid"
import {
  localDate,
  parseDate,
  rangeIssue,
  weekday,
} from "@/registry/ui/bar-date-range/dates"
import { BarField } from "@/registry/ui/bar-field/bar-field"

import { DEFAULT_LABELS } from "./config"
import { parseInput } from "./input"
import type { BarDateProps } from "./types"

const SHEET_QUERY = "(max-width: 639px), (pointer: coarse)"

/** 日历或年份列表里的 Tab 停靠点 */
const CALENDAR_STOP =
  "[data-day][tabindex='0'], [data-slot=bar-date-range-options] [tabindex='0']"

function subscribeScreen(notify: () => void) {
  const query = window.matchMedia(SHEET_QUERY)
  query.addEventListener("change", notify)
  return () => query.removeEventListener("change", notify)
}

/** 选择一天。桌面上可以直接输入，也可以从日历里点；触屏上点开底部面板。 */
function BarDate({
  value: controlled,
  defaultValue = null,
  onValueChange,
  min,
  max,
  disabledDate,
  presets,
  startView = "day",
  today: fixedToday,
  presentation = "auto",
  labels: overrides,
  label,
  error,
  name,
  form,
  required,
  disabled,
  clearable = !required,
  placeholder,
  ref,
  onClick,
  onBlur,
  onKeyDown,
  ...props
}: BarDateProps) {
  const labels = { ...DEFAULT_LABELS, ...overrides }
  const input = React.useRef<HTMLInputElement>(null)
  const popup = React.useRef<HTMLDivElement>(null)
  const leaving = React.useRef(false)
  React.useImperativeHandle(ref, () => input.current!)
  const [value, setValue] = useControllableState({
    prop: controlled,
    defaultProp: defaultValue,
    onChange: onValueChange,
  })
  const [open, setOpen] = React.useState(false)
  /** 正在输入、还没确认的文字 */
  const [draft, setDraft] = React.useState<string | null>(null)
  const [issue, setIssue] = React.useState("")
  const [previous, setPrevious] = React.useState(value)
  // 外部换了日期，没确认的文字作废
  if (value !== previous) {
    setPrevious(value)
    if (value) {
      setDraft(null)
      setIssue("")
    }
  }
  const narrow = React.useSyncExternalStore(
    subscribeScreen,
    () => window.matchMedia(SHEET_QUERY).matches,
    () => false,
  )
  const sheet = presentation === "sheet" || narrow
  const now = useNow(60_000)
  const today =
    (fixedToday && parseDate(fixedToday)) ||
    (now === null ? null : localDate(now))
  const limits = { min, max, disabled: disabledDate }
  const text = draft ?? value ?? ""
  const typed = draft && today ? parseInput(draft, today) : null
  const options = today
    ? (presets ?? [{ label: labels.today, getDate: (day: string) => day }]).map(
        (preset) => ({ label: preset.label, date: preset.getDate(today) }),
      )
    : []

  React.useEffect(() => {
    const owner = form
      ? document.getElementById(form)
      : input.current?.closest("form")
    if (!owner) return
    function reset(event: Event) {
      queueMicrotask(() => {
        if (event.defaultPrevented) return
        setOpen(false)
        setDraft(null)
        setIssue("")
        setValue(defaultValue)
      })
    }
    owner.addEventListener("reset", reset)
    return () => owner.removeEventListener("reset", reset)
  }, [defaultValue, form, setValue])

  function problem(date: string) {
    const kind = rangeIssue({ from: date, to: date }, limits)
    if (kind === "min") return labels.min(min!)
    if (kind === "max") return labels.max(max!)
    if (kind === "disabled") return labels.unavailable
    return kind ? labels.invalid : ""
  }

  function commit(date: string | null) {
    setDraft(null)
    setIssue("")
    if (date !== value) setValue(date)
  }

  function pick(date: string) {
    commit(date)
    setOpen(false)
  }

  /** 确认手输的文字。无效时值变为 `null`，文字留着让用户改 */
  function confirm() {
    if (draft === null || !today) return
    if (!draft.trim()) return commit(null)
    const date = parseInput(draft, today)
    const message = date ? problem(date) : labels.invalid
    if (date && !message) return pick(date)
    setIssue(message)
    if (value !== null) setValue(null)
  }

  /** 点在字段或弹层里都算还在操作这个控件 */
  function inside(target: EventTarget | null) {
    return (
      target instanceof Node &&
      (popup.current?.contains(target) ||
        input.current
          ?.closest("[data-slot=bar-field-control]")
          ?.contains(target))
    )
  }

  function focusCalendar() {
    popup.current?.querySelector<HTMLButtonElement>(CALENDAR_STOP)?.focus()
  }

  const day = typed ?? value ?? today
  const start = day && (min && day < min ? min : max && day > max ? max : day)
  const panel = open && today && start && (
    <div
      data-slot="bar-date-panel"
      className="min-h-0 overflow-y-auto overscroll-contain"
    >
      <CalendarGrid
        // 手输日期时，日历跟着翻到那个月
        key={start}
        single
        singleMonth
        startView={typed || value ? "day" : startView}
        initialDay={start}
        today={today}
        range={day && (typed || value) ? { from: day, to: day } : null}
        anchor={null}
        limits={limits}
        labels={labels}
        onPick={pick}
        allowed={() => false}
      />
      {options.length > 0 && (
        <div className="flex flex-wrap gap-1 border-t border-edge p-2 in-data-[slot=sheet-content]:pb-[max(.75rem,env(safe-area-inset-bottom))]">
          {options.map((option) => (
            <Button
              key={option.label}
              type="button"
              size={sheet ? "default" : "sm"}
              variant="ghost"
              disabled={!!problem(option.date)}
              onClick={() => pick(option.date)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  )
  const trigger = (
    <Button
      type="button"
      size="icon-sm"
      variant="ghost"
      disabled={disabled}
      aria-label={labels.open}
      className="text-muted-foreground"
    >
      <CalendarDays aria-hidden="true" />
    </Button>
  )
  const title = typeof label === "string" ? label : labels.title

  return (
    <>
      <BarField
        {...props}
        label={label}
        ref={input}
        form={form}
        required={required}
        disabled={disabled}
        clearable={false}
        error={error ?? (issue || undefined)}
        placeholder={placeholder ?? labels.placeholder}
        autoComplete={props.autoComplete ?? "off"}
        spellCheck={false}
        // 触屏上点开面板选，不弹键盘
        inputMode={sheet ? "none" : "text"}
        value={text}
        onValueChange={(next) => {
          if (!next) commit(null)
          else {
            setDraft(next)
            setIssue("")
          }
        }}
        onClick={(event) => {
          onClick?.(event)
          if (!event.defaultPrevented) setOpen(true)
        }}
        onBlur={(event) => {
          onBlur?.(event)
          if (!inside(event.relatedTarget)) confirm()
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          if (event.defaultPrevented || event.nativeEvent.isComposing) return
          if (event.key === "Enter" && draft !== null) {
            // 先确认文字，再按一次才提交表单
            event.preventDefault()
            confirm()
          } else if (event.key === "Tab") {
            // 继续往后走就是不用日历了，关闭后不把焦点拉回来
            leaving.current = open
            setOpen(false)
          } else if (event.key === "ArrowDown") {
            event.preventDefault()
            if (open) focusCalendar()
            else {
              setOpen(true)
              requestAnimationFrame(focusCalendar)
            }
          }
        }}
        suffix={
          <>
            {value && draft === null && (
              <span
                data-slot="bar-date-weekday"
                className="pr-1 text-xs @max-[12rem]/bar-field:hidden"
              >
                {labels.weekday(weekday(value))}
              </span>
            )}
            {clearable && text && !disabled && (
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                data-slot="bar-date-clear"
                aria-label={labels.clear}
                className="hover:text-foreground"
                onClick={() => {
                  commit(null)
                  input.current?.focus()
                }}
              >
                <X className="size-3.5" />
              </Button>
            )}
            {sheet ? (
              <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger data-slot="bar-date-trigger" render={trigger} />
                <SheetContent
                  side="bottom"
                  ref={popup}
                  initialFocus={popup}
                  finalFocus={input}
                  className="mx-auto max-h-[92dvh] max-w-md gap-0 overflow-hidden rounded-t-xl motion-reduce:transition-none"
                >
                  <SheetTitle className="border-b border-edge px-3 py-4">
                    {title}
                  </SheetTitle>
                  {panel}
                </SheetContent>
              </Sheet>
            ) : (
              <Popover
                open={open}
                onOpenChange={(next, details) => {
                  // 点回输入框是继续输入，不关闭
                  const typing =
                    (details.reason === "outside-press" &&
                      inside(details.event.target)) ||
                    (details.reason === "focus-out" &&
                      document.activeElement === input.current)
                  if (!next && typing) return
                  setOpen(next)
                }}
              >
                <PopoverTrigger data-slot="bar-date-trigger" render={trigger} />
                <PopoverContent
                  aria-label={title}
                  align="end"
                  ref={popup}
                  initialFocus={(interaction) =>
                    // 点输入框打开时，焦点留在输入框里
                    document.activeElement === input.current
                      ? false
                      : interaction === "keyboard"
                        ? (popup.current?.querySelector<HTMLButtonElement>(
                            CALENDAR_STOP,
                          ) ?? true)
                        : (popup.current ?? false)
                  }
                  finalFocus={() => {
                    const stay = !leaving.current
                    leaving.current = false
                    return stay ? input.current : false
                  }}
                  className="w-72 gap-0 overflow-hidden p-0 motion-reduce:animate-none"
                >
                  {panel}
                </PopoverContent>
              </Popover>
            )}
          </>
        }
      />
      {name && (
        <input
          type="hidden"
          name={name}
          form={form}
          disabled={disabled}
          value={value ?? ""}
        />
      )}
    </>
  )
}

export { BarDate }
export type { BarDateLabels, BarDatePreset } from "./config"
export type { BarDateProps } from "./types"
