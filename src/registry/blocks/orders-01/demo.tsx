"use client"

import * as React from "react"
import { Orders01 } from "./orders-01"
import { createSampleService } from "./sample"
import type { OrderAction, OrderQuery } from "./types"

const TODAY = "2026-11-06"
export default function OrdersDemo() {
  const [service] = React.useState(() => {
    const sample = createSampleService(TODAY)
    let failNext = true
    return {
      async query(params: OrderQuery) {
        const result = await sample.query(params)
        if (params.keyword.trim() === "error" && failNext) {
          failNext = false
          throw new Error("订单服务暂时不可用")
        }
        failNext = true
        return result
      },
      async act(action: OrderAction) {
        if (
          (action.type === "ship" && action.tracking === "000000") ||
          (action.type === "refund" && action.reason.includes("失败"))
        ) {
          await new Promise((resolve) => setTimeout(resolve, 350))
          throw new Error(
            action.type === "ship"
              ? "物流公司未接收该运单"
              : "退款未成功，请核对原因后重试",
          )
        }
        return sample.act(action)
      },
    }
  })
  return (
    <div data-slot="orders-01-demo">
      <Orders01 today={TODAY} onQuery={service.query} onAction={service.act} />
      <p className="mx-auto max-w-6xl px-4 pb-4 text-xs leading-5 text-muted-foreground">
        演示提示：搜索 <code>error</code> 可体验查询失败与重试。发货时填运单号{" "}
        <code>000000</code> 会失败，退款原因含「失败」也会触发错误。
      </p>
    </div>
  )
}
