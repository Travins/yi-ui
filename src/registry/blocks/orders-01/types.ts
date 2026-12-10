import type * as React from "react"
import type { DataTableLabels } from "@/registry/blocks/data-table-01/types"
import type {
  BarDateRangeValue,
  BarDateRangeLabels,
} from "@/registry/ui/bar-date-range/bar-date-range"
import type { BarSelectLabels } from "@/registry/ui/bar-select/types"
import type { AmountInputLabels } from "@/registry/ui/amount-input/config"
import type {
  DEFAULT_LABELS,
  STATUS_NAMES,
  PAY_NAMES,
  EVENT_NAMES,
} from "./config"

type OrderStatus = keyof typeof STATUS_NAMES
type PayMethod = keyof typeof PAY_NAMES
type OrderEvent = {
  kind: keyof typeof EVENT_NAMES
  at: string
  detail?: string
}
type Order = {
  id: string
  /** 业务所在地的 YYYY-MM-DD HH:mm */
  createdAt: string
  status: OrderStatus
  payMethod: PayMethod
  recipient: string
  phoneLast4: string
  /** 接口仅提供可展示的地址摘要。 */
  addressMasked: string
  items: { name: string; unitCents: number; quantity: number }[]
  shippingCents: number
  discountCents: number
  paidCents: number
  refundedCents: number
  invoice?: string
  events: OrderEvent[]
}
type OrderQuery = {
  keyword: string
  dateRange: BarDateRangeValue | null
  statuses: OrderStatus[]
  payMethods: PayMethod[]
  sort: { field: "createdAt" | "paidCents"; direction: "asc" | "desc" } | null
  page: number
  pageSize: number
}
type OrderSummary = { count: number; paidCents: number; refundedCents: number }
type OrderResult = { rows: Order[]; total: number; summary: OrderSummary }
type OrderAction = { id: string } & (
  | { type: "note"; note: string }
  | { type: "ship"; carrier: string; tracking: string }
  | { type: "refund"; amountCents: number; reason: string }
  | { type: "cancel" }
)
type OrderLabels = typeof DEFAULT_LABELS
type Orders01Props = React.ComponentProps<"div"> & {
  today?: string
  onQuery?: (params: OrderQuery) => Promise<OrderResult>
  onAction?: (action: OrderAction) => Promise<Order>
  labels?: Partial<OrderLabels> & {
    table?: Partial<DataTableLabels>
    date?: Partial<BarDateRangeLabels>
    select?: Partial<BarSelectLabels>
    amount?: Partial<AmountInputLabels>
  }
}
export type {
  Order,
  OrderEvent,
  OrderStatus,
  PayMethod,
  OrderQuery,
  OrderSummary,
  OrderResult,
  OrderAction,
  OrderLabels,
  Orders01Props,
}
