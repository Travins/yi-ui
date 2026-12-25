"use client"

import * as React from "react"
import { cva } from "class-variance-authority"
import { ChevronDown, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { useControllableState } from "@/registry/hooks/use-controllable-state"

import { DEFAULT_LABELS, SHEET_QUERY } from "./config"
import { memberPath } from "./org"
import { MemberPickerPanel, PanelView, fromList, toList } from "./panel"
import type { RawValue } from "./panel"
import { DepartmentIcon, MemberFace } from "./parts"
import type { MemberPickerProps } from "./types"
import { useOrgIndex } from "./use-org-index"

const memberPickerTriggerVariants = cva(
  [
    "flex w-full min-w-0 items-center gap-2 overflow-hidden rounded-md border border-edge bg-muted/60 pr-2.5 text-left transition-colors outline-none select-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
    "aria-expanded:border-foreground/25 aria-expanded:bg-muted aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
    // 放进网格工具栏：去掉外框、圆角和底色，铺满整格
    "in-data-[slot=grid-toolbar]:h-full! in-data-[slot=grid-toolbar]:rounded-none in-data-[slot=grid-toolbar]:border-0 in-data-[slot=grid-toolbar]:bg-transparent in-data-[slot=grid-toolbar]:hover:bg-muted in-data-[slot=grid-toolbar]:focus-visible:ring-inset in-data-[slot=grid-toolbar]:aria-expanded:bg-muted",
  ],
  {
    variants: {
      size: {
        sm: "h-7 text-xs pointer-coarse:h-9",
        default: "h-8 text-sm pointer-coarse:h-10",
        lg: "h-9 text-sm pointer-coarse:h-11",
      },
    },
    defaultVariants: { size: "default" },
  },
)

function subscribeScreen(notify: () => void) {
  const query = window.matchMedia(SHEET_QUERY)
  query.addEventListener("change", notify)
  return () => query.removeEventListener("change", notify)
}

/** 部门人员选择：方条字段打开按部门逐级浏览的面板，触屏改用底部面板。 */
function MemberPicker({
  data,
  select = "member",
  multiple = false,
  value: valueProp,
  defaultValue,
  onValueChange,
  max,
  fallbackNames,
  label,
  placeholder,
  size = "default",
  clearable = true,
  error,
  description,
  name,
  form,
  disabled = false,
  labels: overrides,
  className,
  id: idProp,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  ...props
}: MemberPickerProps) {
  const labels = { ...DEFAULT_LABELS, ...overrides }
  const autoId = React.useId()
  const id = idProp ?? autoId
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const popupRef = React.useRef<HTMLDivElement>(null)
  const searchRef = React.useRef<HTMLInputElement>(null)
  const [openState, setOpen] = React.useState(false)
  const open = openState && !disabled
  const sheet = React.useSyncExternalStore(
    subscribeScreen,
    () => window.matchMedia(SHEET_QUERY).matches,
    () => false,
  )
  const initial = defaultValue ?? fromList([], multiple)
  const [raw, setRaw] = useControllableState<RawValue>({
    prop: valueProp,
    defaultProp: initial,
    onChange: onValueChange as ((value: RawValue) => void) | undefined,
  })
  const value = React.useMemo(() => toList(raw), [raw])
  const state = useOrgIndex(data, open || value.length > 0)
  const { org } = state

  const initialRef = React.useRef(initial)
  React.useEffect(() => {
    initialRef.current = initial
  })
  React.useEffect(() => {
    const owner = form
      ? document.getElementById(form)
      : triggerRef.current?.closest("form")
    if (!owner) return
    function reset(event: Event) {
      queueMicrotask(() => {
        if (event.defaultPrevented) return
        setOpen(false)
        setRaw(initialRef.current)
      })
    }
    owner.addEventListener("reset", reset)
    return () => owner.removeEventListener("reset", reset)
  }, [form, setRaw])

  function change(next: string[]) {
    setRaw(fromList(next, multiple))
    if (!multiple) setOpen(false)
  }

  const people = value.map((item) => org?.members.get(item))
  const names = value.map(
    (item, i) =>
      (select === "member"
        ? people[i]?.name
        : org?.departments.get(item)?.node.name) ??
      fallbackNames?.[item] ??
      labels.unknown(item),
  )
  const locked = value.filter(
    (_, i) => select === "member" && people[i]?.disabled,
  )
  const canClear = clearable && !disabled && value.length > locked.length
  // 名称要等数据回来才知道，几个人也只提示一次
  const waiting =
    !org && !state.failed && value.some((item) => !fallbackNames?.[item])
  const text = waiting ? labels.loading : names.join(labels.separator)
  const detail =
    !multiple && org && people[0] ? memberPath(org, people[0]) : undefined

  const trigger = (
    <button
      type="button"
      ref={triggerRef}
      id={id}
      disabled={disabled}
      data-size={size}
      aria-labelledby={[labelledBy ?? `${id}-label`, `${id}-value`].join(" ")}
      {...(error ? { "aria-invalid": true } : undefined)}
      aria-describedby={
        [
          describedBy,
          error && `${id}-error`,
          description && `${id}-description`,
        ]
          .filter(Boolean)
          .join(" ") || undefined
      }
      title={text || undefined}
      className={memberPickerTriggerVariants({ size })}
    >
      <span
        id={`${id}-label`}
        className={cn(
          label
            ? "flex h-full shrink-0 items-center border-r border-edge px-2.5 text-muted-foreground in-data-[slot=grid-toolbar]:not-sr-only! in-data-[slot=grid-toolbar]:h-full! in-data-[slot=grid-toolbar]:border-r! in-data-[slot=grid-toolbar]:px-2.5! @max-[20rem]/member:sr-only"
            : "sr-only",
        )}
      >
        {ariaLabel ?? label ?? labels.title(select)}
      </span>
      <span
        id={`${id}-value`}
        className={cn(
          "flex min-w-0 flex-1 items-center gap-2",
          label ? "@max-[20rem]/member:pl-2.5" : "pl-2.5",
          // 清除按钮叠在右侧，给它让出位置
          canClear && "pr-6 pointer-coarse:pr-8",
        )}
      >
        {value.length && !waiting ? (
          <>
            {select === "member" ? (
              <span aria-hidden="true" className="flex shrink-0 -space-x-0.5">
                {value.slice(0, 3).map((item, i) => (
                  <MemberFace
                    key={item}
                    member={people[i] ?? { name: names[i]! }}
                    className={cn(
                      "ring-2 ring-background",
                      size === "sm" ? "size-4.5!" : "size-5!",
                    )}
                  />
                ))}
              </span>
            ) : (
              <DepartmentIcon className="size-5 bg-transparent" />
            )}
            <span className="min-w-0 truncate">{text}</span>
            {value.length > 2 && (
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {labels.summary(value.length, select)}
              </span>
            )}
            {detail && (
              <span className="min-w-0 shrink-[4] truncate text-xs text-muted-foreground">
                {detail}
              </span>
            )}
          </>
        ) : (
          <span className="truncate text-muted-foreground in-data-[slot=grid-toolbar]:text-foreground">
            {waiting
              ? labels.loading
              : (placeholder ?? labels.placeholder(select))}
          </span>
        )}
      </span>
      <ChevronDown
        aria-hidden="true"
        className="size-3.5 shrink-0 text-muted-foreground"
      />
    </button>
  )

  const title = label ?? ariaLabel ?? labels.title(select)
  const panel = (panelClassName: string) => (
    <PanelView
      {...state}
      select={select}
      multiple={multiple}
      value={value}
      max={max}
      labels={labels}
      fallbackNames={fallbackNames}
      searchRef={searchRef}
      onValueChange={change}
      className={panelClassName}
    />
  )

  return (
    <div
      {...props}
      data-slot="member-picker"
      data-size={size}
      className={cn(
        "@container/member w-full min-w-0 in-data-[slot=grid-toolbar]:h-full",
        className,
      )}
    >
      {label && (
        <label
          htmlFor={id}
          aria-hidden="true"
          className="mb-1.5 hidden text-xs text-muted-foreground in-data-[slot=grid-toolbar]:hidden! @max-[20rem]/member:block"
        >
          {label}
        </label>
      )}
      <div className="relative in-data-[slot=grid-toolbar]:h-full">
        {sheet ? (
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger data-slot="member-picker-trigger" render={trigger} />
            <SheetContent
              side="bottom"
              showCloseButton={false}
              ref={popupRef}
              // 不聚焦搜索框，免得软键盘一打开就挡住列表
              initialFocus={popupRef}
              finalFocus={triggerRef}
              className="mx-auto h-[85dvh]! max-w-2xl gap-0 overflow-hidden rounded-t-xl outline-none motion-reduce:transition-none"
            >
              <div className="flex h-13 shrink-0 items-center justify-between border-b border-edge pr-2 pl-3">
                <SheetTitle>{title}</SheetTitle>
                {!multiple && (
                  <SheetClose
                    aria-label={labels.close}
                    render={<Button variant="ghost" size="icon" />}
                  >
                    <X aria-hidden="true" />
                  </SheetClose>
                )}
              </div>
              {panel("h-auto min-h-0 flex-1")}
              {multiple && (
                <div className="shrink-0 border-t border-edge p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                  <SheetClose render={<Button size="lg" className="w-full" />}>
                    {labels.done}
                  </SheetClose>
                </div>
              )}
            </SheetContent>
          </Sheet>
        ) : (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
              data-slot="member-picker-trigger"
              render={trigger}
            />
            <PopoverContent
              ref={popupRef}
              aria-label={title}
              align="start"
              initialFocus={() => searchRef.current ?? popupRef.current}
              finalFocus={triggerRef}
              className={cn(
                "gap-0 overflow-hidden p-0 motion-reduce:animate-none",
                multiple
                  ? "w-[min(40rem,var(--available-width))]"
                  : "w-[min(max(22rem,var(--anchor-width)),var(--available-width))]",
              )}
            >
              {panel("h-[min(24rem,var(--available-height))]")}
            </PopoverContent>
          </Popover>
        )}
        {canClear && (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={labels.clear}
            className="absolute top-1/2 right-7 -translate-y-1/2 text-muted-foreground hover:text-foreground active:-translate-y-1/2! pointer-coarse:size-8"
            onClick={() => {
              // 清除后按钮消失，焦点回到字段上
              triggerRef.current?.focus()
              setRaw(fromList(locked, multiple))
            }}
          >
            <X aria-hidden="true" />
          </Button>
        )}
      </div>
      {name &&
        (multiple ? value : [value[0] ?? ""]).map((item, i) => (
          <input
            key={i}
            type="hidden"
            name={name}
            form={form}
            value={item}
            disabled={disabled}
          />
        ))}
      {error && (
        <p
          id={`${id}-error`}
          aria-hidden="true"
          className="mt-1.5 text-xs text-destructive"
        >
          {error}
        </p>
      )}
      {description && (
        <p
          id={`${id}-description`}
          className="mt-1.5 text-xs text-muted-foreground"
        >
          {description}
        </p>
      )}
      <span
        data-slot="member-picker-announcer"
        className="sr-only"
        aria-live="polite"
        aria-atomic="true"
      >
        {error ?? ""}
      </span>
    </div>
  )
}

export { MemberPicker, MemberPickerPanel, memberPickerTriggerVariants }
export type { MemberPickerLabels } from "./config"
export type {
  MemberPickerData,
  MemberPickerDepartment,
  MemberPickerMember,
  MemberPickerPanelProps,
  MemberPickerProps,
  MemberPickerSelect,
  MemberPickerSource,
} from "./types"
