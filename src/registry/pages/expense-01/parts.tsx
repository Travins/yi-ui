import * as React from "react"

import { cn } from "@/lib/utils"
import { toRmbUppercase } from "@/registry/lib/chinese-number"

import type { ExpenseStatus } from "./claim"
import { formatCents, type ExpenseLabels } from "./config"

const STATUS_COLORS: Record<ExpenseStatus, string> = {
  draft: "bg-muted-foreground",
  revising: "bg-[color:var(--flow-amber)]",
  pending: "bg-[color:var(--flow-blue)]",
  approved: "bg-[color:var(--flow-green)]",
  rejected: "bg-destructive",
  withdrawn: "bg-muted-foreground",
}

/** 单据抬头：状态、标题、单号和报销人。 */
function ExpenseHeader({
  title,
  status,
  facts,
  labels,
  ref,
}: {
  title: string
  status: ExpenseStatus
  /** 单号、报销人、提交时间 */
  facts: { label: string; value: string }[]
  labels: ExpenseLabels
  /** 标题节点，单据切换到另一个阶段时把焦点移过来 */
  ref?: React.Ref<HTMLHeadingElement>
}) {
  return (
    <header
      data-slot="expense-01-header"
      className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b border-edge px-4 py-5 @4xl/expense:px-6"
    >
      <div className="min-w-0">
        <p
          role="status"
          data-slot="expense-01-status"
          className="flex items-center gap-2 text-sm text-muted-foreground"
        >
          <span
            aria-hidden="true"
            className={cn("size-2 rounded-[2px]", STATUS_COLORS[status])}
          />
          {labels.status[status]}
        </p>
        <h1
          ref={ref}
          tabIndex={-1}
          className="mt-1 text-xl font-semibold tracking-tight wrap-break-word outline-none"
        >
          {title}
        </h1>
      </div>
      {facts.length > 0 && (
        <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          {facts.map(({ label, value }) => (
            <div key={label} className="flex gap-2">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </header>
  )
}

/** 左边是单据内容，右边是审批；窄容器里依次往下排。 */
function ExpenseColumns({
  aside,
  children,
}: {
  aside: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div
      data-slot="expense-01-columns"
      className="grid grow content-start @4xl/expense:grid-cols-[minmax(0,1fr)_24rem] @4xl/expense:content-stretch"
    >
      <div className="min-w-0 @4xl/expense:[--expense-x:1.5rem]">
        {children}
      </div>
      <aside className="min-w-0 border-edge @max-4xl/expense:border-t @4xl/expense:border-l">
        {aside}
      </aside>
    </div>
  )
}

/** 一段内容：标题行加正文，段与段之间一条横线。 */
function ExpenseSection({
  title,
  extra,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"section">, "title"> & {
  title: string
  extra?: React.ReactNode
}) {
  const id = React.useId()
  return (
    <section
      data-slot="expense-01-section"
      aria-labelledby={id}
      className={cn("border-edge not-last:border-b", className)}
      {...props}
    >
      <div className="flex min-h-12 items-center justify-between gap-4 px-(--expense-x) py-2">
        <h2 id={id} className="text-sm font-medium">
          {title}
        </h2>
        {extra && <div className="text-xs text-muted-foreground">{extra}</div>}
      </div>
      {children}
    </section>
  )
}

/** 报销单底部的合计：小写和人民币大写对照。 */
function ExpenseTotal({
  cents,
  labels,
}: {
  cents: number
  labels: ExpenseLabels
}) {
  return (
    <div
      data-slot="expense-01-total"
      className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-edge bg-muted/30 px-(--expense-x) py-3"
    >
      <p className="text-sm">
        <span className="text-muted-foreground">
          {labels.total}（{labels.uppercase}）
        </span>
        {toRmbUppercase(String(cents / 100))}
      </p>
      <p className="ml-auto font-mono text-xl font-semibold tabular-nums">
        ¥{formatCents(cents)}
      </p>
    </div>
  )
}

export { ExpenseColumns, ExpenseHeader, ExpenseSection, ExpenseTotal }
