import type * as React from "react"
import { toRmbUppercase } from "@/registry/lib/chinese-number"
import {
  Timeline,
  TimelineItem,
  TimelineMarker,
  TimelineConnector,
  TimelineContent,
  TimelineTitle,
  TimelineDescription,
  TimelineTime,
} from "@/registry/ui/timeline/timeline"
import { StatBadge } from "@/registry/ui/stat-card/stat-card"
import { CopyOrder } from "./columns"
import { STATUS_TONES } from "./config"
import { decimal, isUnpaidStatus, money } from "./money"
import type { Order, OrderLabels } from "./types"

function DetailGroup({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section data-slot="order-detail-group" className="grid gap-3">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  )
}
function Fact({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div
      data-slot="order-fact"
      className="flex items-baseline justify-between gap-4"
    >
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right break-words">{children}</dd>
    </div>
  )
}
function OrderDetail({
  order,
  labels,
  children,
}: {
  order: Order
  labels: OrderLabels
  children?: React.ReactNode
}) {
  const subtotal = order.items.reduce(
    (sum, p) => sum + p.unitCents * p.quantity,
    0,
  )
  // 待付款、已取消的订单还没有实付，显示按明细算出的应付金额，避免「实付 ¥0.00」和上面的金额构成对不上
  const unpaid = order.paidCents === 0 && isUnpaidStatus(order.status)
  const total = unpaid
    ? Math.max(0, subtotal + order.shippingCents - order.discountCents)
    : order.paidCents
  return (
    <div
      data-slot="order-detail"
      className="grid gap-5 border-t border-edge pt-5 text-sm"
    >
      <DetailGroup title={labels.info}>
        <dl className="grid gap-2">
          <Fact label={labels.id}>
            <span className="font-mono">{order.id}</span>
            <CopyOrder id={order.id} labels={labels} />
          </Fact>
          <Fact label={labels.createdAt}>{order.createdAt}</Fact>
          <Fact label={labels.statuses}>
            <StatBadge tone={STATUS_TONES[order.status]}>
              {labels.statusNames[order.status]}
            </StatBadge>
          </Fact>
          <Fact label={labels.payMethods}>
            {labels.payNames[order.payMethod]}
          </Fact>
        </dl>
      </DetailGroup>
      <DetailGroup title={labels.items}>
        <ul className="divide-y divide-dashed divide-edge">
          {order.items.map((p, i) => (
            <li
              key={i}
              className="flex items-center justify-between gap-2 py-2"
            >
              <span>
                {p.name}
                <span className="block font-mono text-xs text-muted-foreground">
                  {money(p.unitCents)} × {p.quantity}
                </span>
              </span>
              <span className="font-mono">
                {money(p.unitCents * p.quantity)}
              </span>
            </li>
          ))}
        </ul>
      </DetailGroup>
      <DetailGroup title={labels.breakdown}>
        <dl className="grid gap-2 tabular-nums">
          <Fact label={labels.subtotal}>{money(subtotal)}</Fact>
          <Fact label={labels.shipping}>{money(order.shippingCents)}</Fact>
          <Fact label={labels.discount}>−{money(order.discountCents)}</Fact>
          <Fact label={unpaid ? labels.payable : labels.paid}>
            <b className="font-mono">{money(total)}</b>
            <span className="block text-xs text-muted-foreground">
              {toRmbUppercase(decimal(total))}
            </span>
          </Fact>
          {order.refundedCents > 0 && (
            <Fact label={labels.refunded}>{money(order.refundedCents)}</Fact>
          )}
        </dl>
      </DetailGroup>
      <DetailGroup title={labels.delivery}>
        <dl className="grid gap-2">
          <Fact label={labels.recipient}>{order.recipient.slice(0, 1)}••</Fact>
          <Fact label={labels.phone}>•••• {order.phoneLast4}</Fact>
          <Fact label={labels.address}>{order.addressMasked}</Fact>
        </dl>
      </DetailGroup>
      {order.invoice && (
        <DetailGroup title={labels.invoice}>
          <p>{order.invoice}</p>
        </DetailGroup>
      )}
      {children}
      <DetailGroup title={labels.history}>
        <Timeline>
          {order.events.map((e, i) => (
            <TimelineItem key={i}>
              <TimelineMarker />
              {i < order.events.length - 1 && <TimelineConnector />}
              <TimelineContent>
                <TimelineTitle>{labels.eventNames[e.kind]}</TimelineTitle>
                <TimelineTime dateTime={e.at.replace(" ", "T")}>
                  {e.at}
                </TimelineTime>
                {e.detail && (
                  <TimelineDescription className="break-words">
                    {e.detail}
                  </TimelineDescription>
                )}
              </TimelineContent>
            </TimelineItem>
          ))}
        </Timeline>
      </DetailGroup>
    </div>
  )
}
export { OrderDetail }
