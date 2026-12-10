import { addDays, localDate } from "@/registry/ui/bar-date-range/dates"
import { STATUS_NAMES, PAY_NAMES } from "./config"
import { money } from "./money"
import type {
  Order,
  OrderAction,
  OrderEvent,
  OrderQuery,
  OrderResult,
  OrderStatus,
  PayMethod,
} from "./types"

const customers = [
  "林小满",
  "陈锦",
  "周远",
  "许晴",
  "宋禾",
  "陆青",
  "顾宁",
  "沈月",
  "江临",
]
const goods = [
  ["胡桃木托盘", 12800],
  ["玻璃手冲壶", 18600],
  ["亚麻餐巾", 3950],
  ["陶瓷马克杯", 6800],
  ["不锈钢磨豆机", 52800],
  ["方格笔记本", 2490],
] as const
const statuses = Object.keys(STATUS_NAMES) as OrderStatus[]
const methods = Object.keys(PAY_NAMES) as PayMethod[]
const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms))

function sampleOrder(today: string, index: number): Order {
  const day = addDays(today, -Math.floor(index / 4))
  const hour = String(16 - (index % 4) * 2)
  const at = (minute: string) => day + " " + hour + ":" + minute
  const createdAt = at("00")
  const status = statuses[index % statuses.length]!
  const items = Array.from({ length: 1 + (index % 3) }, (_, offset) => {
    const [name, unitCents] = goods[(index + offset) % goods.length]!
    return { name, unitCents, quantity: 1 + ((index + offset) % 4) }
  })
  const shippingCents = index % 4 === 0 ? 800 : 0
  const discountCents = index % 3 === 0 ? 1200 : 0
  const paid = status !== "unpaid" && status !== "cancelled"
  const paidCents = paid
    ? items.reduce(
        (sum, p) => sum + p.unitCents * p.quantity,
        shippingCents - discountCents,
      )
    : 0
  const events: OrderEvent[] = [{ kind: "placed", at: createdAt }]
  if (paid) events.push({ kind: "paid", at: at("05") })
  if (status === "shipped" || status === "completed")
    events.push({ kind: "shipped", at: at("18") })
  if (status === "completed") events.push({ kind: "signed", at: at("56") })
  if (status === "refunding" || status === "refunded")
    events.push({ kind: "refunding", at: at("21") })
  if (status === "refunded") events.push({ kind: "refunded", at: at("28") })
  if (status === "cancelled") events.push({ kind: "cancelled", at: at("12") })
  return {
    id: "OD" + day.replaceAll("-", "") + String(index + 1).padStart(4, "0"),
    createdAt,
    status,
    items,
    shippingCents,
    discountCents,
    paidCents,
    refundedCents: status === "refunded" ? paidCents : 0,
    recipient: customers[index % customers.length]!,
    phoneLast4: String(3000 + index * 13),
    addressMasked: ["杭州市西湖区 •••", "上海市徐汇区 •••", "成都市锦江区 •••"][
      index % 3
    ]!,
    payMethod: methods[index % methods.length]!,
    invoice: index % 3 === 0 ? "个人" : undefined,
    events,
  }
}
function createSampleService(today = localDate(Date.now())) {
  const orders = Array.from({ length: 200 }, (_, index) =>
    sampleOrder(today, index),
  )
  async function query({
    keyword,
    dateRange,
    statuses,
    payMethods,
    sort,
    page,
    pageSize,
  }: OrderQuery): Promise<OrderResult> {
    const term = keyword.trim().toLowerCase()
    const matching = orders.filter((order) => {
      const day = order.createdAt.slice(0, 10)
      return (
        (!term ||
          order.id.toLowerCase().includes(term) ||
          order.recipient.includes(term) ||
          order.phoneLast4 === term) &&
        (!dateRange || (day >= dateRange.from && day <= dateRange.to)) &&
        (!statuses.length || statuses.includes(order.status)) &&
        (!payMethods.length || payMethods.includes(order.payMethod))
      )
    })
    if (sort)
      matching.sort((a, b) => {
        const x = a[sort.field],
          y = b[sort.field]
        return (
          (x < y ? -1 : x > y ? 1 : 0) * (sort.direction === "asc" ? 1 : -1)
        )
      })
    const summary = matching.reduce(
      (sum, order) => ({
        count: sum.count + 1,
        paidCents: sum.paidCents + order.paidCents,
        refundedCents: sum.refundedCents + order.refundedCents,
      }),
      { count: 0, paidCents: 0, refundedCents: 0 },
    )
    await wait(term.length === 1 ? 600 : 300)
    return {
      rows: matching.slice((page - 1) * pageSize, page * pageSize),
      total: matching.length,
      summary,
    }
  }
  async function act(action: OrderAction): Promise<Order> {
    await wait(350)
    const index = orders.findIndex((order) => order.id === action.id)
    const previous = orders[index]
    if (!previous) throw new Error("未找到这笔订单")
    const order = { ...previous, events: [...previous.events] }
    const at = today + " 23:59"
    switch (action.type) {
      case "ship":
        if (order.status !== "processing")
          throw new Error("只有待发货订单可发货")
        order.status = "shipped"
        order.events.push({
          kind: "shipped",
          at,
          detail: action.carrier + " · " + action.tracking,
        })
        break
      case "cancel":
        if (order.status !== "unpaid") throw new Error("只有待付款订单可取消")
        order.status = "cancelled"
        order.events.push({ kind: "cancelled", at })
        break
      case "refund":
        if (
          !Number.isSafeInteger(action.amountCents) ||
          action.amountCents <= 0 ||
          order.refundedCents + action.amountCents > order.paidCents
        )
          throw new Error("退款金额超出可退范围")
        order.refundedCents += action.amountCents
        order.status =
          order.refundedCents === order.paidCents ? "refunded" : "refunding"
        order.events.push({
          kind: "refunded",
          at,
          detail: money(action.amountCents) + " · " + action.reason,
        })
        break
      case "note":
        order.events.push({ kind: "note", at, detail: action.note })
    }
    orders[index] = order
    return order
  }
  function replace(updated: Order) {
    const index = orders.findIndex((row) => row.id === updated.id)
    if (index >= 0) orders[index] = updated
  }
  return { query, act, replace }
}
export { createSampleService }
