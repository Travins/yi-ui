import { ReceiptText } from "lucide-react"

import { navConfig as baseNav } from "@/registry/pages/app-shell-01/nav-config"
import type { NavConfig } from "@/registry/pages/app-shell-01/nav-types"

const navConfig: NavConfig = {
  ...baseNav,
  sections: [
    {
      id: "operations",
      label: "运营",
      entries: [
        { id: "orders", label: "订单", href: "/orders", icon: ReceiptText },
      ],
    },
    ...baseNav.sections,
  ],
}

export { navConfig }
