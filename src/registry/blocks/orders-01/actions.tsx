"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog"
import { AmountInput } from "@/registry/ui/amount-input/amount-input"
import { BarField } from "@/registry/ui/bar-field/bar-field"
import { decimal, money, parseCents } from "./money"
import type { Order, OrderAction, OrderLabels, Orders01Props } from "./types"

function OrderActions({
  order,
  labels,
  amountLabels,
  onSubmit,
  busy,
}: {
  order: Order
  labels: OrderLabels
  amountLabels: NonNullable<Orders01Props["labels"]>["amount"]
  onSubmit: (action: OrderAction) => Promise<void>
  busy: boolean
}) {
  const [mode, setMode] = React.useState<OrderAction["type"] | null>(null)
  const [text, setText] = React.useState("")
  const [tracking, setTracking] = React.useState("")
  const [amount, setAmount] = React.useState("")
  const [error, setError] = React.useState("")
  const [notice, setNotice] = React.useState("")
  const [confirmation, setConfirmation] = React.useState<
    (OrderAction & { type: "refund" }) | null
  >(null)
  const returnRef = React.useRef<HTMLButtonElement>(null)
  const remaining = order.paidCents - order.refundedCents
  function choose(next: typeof mode) {
    setMode(next)
    setText("")
    setAmount("")
    setTracking("")
    setError("")
    setNotice("")
  }
  async function submit(action: OrderAction) {
    setError("")
    try {
      await onSubmit(action)
      choose(null)
      setNotice(labels.saved)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : labels.actionError)
    }
  }
  function prepare(event: React.FormEvent) {
    event.preventDefault()
    const id = order.id,
      input = text.trim()
    if (mode === "note") {
      if (!input) return setError(labels.noteRequired)
      void submit({ type: mode, id, note: input })
    }
    if (mode === "ship") {
      if (!input) return setError(labels.carrierRequired)
      if (!/^[a-z0-9]{6,32}$/i.test(tracking.trim()))
        return setError(labels.trackingInvalid)
      void submit({ type: mode, id, carrier: input, tracking: tracking.trim() })
    }
    if (mode === "refund") {
      const cents = parseCents(amount)
      if (!cents || cents > remaining) return setError(labels.amountInvalid)
      if (!input) return setError(labels.reasonRequired)
      setError("")
      setConfirmation({ type: mode, id, amountCents: cents, reason: input })
    }
    if (mode === "cancel") void submit({ type: mode, id })
  }
  const modes: OrderAction["type"][] = ["note"]
  if (order.status === "processing") modes.push("ship")
  if (
    remaining > 0 &&
    ["processing", "shipped", "completed", "refunding"].includes(order.status)
  )
    modes.push("refund")
  if (order.status === "unpaid") modes.push("cancel")
  return (
    <section data-slot="order-actions" className="grid gap-3">
      <h3 className="text-sm font-semibold">{labels.operations}</h3>
      <div className="flex flex-wrap gap-2">
        {modes.map((type) => (
          <Button
            key={type}
            variant={mode === type ? "secondary" : "outline"}
            disabled={busy}
            aria-pressed={mode === type}
            onClick={() => choose(type)}
          >
            {labels[type]}
          </Button>
        ))}
      </div>
      {mode && (
        <form
          noValidate
          onSubmit={prepare}
          className="grid gap-3"
          onChange={() => setError("")}
        >
          {mode === "refund" && (
            <>
              <p className="text-xs text-muted-foreground">
                {labels.refundable}{" "}
                <span className="font-mono">{money(remaining)}</span>
              </p>
              <AmountInput
                label={labels.amountField}
                value={amount}
                min="0.01"
                max={decimal(remaining)}
                disabled={busy}
                labels={amountLabels}
                onValueChange={setAmount}
                showApproximate={false}
              />
            </>
          )}
          {mode !== "cancel" && (
            <BarField
              key={mode}
              label={
                mode === "ship"
                  ? labels.carrier
                  : mode === "note"
                    ? labels.noteField
                    : labels.reason
              }
              value={text}
              disabled={busy}
              onValueChange={setText}
            />
          )}
          {mode === "ship" && (
            <BarField
              label={labels.tracking}
              value={tracking}
              disabled={busy}
              onValueChange={setTracking}
              autoCapitalize="characters"
              spellCheck={false}
            />
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() => choose(null)}
            >
              {labels.close}
            </Button>
            <Button type="submit" ref={returnRef} disabled={busy}>
              {busy ? labels.busy : labels.submit}
            </Button>
          </div>
        </form>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <span
        role="status"
        className="text-xs text-muted-foreground empty:hidden"
      >
        {notice}
      </span>
      <AlertDialog
        open={!!confirmation}
        onOpenChange={(open) => {
          if (!open) setConfirmation(null)
        }}
      >
        <AlertDialogContent finalFocus={returnRef}>
          <AlertDialogTitle>{labels.confirmRefund}</AlertDialogTitle>
          <AlertDialogDescription>
            {confirmation &&
              labels.refundPrompt(order.id, money(confirmation.amountCents))}
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>{labels.close}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!confirmation) return
                setConfirmation(null)
                void submit(confirmation)
              }}
            >
              {labels.confirmRefund}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
export { OrderActions }
