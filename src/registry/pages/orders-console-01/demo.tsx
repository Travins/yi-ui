"use client"

import { useState } from "react"
import { AppShell } from "@/registry/pages/app-shell-01/app-shell"
import { DashboardOverview } from "@/registry/pages/app-shell-01/dashboard-overview"
import { ListPage } from "@/registry/pages/app-shell-01/list-page"
import { resolveNav } from "@/registry/pages/app-shell-01/nav-types"
import { PageSummary } from "@/registry/pages/app-shell-01/page-summaries"
import { navConfig } from "./navigation"
import OrdersPage from "./page"

export default function OrdersConsoleDemo() {
  const [href, setHref] = useState("/orders")
  const active = resolveNav(navConfig, href)
  return (
    <AppShell
      nav={navConfig}
      brand={{ name: "订单工作台", href: "/dashboard" }}
      activeHref={href}
      onNavigate={({ href }) => setHref(href)}
    >
      {href === "/orders" ? (
        <OrdersPage />
      ) : href === "/dashboard" || !active ? (
        <DashboardOverview />
      ) : (
        <ListPage
          key={active.item.id}
          section={active.trail.at(-2)}
          title={active.item.label}
          description={active.item.description}
          summary={<PageSummary id={active.item.id} />}
        />
      )}
    </AppShell>
  )
}
