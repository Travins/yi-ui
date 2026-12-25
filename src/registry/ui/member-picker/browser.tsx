"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

import { SEARCH_LIMIT, type MemberPickerLabels } from "./config"
import { formatPath, memberPath, searchOrg, type OrgIndex } from "./org"
import { Notice } from "./parts"
import { PathBar } from "./path-bar"
import {
  AllRow,
  DepartmentRow,
  MemberRow,
  canEnter,
  type RowContext,
} from "./rows"
import { SearchField } from "./search-field"
import type { MemberPickerDepartment, MemberPickerSelect } from "./types"

/** 打开时直接定位到已选内容所在的部门；只有一家公司时至少进入公司这一层。 */
function initialTrail(
  org: OrgIndex,
  select: MemberPickerSelect,
  value: string[],
): MemberPickerDepartment[] {
  const first = value[0]
  if (value.length === 1 && first) {
    const path =
      select === "department"
        ? org.departments.get(first)?.path.slice(0, -1)
        : org.members
            .get(first)
            ?.departmentIds.map((id) => org.departments.get(id)?.path)
            .find(Boolean)
    if (path?.length) return path
  }
  return org.roots.length === 1 && org.roots[0]!.children?.length
    ? org.roots
    : []
}

/** 左侧浏览区：搜索框、面包屑，以及当前部门的下级和成员。 */
function Browser({
  org,
  select,
  multiple,
  value,
  max,
  labels,
  searchRef,
  onChange,
}: {
  org: OrgIndex
  select: MemberPickerSelect
  multiple: boolean
  value: string[]
  max?: number
  labels: MemberPickerLabels
  searchRef?: React.Ref<HTMLInputElement>
  onChange: (value: string[]) => void
}) {
  const listRef = React.useRef<HTMLUListElement>(null)
  const crumbsRef = React.useRef<HTMLOListElement>(null)
  const [query, setQuery] = React.useState("")
  const [trail, setTrail] = React.useState(() =>
    initialTrail(org, select, value),
  )
  const [direction, setDirection] = React.useState<"in" | "out" | null>(null)
  const [activeKey, setActiveKey] = React.useState<string>()
  // 进出部门会换掉整个列表，渲染后要把焦点放到新列表里对应的行
  const focusNext = React.useRef<string | true | null>(null)

  const picked = React.useMemo(() => new Set(value), [value])
  const searching = query.trim() !== ""
  const results = React.useMemo(
    () => (searching ? searchOrg(org, query, select) : []),
    [org, query, searching, select],
  )
  const here = trail.at(-1)
  const current = here && org.departments.get(here.id)
  const childNodes = here ? (current?.children ?? []) : org.roots
  const directMembers =
    select === "department"
      ? []
      : here
        ? (current?.members ?? [])
        : org.unassigned
  // 选人时唯一的公司就是最外层；选部门时要能退出去，选中公司本身
  const single = select === "member" && org.roots.length === 1
  const listKey = searching
    ? "search"
    : `path:${trail.map((node) => node.id).join("/")}`

  React.useEffect(() => {
    crumbsRef.current?.scrollTo({ left: crumbsRef.current.scrollWidth })
    const wanted = focusNext.current
    focusNext.current = null
    if (!wanted) return
    const rows = getRows()
    const target = rows.find((row) => row.dataset.rowMain === wanted) ?? rows[0]
    // 空部门没有行可聚焦，退回到面包屑，焦点不能丢到页面上
    ;(target ?? crumbsRef.current?.querySelector("button"))?.focus()
  }, [listKey])

  function getRows() {
    return Array.from(
      listRef.current?.querySelectorAll<HTMLElement>("[data-row-main]") ?? [],
    )
  }
  function search(next: string) {
    setQuery(next)
    setActiveKey(undefined)
  }
  function enter(node: MemberPickerDepartment) {
    focusNext.current = true
    setDirection("in")
    search("")
    setTrail(org.departments.get(node.id)!.path)
  }
  function leave(depth: number) {
    const child = trail[depth]
    if (!child) return
    focusNext.current = `d:${child.id}`
    setDirection("out")
    setActiveKey(`d:${child.id}`)
    setTrail(trail.slice(0, depth))
  }

  function keydown(event: React.KeyboardEvent) {
    const rows = getRows()
    const row = (event.target as HTMLElement).closest("[data-row]")
    const at = rows.findIndex((item) => row?.contains(item))
    const node = org.departments.get(rows[at]?.dataset.department ?? "")?.node
    switch (event.key) {
      case "ArrowDown":
        rows[Math.min(at + 1, rows.length - 1)]?.focus()
        break
      case "ArrowUp":
        rows[Math.max(at - 1, 0)]?.focus()
        break
      case "Home":
        rows[0]?.focus()
        break
      case "End":
        rows.at(-1)?.focus()
        break
      case "ArrowRight":
        if (!node || !canEnter(select, node)) return
        enter(node)
        break
      case "ArrowLeft":
        if (searching || trail.length <= (single ? 1 : 0)) return
        leave(trail.length - 1)
        break
      default:
        return
    }
    event.preventDefault()
  }

  const context: RowContext = {
    org,
    select,
    multiple,
    value,
    picked,
    max,
    labels,
    activeKey,
    onActive: setActiveKey,
    onChange,
    onEnter: enter,
  }
  const showAll =
    multiple &&
    select === "member" &&
    current &&
    org.reach(current.node.id).length > 0
  const empty = searching
    ? !results.length
    : !childNodes.length && !directMembers.length

  return (
    <div
      data-slot="member-picker-browser"
      className="flex min-h-0 min-w-0 flex-1 flex-col"
    >
      <SearchField
        inputRef={searchRef}
        label={labels.search(select)}
        clearLabel={labels.clearSearch}
        value={query}
        onChange={search}
        onDown={() => getRows()[0]?.focus()}
        onSubmit={() => getRows()[0]?.click()}
      />
      <div className="flex h-9 shrink-0 items-center px-3 text-xs text-muted-foreground pointer-coarse:h-11">
        {searching ? (
          <span aria-hidden="true">{labels.results(results.length)}</span>
        ) : (
          <PathBar
            ref={crumbsRef}
            trail={trail}
            single={single}
            labels={labels}
            onLeave={leave}
          />
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-1 pb-1">
        {empty ? (
          <Notice>
            {searching ? labels.noResults : labels.emptyDepartment}
          </Notice>
        ) : (
          <ul
            ref={listRef}
            key={listKey}
            data-slot="member-picker-list"
            aria-label={
              searching
                ? labels.results(results.length)
                : (here?.name ?? labels.root)
            }
            onKeyDown={keydown}
            className={cn(
              "duration-150 motion-reduce:animate-none",
              direction && !searching && "animate-in fade-in-0",
              direction === "in" && !searching && "slide-in-from-right-2",
              direction === "out" && !searching && "slide-in-from-left-2",
            )}
          >
            {searching ? (
              results.slice(0, SEARCH_LIMIT).map((result, i) => {
                const shared = {
                  context,
                  first: i === 0,
                  active: i === 0,
                  range: result.match.range,
                }
                return result.type === "member" ? (
                  <MemberRow
                    key={`m:${result.node.id}`}
                    {...shared}
                    member={result.node}
                    path={memberPath(org, result.node)}
                  />
                ) : (
                  <DepartmentRow
                    key={`d:${result.node.id}`}
                    {...shared}
                    node={result.node}
                    path={formatPath(
                      org,
                      org.departments.get(result.node.id)!.path.slice(0, -1),
                    )}
                  />
                )
              })
            ) : (
              <>
                {showAll && <AllRow node={current.node} context={context} />}
                {childNodes.map((node, i) => (
                  <DepartmentRow
                    key={`d:${node.id}`}
                    context={context}
                    first={!showAll && i === 0}
                    node={node}
                  />
                ))}
                {directMembers.map((member, i) => (
                  <MemberRow
                    key={`m:${member.id}`}
                    context={context}
                    first={!showAll && !childNodes.length && i === 0}
                    member={member}
                  />
                ))}
              </>
            )}
          </ul>
        )}
        {searching && results.length > SEARCH_LIMIT && (
          <p className="px-2 py-3 text-center text-xs text-muted-foreground">
            {labels.more(SEARCH_LIMIT)}
          </p>
        )}
      </div>
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {searching ? labels.results(results.length) : ""}
      </span>
    </div>
  )
}

export { Browser }
