import { createSampleService } from "@/registry/blocks/orders-01/sample"
import type {
  Order,
  OrderAction,
  OrderQuery,
  OrderResult,
} from "@/registry/blocks/orders-01/types"

/** 每次进入页面创建一个服务。示例订单在首次客户端查询时才按本地日期生成。 */
function createOrdersService() {
  let sample: ReturnType<typeof createSampleService> | undefined
  function sampleService() {
    return (sample ??= createSampleService())
  }
  return {
    /** 将 params 发给查询接口。dateRange 为本地 YYYY-MM-DD，含首尾。
     * 返回当页 rows、匹配总数 total 和分页前的 summary，所有金额用安全整数分。
     * 查询失败时 throw new Error("订单查询失败，请重试")。
     */
    onQuery(params: OrderQuery): Promise<OrderResult> {
      return sampleService().query(params)
    },
    /** 将带 id、type 的操作交给接口持久化，返回包含最新处理记录的完整订单。
     * 退款 amountCents 也用分。失败时 throw new Error("订单处理失败，请重试")。
     */
    onAction(action: OrderAction): Promise<Order> {
      return sampleService().act(action)
    },
  }
}
export { createOrdersService }
