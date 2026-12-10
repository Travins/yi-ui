"use client"

import { useState } from "react"
import { Orders01 } from "@/registry/blocks/orders-01/orders-01"
import { createOrdersService } from "./orders-service"

export default function OrdersPage() {
  const [service] = useState(createOrdersService)
  return <Orders01 {...service} />
}
