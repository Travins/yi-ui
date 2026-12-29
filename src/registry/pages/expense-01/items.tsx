"use client"

import * as React from "react"
import { Pencil, Plus, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { formatCents, type ExpenseLabels } from "./config"
import { ExpenseItemForm } from "./item-form"
import type { ExpenseCategory, ExpenseItem } from "./types"

type ExpenseItemsProps = {
  items: ExpenseItem[]
  categories: ExpenseCategory[]
  labels: ExpenseLabels
  /** 传入后可以增删改 */
  edit?: {
    /** 正在编辑的那一笔：已有的 ID、`"new"`，或没有 */
    active: string | null
    onActiveChange: (active: string | null) => void
    onChange: (items: ExpenseItem[]) => void
    today?: string
    disabled?: boolean
    /** 没有费用，或有一笔还没保存时的提示 */
    error?: string
  }
}

/** 费用明细：一笔一行，编辑时在原位展开表单。 */
function ExpenseItems({ items, categories, labels, edit }: ExpenseItemsProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const errorId = React.useId()
  // 「再记一笔」时换一张空表单
  const [added, setAdded] = React.useState(0)

  /** 表单收起后，把焦点还给对应的按钮 */
  function focus(target: string) {
    requestAnimationFrame(() =>
      root.current
        ?.querySelector<HTMLElement>(`[data-focus="${CSS.escape(target)}"]`)
        ?.focus(),
    )
  }

  function form(item: ExpenseItem | undefined, index: number) {
    if (!edit) return null
    return (
      <ExpenseItemForm
        key={item?.id ?? `new-${added}`}
        title={item ? labels.editItem(index) : labels.newItem}
        item={item}
        categories={categories}
        labels={labels}
        today={edit.today}
        disabled={edit.disabled}
        error={edit.error}
        onCancel={() => {
          edit.onActiveChange(null)
          focus(item?.id ?? "new")
        }}
        onSave={(value, again) => {
          const id = item?.id ?? `item-${Date.now()}`
          const next = { ...value, id }
          edit.onChange(
            item
              ? items.map((other) => (other.id === id ? next : other))
              : [...items, next],
          )
          edit.onActiveChange(again ? "new" : null)
          if (again) setAdded((count) => count + 1)
          else focus(item?.id ?? "new")
        }}
      />
    )
  }

  return (
    <div ref={root} data-slot="expense-01-items">
      <ol className="border-t border-edge">
        {items.map((item, i) => {
          const editing = edit?.active === item.id
          return (
            <li key={item.id} className="border-edge not-last:border-b">
              {editing ? (
                form(item, i + 1)
              ) : (
                <div
                  className={cn(
                    "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-(--expense-x) py-2.5 text-sm",
                    // 宽容器里排成表格：序号、日期、类型、说明、金额各一列
                    "@2xl/expense:items-baseline",
                    edit
                      ? "@2xl/expense:grid-cols-[1.5rem_6rem_5rem_minmax(0,1fr)_auto_auto]"
                      : "@2xl/expense:grid-cols-[1.5rem_6rem_5rem_minmax(0,1fr)_auto]",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="hidden font-mono text-xs text-muted-foreground @2xl/expense:block"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums @max-2xl/expense:order-3 @2xl/expense:text-sm">
                    {item.date}
                    <span className="@2xl/expense:hidden">
                      {" · "}
                      {categoryName(categories, item.category)}
                    </span>
                  </span>
                  <span className="hidden @2xl/expense:block">
                    {categoryName(categories, item.category)}
                  </span>
                  <span className="min-w-0 wrap-break-word @max-2xl/expense:order-1">
                    {item.description}
                  </span>
                  <span className="text-right font-mono tabular-nums @max-2xl/expense:order-2">
                    {formatCents(item.amountCents)}
                  </span>
                  {edit && (
                    <span className="-my-1 -mr-1.5 flex justify-end self-center @max-2xl/expense:order-4">
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        className="text-muted-foreground"
                        data-focus={item.id}
                        disabled={edit.disabled || !!edit.active}
                        aria-label={labels.editItem(i + 1)}
                        onClick={() => edit.onActiveChange(item.id)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        className="text-muted-foreground"
                        disabled={edit.disabled || !!edit.active}
                        aria-label={labels.removeItem(i + 1)}
                        onClick={() => {
                          edit.onChange(
                            items.filter((other) => other.id !== item.id),
                          )
                          focus("new")
                        }}
                      >
                        <Trash2 />
                      </Button>
                    </span>
                  )}
                </div>
              )}
            </li>
          )
        })}
        {edit?.active === "new" && <li>{form(undefined, 0)}</li>}
        {items.length === 0 && edit?.active !== "new" && (
          <li className="px-4 py-8 text-center text-sm text-muted-foreground">
            {labels.noItems}
          </li>
        )}
      </ol>
      {edit && edit.active !== "new" && (
        <div className="border-t border-dashed border-edge px-(--expense-x) py-2">
          <Button
            type="button"
            variant="ghost"
            className="-ml-2.5"
            data-focus="new"
            disabled={edit.disabled || !!edit.active}
            aria-invalid={edit.error && !edit.active ? true : undefined}
            aria-describedby={edit.error ? errorId : undefined}
            onClick={() => edit.onActiveChange("new")}
          >
            <Plus />
            {labels.addItem}
          </Button>
          {edit.error && !edit.active && (
            <p id={errorId} className="pt-1 pb-2 text-xs text-destructive">
              {edit.error}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

const categoryName = (categories: ExpenseCategory[], value: string) =>
  categories.find((category) => category.value === value)?.label ?? value

export { ExpenseItems }
