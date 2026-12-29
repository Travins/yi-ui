"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { AmountInput } from "@/registry/ui/amount-input/amount-input"
import { BarDate } from "@/registry/ui/bar-date/bar-date"
import { BarField } from "@/registry/ui/bar-field/bar-field"
import { BarSelect } from "@/registry/ui/bar-select/bar-select"

import { toCents, type ExpenseLabels } from "./config"
import type { ExpenseCategory, ExpenseItem } from "./types"

type ExpenseItemFormProps = {
  title: string
  item?: ExpenseItem
  categories: ExpenseCategory[]
  labels: ExpenseLabels
  today?: string
  disabled?: boolean
  /** 没保存就提交整张报销单时的提示 */
  error?: string
  onCancel: () => void
  /** `again` 为真时保存后接着记下一笔 */
  onSave: (item: Omit<ExpenseItem, "id">, again: boolean) => void
}

/** 一笔费用的表单，按 Enter 保存。 */
function ExpenseItemForm({
  title,
  item,
  categories,
  labels,
  today,
  disabled,
  error,
  onCancel,
  onSave,
}: ExpenseItemFormProps) {
  const root = React.useRef<HTMLFormElement>(null)
  const errorId = React.useId()
  const [date, setDate] = React.useState<string | null>(item?.date ?? null)
  const [category, setCategory] = React.useState(item?.category ?? "")
  const [description, setDescription] = React.useState(item?.description ?? "")
  const [amount, setAmount] = React.useState(
    item ? String(item.amountCents / 100) : "",
  )
  const [attempted, setAttempted] = React.useState(false)
  const errors = {
    date: !date && labels.dateRequired,
    category: !category && labels.categoryRequired,
    description: !description.trim() && labels.descriptionRequired,
    amount: !toCents(amount) && labels.amountRequired,
  }
  const show = (message: string | false) => (attempted && message) || undefined

  // 展开后直接开始填第一项
  React.useEffect(() => {
    root.current?.querySelector("input")?.focus()
  }, [])

  function save(again: boolean) {
    setAttempted(true)
    if (Object.values(errors).some(Boolean)) {
      requestAnimationFrame(() =>
        root.current
          ?.querySelector<HTMLElement>("[aria-invalid=true]")
          ?.focus(),
      )
      return
    }
    onSave(
      {
        date: date!,
        category,
        description: description.trim(),
        amountCents: toCents(amount),
      },
      again,
    )
  }

  return (
    <form
      ref={root}
      noValidate
      aria-label={title}
      data-slot="expense-01-item-form"
      className="grid gap-3 bg-muted/30 px-(--expense-x) py-4 @2xl/expense:grid-cols-2"
      onKeyDown={(event) => {
        // 日历等弹层自己处理了 Esc 时，不收起表单
        if (event.key === "Escape" && !event.defaultPrevented) onCancel()
      }}
      onSubmit={(event) => {
        event.preventDefault()
        save(false)
      }}
    >
      <BarDate
        label={labels.date}
        required
        clearable={false}
        max={today}
        today={today}
        disabled={disabled}
        value={date}
        onValueChange={setDate}
        error={show(errors.date)}
      />
      <BarSelect
        label={labels.category}
        placeholder={labels.categoryPlaceholder}
        clearable={false}
        disabled={disabled}
        options={categories}
        value={category}
        onValueChange={(next) => setCategory(next ?? "")}
        error={show(errors.category)}
      />
      <BarField
        label={labels.description}
        placeholder={labels.descriptionPlaceholder}
        maxLength={60}
        disabled={disabled}
        value={description}
        onValueChange={setDescription}
        error={show(errors.description)}
      />
      <AmountInput
        label={labels.amount}
        showUppercase={false}
        showApproximate={false}
        disabled={disabled}
        value={amount}
        onValueChange={setAmount}
        error={show(errors.amount)}
      />
      <div className="flex flex-wrap items-center gap-2 @2xl/expense:col-span-2">
        <Button
          type="submit"
          disabled={disabled}
          aria-describedby={error ? errorId : undefined}
        >
          {labels.saveItem}
        </Button>
        {!item && (
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            onClick={() => save(true)}
          >
            {labels.saveAndAdd}
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          disabled={disabled}
          onClick={onCancel}
        >
          {labels.cancel}
        </Button>
        {error && (
          <p id={errorId} className="text-xs text-destructive">
            {error}
          </p>
        )}
      </div>
    </form>
  )
}

export { ExpenseItemForm }
