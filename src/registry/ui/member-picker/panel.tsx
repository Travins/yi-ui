"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useControllableState } from "@/registry/hooks/use-controllable-state"

import { Browser } from "./browser"
import { DEFAULT_LABELS, type MemberPickerLabels } from "./config"
import { Notice } from "./parts"
import { Selected } from "./selected"
import type { MemberPickerPanelProps, MemberPickerSelect } from "./types"
import { useOrgIndex, type OrgState } from "./use-org-index"

type RawValue = string | string[] | null

/** 组件内部统一按数组处理，单选只在边界上转换 */
function toList(value: RawValue | undefined): string[] {
  return Array.isArray(value) ? value : value ? [value] : []
}
function fromList(value: string[], multiple: boolean): RawValue {
  return multiple ? value : (value[0] ?? null)
}

type PanelViewProps = Omit<
  React.ComponentProps<"div">,
  "onChange" | "onSelect"
> &
  OrgState & {
    select: MemberPickerSelect
    multiple: boolean
    value: string[]
    max?: number
    labels: MemberPickerLabels
    fallbackNames?: Record<string, string>
    searchRef?: React.Ref<HTMLInputElement>
    onValueChange: (value: string[]) => void
  }

/** 不管数据和取值从哪里来，弹层与内嵌面板共用。 */
function PanelView({
  org,
  failed,
  retry,
  select,
  multiple,
  value,
  max,
  labels,
  fallbackNames,
  searchRef,
  onValueChange,
  className,
  ...props
}: PanelViewProps) {
  const nameOf = (id: string) =>
    (select === "member"
      ? org?.members.get(id)?.name
      : org?.departments.get(id)?.node.name) ??
    fallbackNames?.[id] ??
    labels.unknown(id)
  return (
    <div
      role="group"
      aria-label={labels.title(select)}
      {...props}
      data-slot="member-picker-panel"
      className={cn(
        "@container/panel h-96 w-full min-w-0 overflow-hidden",
        className,
      )}
    >
      {org ? (
        <div className="flex h-full flex-col @lg/panel:flex-row">
          {multiple && (
            <Selected
              org={org}
              select={select}
              value={value}
              max={max}
              labels={labels}
              nameOf={nameOf}
              onChange={onValueChange}
            />
          )}
          <Browser
            org={org}
            select={select}
            multiple={multiple}
            value={value}
            max={max}
            labels={labels}
            searchRef={searchRef}
            onChange={onValueChange}
          />
        </div>
      ) : (
        <Notice role="status" loading={!failed}>
          {failed ? labels.failed : labels.loading}
          {failed && (
            <Button type="button" variant="outline" onClick={retry}>
              {labels.retry}
            </Button>
          )}
        </Notice>
      )}
    </div>
  )
}

/** 直接放在页面或对话框里的选择面板。外框由调用方决定，高度用 `className` 调整。 */
function MemberPickerPanel({
  data,
  select = "member",
  multiple = false,
  value: valueProp,
  defaultValue,
  onValueChange,
  max,
  fallbackNames,
  labels,
  ...props
}: MemberPickerPanelProps) {
  const state = useOrgIndex(data, true)
  const [value, setValue] = useControllableState<RawValue>({
    prop: valueProp,
    defaultProp: defaultValue ?? fromList([], multiple),
    onChange: onValueChange as ((value: RawValue) => void) | undefined,
  })
  const list = React.useMemo(() => toList(value), [value])
  return (
    <PanelView
      {...props}
      {...state}
      select={select}
      multiple={multiple}
      value={list}
      max={max}
      labels={{ ...DEFAULT_LABELS, ...labels }}
      fallbackNames={fallbackNames}
      onValueChange={(next) => setValue(fromList(next, multiple))}
    />
  )
}

export { MemberPickerPanel, PanelView, fromList, toList }
export type { RawValue }
