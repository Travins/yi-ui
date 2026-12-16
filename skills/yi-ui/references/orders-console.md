# 订单后台

带导航的订单后台用 `orders-console-01`，它会带上 `app-shell-01` 和 `orders-01`；已有外壳、只要列表时单装 `orders-01`。安装和接入步骤见 https://yiui.dev/md/pages/orders-console-01.md ，动手前先读。要点：

- 项目已有 `app-shell-01` 时先看 `--diff`，保留自定义布局，在 `app/(app)/navigation.ts` 合并订单入口。旧的 `app/orders/page.tsx` 迁入 `app/(app)/orders/`，否则两个文件争用 `/orders`。
- 只在 `app/(app)/orders/orders-service.ts` 里接接口。`onQuery` 返回当页 `rows`、全部匹配数 `total` 和分页前的 `summary`；`onAction` 返回已保存的完整 `Order`。
- 金额用安全整数分；日期用业务本地 `YYYY-MM-DD`，含首尾两天。
- 失败时抛出带中文原因的 `Error`，界面会保留条件和输入供重试。
