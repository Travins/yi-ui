"use client"

import * as React from "react"
import { CalendarDays, ChevronDown } from "lucide-react"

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
import { cn } from "@/lib/utils"
import { useControllableState } from "@/registry/hooks/use-controllable-state"
import { useNow } from "@/registry/hooks/use-now"

import { DEFAULT_LABELS, defaultPresets } from "./config"
import { localDate, parseDate, type BarDateRangeValue } from "./dates"
import { RangePanel } from "./range-panel"
import type { BarDateRangeProps } from "./types"

const SHEET_QUERY = "(max-width: 639px), (pointer: coarse)"

function subscribeScreen(notify: () => void) {
  const query = window.matchMedia(SHEET_QUERY)
  query.addEventListener("change", notify)
  return () => query.removeEventListener("change", notify)
}

/** 以本地日期选择连续区间。底部面板内保留草稿，确定后才更新字段。 */
function BarDateRange({
  value: controlled,
  defaultValue = null,
  onValueChange,
  label,
  error,
  name,
  form,
  today: fixedToday,
  presets,
  clearable = false,
  min,
  max,
  disabled,
  maxDays,
  size = "default",
  presentation = "auto",
  labels: overrides,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  ...props
}: BarDateRangeProps) {
  const id = React.useId()
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const popupRef = React.useRef<HTMLDivElement>(null)
  const [open, setOpen] = React.useState(false)
  const [selectedName, setSelectedName] = React.useState<string>()
  const [value, setValue] = useControllableState({
    prop: controlled,
    defaultProp: defaultValue,
    onChange: onValueChange,
  })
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
  const labels = { ...DEFAULT_LABELS, ...overrides }
  const options = today
    ? (presets ?? defaultPresets(labels)).map((p) => ({
        label: p.label,
        range: p.getRange(today),
      }))
    : []
  const matches = options.filter(
    (p) => value && p.range.from === value.from && p.range.to === value.to,
  )
  const match = matches.find((p) => p.label === selectedName) ?? matches[0]
  const actual = value ? labels.range(value) : ""
  const fieldLabel = label ?? labels.title

  React.useEffect(() => {
    const owner = form
      ? document.getElementById(form)
      : triggerRef.current?.closest("form")
    if (!owner) return
    function reset(event: Event) {
      queueMicrotask(() => {
        if (event.defaultPrevented) return
        setSelectedName(undefined)
        setOpen(false)
        setValue(defaultValue)
      })
    }
    owner.addEventListener("reset", reset)
    return () => owner.removeEventListener("reset", reset)
  }, [defaultValue, form, setValue])

  function commit(next: BarDateRangeValue | null, preset?: string) {
    setSelectedName(preset)
    if (value?.from !== next?.from || value?.to !== next?.to) setValue(next)
    setOpen(false)
  }
  function initialFocus(interaction: string) {
    return interaction === "keyboard"
      ? (popupRef.current?.querySelector<HTMLButtonElement>(
          '[data-day][tabindex="0"]',
        ) ?? true)
      : (popupRef.current ?? false)
  }

  const panel = open && today && (
    <RangePanel
      value={value}
      today={today}
      sheet={sheet}
      labels={labels}
      clearable={clearable}
      presets={options}
      limits={{ min, max, maxDays, disabled }}
      onCommit={commit}
      onCancel={() => setOpen(false)}
    />
  )
  const trigger = (
    <Button
      type="button"
      ref={triggerRef}
      size={size}
      variant="ghost"
      data-slot="bar-date-range-trigger"
      aria-labelledby={
        labelledBy ? `${labelledBy} ${id}-value` : `${id}-label ${id}-value`
      }
      aria-invalid={!!error || undefined}
      aria-describedby={
        [describedBy, error && `${id}-error`].filter(Boolean).join(" ") ||
        undefined
      }
      title={actual || undefined}
      className={cn(
        "w-full min-w-0 justify-start gap-2 overflow-hidden rounded-md border border-edge bg-muted/60 pl-0 font-normal hover:bg-muted focus-visible:ring-inset aria-expanded:border-foreground/25 aria-expanded:bg-muted",
        "in-data-[slot=grid-toolbar]:h-full! in-data-[slot=grid-toolbar]:rounded-none in-data-[slot=grid-toolbar]:border-0 in-data-[slot=grid-toolbar]:bg-transparent in-data-[slot=grid-toolbar]:hover:bg-muted in-data-[slot=grid-toolbar]:aria-expanded:bg-muted",
        error && "border-destructive",
      )}
    >
      <span
        id={`${id}-label`}
        className={cn(
          "flex h-full shrink-0 items-center border-r border-edge px-2.5 text-muted-foreground in-data-[slot=grid-toolbar]:not-sr-only! in-data-[slot=grid-toolbar]:h-full! in-data-[slot=grid-toolbar]:border-r! in-data-[slot=grid-toolbar]:px-2.5! @max-[20rem]/date:sr-only",
          !label && "sr-only!",
        )}
      >
        {ariaLabel ?? fieldLabel}
      </span>
      <CalendarDays
        aria-hidden="true"
        className={cn(
          "size-3.5 text-muted-foreground @max-[20rem]/date:ml-2",
          !label && "ml-2",
          match && "@max-[20rem]/date:hidden",
        )}
      />
      <span
        id={`${id}-value`}
        className="flex min-w-0 flex-1 items-baseline gap-2 overflow-hidden"
      >
        {match && (
          <span className="shrink-0 font-medium @max-[20rem]/date:ml-2">
            {match.label}
          </span>
        )}
        <span
          className={cn(
            "truncate",
            value && "font-mono text-xs tabular-nums",
            (!value || match) && "text-muted-foreground",
          )}
        >
          {value ? (
            <>
              <span className="@max-[20rem]/date:sr-only">{actual}</span>
              <span
                aria-hidden="true"
                className="hidden @max-[20rem]/date:inline"
              >
                {(
                  overrides?.compactRange ??
                  overrides?.range ??
                  labels.compactRange
                )(value)}
              </span>
            </>
          ) : (
            labels.placeholder
          )}
        </span>
      </span>
      <ChevronDown
        aria-hidden="true"
        className="size-3.5 text-muted-foreground"
      />
    </Button>
  )
  return (
    <div
      {...props}
      data-slot="bar-date-range"
      data-size={size}
      className={cn(
        "@container/date w-full min-w-0 in-data-[slot=grid-toolbar]:h-full",
        className,
      )}
    >
      {label && (
        <span
          aria-hidden="true"
          className="mb-1.5 hidden text-xs text-muted-foreground in-data-[slot=grid-toolbar]:hidden! @max-[20rem]/date:block"
        >
          {label}
        </span>
      )}
      {sheet ? (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger data-slot="bar-date-range-trigger" render={trigger} />
          <SheetContent
            side="bottom"
            showCloseButton={false}
            ref={popupRef}
            initialFocus={initialFocus}
            finalFocus={triggerRef}
            className="mx-auto max-h-[92dvh] max-w-md gap-0 overflow-hidden rounded-t-xl motion-reduce:transition-none"
          >
            <SheetTitle className="border-b border-edge px-3 py-2">
              {label ?? labels.title}
            </SheetTitle>
            {panel}
          </SheetContent>
        </Sheet>
      ) : (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger data-slot="bar-date-range-trigger" render={trigger} />
          <PopoverContent
            aria-label={label ?? labels.title}
            align="start"
            finalFocus={triggerRef}
            ref={popupRef}
            initialFocus={initialFocus}
            className="max-h-[min(88dvh,var(--available-height))] w-[min(34rem,var(--available-width))] gap-0 overflow-hidden p-0 motion-reduce:animate-none"
          >
            {panel}
          </PopoverContent>
        </Popover>
      )}
      {name && (
        <>
          <input
            type="hidden"
            name={name + "_from"}
            form={form}
            value={value?.from ?? ""}
          />
          <input
            type="hidden"
            name={name + "_to"}
            form={form}
            value={value?.to ?? ""}
          />
        </>
      )}
      {error && (
        <p
          id={`${id}-error`}
          aria-hidden="true"
          className="mt-1 text-xs text-destructive"
        >
          {error}
        </p>
      )}
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {error ?? ""}
      </span>
    </div>
  )
}

export { BarDateRange }
export type { BarDateRangeValue } from "./dates"
export type { BarDateRangePreset, BarDateRangeLabels } from "./config"
export type { BarDateRangeProps } from "./types"
