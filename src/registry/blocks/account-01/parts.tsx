import { LoaderCircle } from "lucide-react"
import type * as React from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

import type { Account01Labels } from "./config"
import { useAccountAction } from "./utils"

function Account01Error({
  children,
  id,
}: {
  children: React.ReactNode
  id?: string
}) {
  if (!children) return null
  return (
    <p
      data-slot="account-01-error"
      id={id}
      role="alert"
      className="text-sm wrap-break-word text-destructive"
    >
      {children}
    </p>
  )
}

function Account01Field({
  id,
  label,
  children,
  hint,
  error,
}: {
  id: string
  label: string
  children: React.ReactNode
  hint?: string
  error?: string
}) {
  return (
    <div data-slot="account-01-field" className="grid min-w-0 gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      <Account01Error id={`${id}-error`}>{error}</Account01Error>
      {hint ? (
        <p
          id={`${id}-hint`}
          className="text-xs leading-5 text-muted-foreground"
        >
          {hint}
        </p>
      ) : null}
    </div>
  )
}

function Account01Row({
  icon: Icon,
  title,
  detail,
  actions,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "title"> & {
  icon?: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>
  title: React.ReactNode
  detail?: React.ReactNode
  actions?: React.ReactNode
}) {
  return (
    <div
      data-slot="account-01-row"
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3",
        className,
      )}
      {...props}
    >
      <div className="flex min-w-0 flex-1 basis-40 items-start gap-3">
        {Icon ? (
          <span className="grid size-8 shrink-0 place-items-center rounded-md border border-edge bg-muted/50">
            <Icon aria-hidden className="size-4" />
          </span>
        ) : null}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium wrap-break-word">{title}</p>
          {detail ? (
            <div className="mt-1 text-xs leading-5 wrap-break-word text-muted-foreground">
              {detail}
            </div>
          ) : null}
        </div>
      </div>
      {actions ? (
        <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      ) : null}
    </div>
  )
}

function Account01Group({
  title,
  children,
  className,
  ...props
}: React.ComponentProps<"section"> & { title: string }) {
  return (
    <section
      data-slot="account-01-group"
      className={cn(
        "min-w-0 border-t border-edge pt-4 focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
      {...props}
    >
      <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
      <div className="divide-y divide-edge">{children}</div>
    </section>
  )
}

function Account01Submit({
  pending,
  labels,
  children,
  ...props
}: React.ComponentProps<typeof Button> & {
  pending: boolean
  labels: Account01Labels
}) {
  return (
    <Button
      {...props}
      disabled={pending || props.disabled}
      aria-busy={pending || undefined}
    >
      {pending ? (
        <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
      ) : null}
      <span className="inline-grid place-items-center [&>span]:col-start-1 [&>span]:row-start-1">
        <span
          aria-hidden={pending || undefined}
          className={pending ? "invisible" : undefined}
        >
          {children}
        </span>
        {pending ? <span>{labels.pending}</span> : null}
      </span>
    </Button>
  )
}

const dialogClass =
  "max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain motion-reduce:animate-none"
const footerClass = "flex flex-wrap justify-end gap-2"

// 对话框边缘直接把焦点交给另一端的控件，避免焦点守卫将 Tab 交回背景。
function cycleDialogFocus(event: React.KeyboardEvent<HTMLElement>) {
  if (event.key !== "Tab" || event.defaultPrevented) return
  const controls = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>(
      "button, input, select, textarea, a[href], [tabindex]",
    ),
  ).filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.matches(":disabled") &&
      element.getClientRects().length > 0,
  )
  const first = controls[0]
  const last = controls.at(-1)
  if (!first || !last) {
    event.preventDefault()
    return
  }
  const current = event.currentTarget.ownerDocument.activeElement
  if (
    current === event.currentTarget ||
    current === (event.shiftKey ? first : last)
  ) {
    event.preventDefault()
    const next = event.shiftKey ? last : first
    next.focus()
  }
}

function Account01Dialog({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  trigger: React.ReactElement
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={trigger} />
      <DialogContent
        data-slot="account-01-dialog"
        className={dialogClass}
        onKeyDown={cycleDialogFocus}
        showCloseButton={false}
      >
        <div className="grid gap-2">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  )
}

function Account01DialogFooter({
  labels,
  pending,
  children,
}: {
  labels: Account01Labels
  pending: boolean
  children: React.ReactNode
}) {
  return (
    <div data-slot="account-01-dialog-footer" className={footerClass}>
      <DialogClose
        render={<Button type="button" variant="outline" disabled={pending} />}
      >
        {labels.cancel}
      </DialogClose>
      {children}
    </div>
  )
}

function Account01Confirm({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  children,
  labels,
  action,
  confirm,
  destructive,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  trigger?: React.ReactElement
  title: string
  description: string
  children?: React.ReactNode
  labels: Account01Labels
  action?: ReturnType<typeof useAccountAction>
  confirm?: () => void
  destructive?: boolean
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      {trigger ? <AlertDialogTrigger render={trigger} /> : null}
      <AlertDialogContent
        data-slot="account-01-confirm"
        className={cn(dialogClass, "w-[calc(100%-2rem)]")}
        onKeyDown={cycleDialogFocus}
      >
        <div className="grid gap-2">
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </div>
        {children}
        {confirm ? (
          <>
            <Account01Error>{action?.error}</Account01Error>
            <div className={footerClass}>
              <AlertDialogCancel disabled={action?.pending}>
                {labels.cancel}
              </AlertDialogCancel>
              <Account01Submit
                labels={labels}
                pending={action?.pending ?? false}
                variant={destructive ? "destructive" : "default"}
                onClick={confirm}
              >
                {labels.confirm}
              </Account01Submit>
            </div>
          </>
        ) : null}
      </AlertDialogContent>
    </AlertDialog>
  )
}

export {
  Account01Confirm,
  Account01Dialog,
  Account01DialogFooter,
  Account01Error,
  Account01Field,
  Account01Group,
  Account01Row,
  Account01Submit,
  cycleDialogFocus,
  footerClass,
}
