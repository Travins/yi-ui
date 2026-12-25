"use client"

import * as React from "react"
import { X } from "lucide-react"

import { Button } from "@/components/ui/button"

import type { MemberPickerLabels } from "./config"
import { formatPath, memberPath, type OrgIndex } from "./org"
import { DepartmentIcon, MemberFace } from "./parts"
import type { MemberPickerSelect } from "./types"

/** 已选栏：宽面板在右侧竖排，窄面板变成搜索框下方横向滚动的一行，用同一份 DOM。 */
function Selected({
  org,
  select,
  value,
  max,
  labels,
  nameOf,
  onChange,
}: {
  org: OrgIndex
  select: MemberPickerSelect
  value: string[]
  max?: number
  labels: MemberPickerLabels
  nameOf: (id: string) => string
  onChange: (value: string[]) => void
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const listRef = React.useRef<HTMLUListElement>(null)
  // 不能移除的人清空时也要留下
  const locked = value.filter(
    (id) => select === "member" && org.members.get(id)?.disabled,
  )

  const count = React.useRef(value.length)
  React.useEffect(() => {
    // 横排时新选的人在最右边，滚过去才看得到
    if (value.length > count.current)
      listRef.current?.scrollTo({
        left: listRef.current.scrollWidth,
        top: listRef.current.scrollHeight,
      })
    count.current = value.length
  }, [value.length])

  function remove(id: string) {
    const buttons = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>("button") ?? [],
    )
    const at = buttons.findIndex((button) => button.dataset.id === id)
    // 被移除的按钮会消失，先把焦点交给相邻的一个
    const next = buttons[at + 1] ?? buttons[at - 1] ?? ref.current
    next?.focus()
    onChange(value.filter((item) => item !== id))
  }

  return (
    <div
      ref={ref}
      tabIndex={-1}
      data-slot="member-picker-selected"
      className="flex h-11 shrink-0 items-center gap-2 border-b border-edge px-3 outline-none @lg/panel:order-last @lg/panel:h-auto! @lg/panel:w-56 @lg/panel:flex-col @lg/panel:items-stretch @lg/panel:gap-0 @lg/panel:border-b-0 @lg/panel:border-l @lg/panel:px-0 @2xl/panel:w-64 pointer-coarse:h-13"
    >
      <div className="contents @lg/panel:flex @lg/panel:h-10 @lg/panel:shrink-0 @lg/panel:items-center @lg/panel:justify-between @lg/panel:border-b @lg/panel:border-edge @lg/panel:pr-1.5 @lg/panel:pl-3 @lg/panel:pointer-coarse:h-12">
        <span
          aria-live="polite"
          aria-atomic="true"
          className="shrink-0 text-xs text-muted-foreground tabular-nums"
        >
          {labels.selected(value.length, max)}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={value.length === locked.length}
          className="order-last -mr-2 text-muted-foreground @lg/panel:mr-0"
          onClick={() => {
            ref.current?.focus()
            onChange(locked)
          }}
        >
          {labels.clear}
        </Button>
      </div>
      {value.length ? (
        <ul
          ref={listRef}
          className="flex min-w-0 flex-1 [scrollbar-width:none] items-center gap-1.5 overflow-x-auto @lg/panel:block @lg/panel:min-h-0 @lg/panel:[scrollbar-width:auto] @lg/panel:overflow-x-hidden @lg/panel:overflow-y-auto @lg/panel:overscroll-contain @lg/panel:p-1"
        >
          {value.map((id) => {
            const member = select === "member" ? org.members.get(id) : undefined
            const department =
              select === "department" ? org.departments.get(id) : undefined
            const name = nameOf(id)
            const path = member
              ? memberPath(org, member)
              : department
                ? formatPath(org, department.path.slice(0, -1))
                : ""
            return (
              <li
                key={id}
                data-slot="member-picker-selected-item"
                className="flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-edge pl-1 text-xs @lg/panel:h-9 @lg/panel:gap-2 @lg/panel:border-0 @lg/panel:pr-0.5 @lg/panel:pl-2 @lg/panel:text-sm @lg/panel:hover:bg-muted pointer-coarse:h-9 @lg/panel:pointer-coarse:h-12"
              >
                {select === "member" ? (
                  <MemberFace
                    member={member ?? { name }}
                    className="size-5! @lg/panel:size-6!"
                  />
                ) : (
                  <DepartmentIcon className="size-5 @lg/panel:size-6" />
                )}
                <span className="max-w-32 truncate @lg/panel:max-w-none @lg/panel:min-w-12 @lg/panel:shrink-[0.5]">
                  {name}
                </span>
                {path && (
                  <span className="hidden min-w-0 flex-1 truncate text-xs text-muted-foreground @lg/panel:block">
                    {path}
                  </span>
                )}
                {locked.includes(id) ? (
                  <span className="w-1.5" />
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    data-id={id}
                    aria-label={labels.remove(name)}
                    className="ml-auto text-muted-foreground hover:text-foreground focus-visible:ring-inset pointer-coarse:size-9"
                    onClick={() => remove(id)}
                  >
                    <X aria-hidden="true" />
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground @lg/panel:p-3">
          {labels.emptySelection}
        </p>
      )}
    </div>
  )
}

export { Selected }
