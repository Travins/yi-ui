"use client"

import NextLink from "next/link"
import { useState, type ComponentProps } from "react"

/**
 * 站内链接：进入视口时不预取，用户悬停、按下或聚焦时才预取。
 *
 * 默认的 `next/link` 会在链接进入视口时预取整页数据。文档侧栏、首页卡片一屏就有几十个链接，
 * 每打开一页都要在后台多下载几十页的数据，绝大多数不会被点开，白白消耗 CDN 流量。
 * 改成按意图预取后，点击前的悬停或按下仍会提前取数据，跳转依旧是站内切换。
 * 显式传了 `prefetch` 时尊重调用方。
 */
export default function IntentLink({
  prefetch,
  onMouseEnter,
  onTouchStart,
  onFocus,
  ...props
}: ComponentProps<typeof NextLink>) {
  const [intent, setIntent] = useState(false)

  return (
    <NextLink
      {...props}
      prefetch={prefetch !== undefined ? prefetch : intent ? null : false}
      onMouseEnter={(event) => {
        setIntent(true)
        onMouseEnter?.(event)
      }}
      onTouchStart={(event) => {
        setIntent(true)
        onTouchStart?.(event)
      }}
      onFocus={(event) => {
        setIntent(true)
        onFocus?.(event)
      }}
    />
  )
}
