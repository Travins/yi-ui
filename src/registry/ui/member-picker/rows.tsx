"use client"

import * as React from "react"
import { ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"

import type { MemberPickerLabels } from "./config"
import {
  hasSelectedChild,
  isCovered,
  memberState,
  toggleDepartment,
  toggleMembers,
  type CheckState,
  type OrgIndex,
} from "./org"
import { CheckMark, DepartmentIcon, Highlight, MemberFace } from "./parts"
import type {
  MemberPickerDepartment,
  MemberPickerMember,
  MemberPickerSelect,
} from "./types"

/** 三种行共用的状态，由浏览区统一提供 */
type RowContext = {
  org: OrgIndex
  select: MemberPickerSelect
  multiple: boolean
  value: string[]
  picked: Set<string>
  max?: number
  labels: MemberPickerLabels
  /** 列表只占一个 Tab 停靠点，这是当前那一行 */
  activeKey: string | undefined
  onActive: (key: string) => void
  onChange: (value: string[]) => void
  onEnter: (node: MemberPickerDepartment) => void
}

type RowProps = {
  context: RowContext
  /** 列表的第一行，还没移动过焦点时由它接收 Tab */
  first: boolean
}

type SearchRowProps = RowProps & {
  /** 搜索时回车会选中的那一行 */
  active?: boolean
  range?: [number, number]
  path?: string
}

const ROW_BUTTON =
  "flex min-w-0 items-center gap-2 rounded-md text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
/** 触屏时勾选框右侧多留一些，既是点按区域，也让头像和部门图标对齐 */
const LEADING_CHECK = "pointer-coarse:mr-2"

function Row({
  rowKey,
  active,
  context,
  children,
}: {
  rowKey: string
  active?: boolean
  context: RowContext
  children: React.ReactNode
}) {
  return (
    <li
      data-slot="member-picker-row"
      data-row
      data-active={active || undefined}
      onFocus={() => context.onActive(rowKey)}
      className="flex h-9 items-stretch rounded-md text-sm hover:bg-muted has-focus-visible:bg-muted pointer-coarse:h-12 data-active:bg-muted"
    >
      {children}
    </li>
  )
}

function rowTabIndex({ activeKey }: RowContext, key: string, first: boolean) {
  return activeKey === key || (activeKey === undefined && first) ? 0 : -1
}

/** 多选是勾选框；单选点一下就完成，用按下状态表示当前项 */
function checkProps(multiple: boolean, state: CheckState) {
  return multiple
    ? { role: "checkbox", "aria-checked": state }
    : { "aria-pressed": state === true }
}

/** 勾上之后会超出上限的，直接标成不可用 */
function exceeds({ multiple, max, value }: RowContext, next: string[]) {
  return (
    multiple &&
    max !== undefined &&
    next.length > value.length &&
    next.length > max
  )
}

/** 部门能不能点进去：选部门时，没有下级就没必要进入 */
function canEnter(select: MemberPickerSelect, node: MemberPickerDepartment) {
  return select === "member" || !!node.children?.length
}

function departmentStatus(context: RowContext, node: MemberPickerDepartment) {
  const { org, select, multiple, value, picked } = context
  if (select === "member") {
    const members = org.reach(node.id)
    const { state, open } = memberState(picked, members)
    const next = toggleMembers(value, members)
    return { state, next, blocked: !open.length || exceeds(context, next) }
  }
  const covered = isCovered(org, picked, node.id)
  const state: CheckState =
    picked.has(node.id) || covered
      ? true
      : multiple && hasSelectedChild(org, picked, node.id)
        ? "mixed"
        : false
  const next = multiple ? toggleDepartment(org, value, node.id) : [node.id]
  return {
    state,
    next,
    blocked: covered || !!node.disabled || exceeds(context, next),
  }
}

function DepartmentRow({
  node,
  context,
  first,
  active,
  range,
  path,
}: SearchRowProps & { node: MemberPickerDepartment }) {
  const { org, select, multiple, labels } = context
  const key = `d:${node.id}`
  const branch = canEnter(select, node)
  const { state, next, blocked } = departmentStatus(context, node)
  const people =
    select === "member" ? labels.people(org.reach(node.id).length) : undefined
  // 单选成员时部门只是入口，不能被选中
  const checkable = select === "department" || multiple
  const tabIndex = rowTabIndex(context, key, first)
  const content = (
    <>
      <DepartmentIcon />
      <span className="min-w-0 truncate">
        <Highlight text={node.name} range={range} />
      </span>
      {path && (
        <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
          {path}
        </span>
      )}
      {people && (
        <span className="ml-auto shrink-0 text-xs text-muted-foreground tabular-nums">
          {people}
        </span>
      )}
    </>
  )
  return (
    <Row rowKey={key} active={active} context={context}>
      {checkable && (
        <button
          type="button"
          {...checkProps(multiple, state)}
          data-row-main={key}
          data-department={node.id}
          tabIndex={tabIndex}
          aria-disabled={blocked || undefined}
          aria-label={[node.name, people ?? path].filter(Boolean).join("，")}
          onClick={() => {
            if (!blocked) context.onChange(next)
          }}
          className={cn(
            ROW_BUTTON,
            "px-2",
            // 能进入下级时，勾选和进入是两个区域，点名称不会误选整个部门
            branch ? "shrink-0" : "flex-1",
          )}
        >
          <CheckMark
            state={state}
            round={!multiple}
            className={LEADING_CHECK}
          />
          {!branch && content}
        </button>
      )}
      {branch && (
        <button
          type="button"
          data-row-main={checkable ? undefined : key}
          data-department={node.id}
          tabIndex={tabIndex}
          aria-label={labels.enter(node.name)}
          onClick={() => context.onEnter(node)}
          className={cn(ROW_BUTTON, "flex-1 pr-2", !checkable && "pl-2")}
        >
          {content}
          <ChevronRight
            aria-hidden="true"
            className={cn(
              "size-4 shrink-0 text-muted-foreground",
              !people && "ml-auto",
            )}
          />
        </button>
      )}
    </Row>
  )
}

function MemberRow({
  member,
  context,
  first,
  active,
  range,
  path,
}: SearchRowProps & { member: MemberPickerMember }) {
  const { multiple, value, picked } = context
  const key = `m:${member.id}`
  const checked = picked.has(member.id)
  const next = multiple ? toggleMembers(value, [member]) : [member.id]
  const blocked = !!member.disabled || exceeds(context, next)
  return (
    <Row rowKey={key} active={active} context={context}>
      <button
        type="button"
        {...checkProps(multiple, checked)}
        data-row-main={key}
        tabIndex={rowTabIndex(context, key, first)}
        aria-disabled={blocked || undefined}
        onClick={() => {
          if (!blocked) context.onChange(next)
        }}
        className={cn(ROW_BUTTON, "flex-1 px-2")}
      >
        {multiple && <CheckMark state={checked} className={LEADING_CHECK} />}
        <MemberFace member={member} />
        <span className="max-w-[60%] shrink-0 truncate">
          <Highlight text={member.name} range={range} />
        </span>
        {(path || member.title) && (
          <span className="min-w-0 truncate text-xs text-muted-foreground">
            {[member.title, path].filter(Boolean).join(" · ")}
          </span>
        )}
        {!multiple && checked && <CheckMark state round className="ml-auto" />}
      </button>
    </Row>
  )
}

/** 部门里的第一行，连同全部下级一起勾选 */
function AllRow({
  node,
  context,
}: Omit<RowProps, "first"> & { node: MemberPickerDepartment }) {
  const { org, multiple, labels } = context
  const { state, next, blocked } = departmentStatus(context, node)
  return (
    <Row rowKey="all" context={context}>
      <button
        type="button"
        {...checkProps(multiple, state)}
        data-slot="member-picker-all"
        data-row-main="all"
        tabIndex={rowTabIndex(context, "all", true)}
        aria-disabled={blocked || undefined}
        onClick={() => {
          if (!blocked) context.onChange(next)
        }}
        className={cn(ROW_BUTTON, "flex-1 px-2")}
      >
        <CheckMark state={state} className={LEADING_CHECK} />
        <span>{labels.selectAll}</span>
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">
          {!!node.children?.length && `${labels.includesChildren} `}
          {labels.people(org.reach(node.id).length)}
        </span>
      </button>
    </Row>
  )
}

export { AllRow, DepartmentRow, MemberRow, canEnter }
export type { RowContext }
