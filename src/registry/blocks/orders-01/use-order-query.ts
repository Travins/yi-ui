"use client"
import * as React from "react"
import { addDays } from "@/registry/ui/bar-date-range/dates"
import { createSampleService } from "./sample"
import type {
  Order,
  OrderAction,
  OrderQuery,
  OrderResult,
  OrderLabels,
  Orders01Props,
} from "./types"

function initialQuery(today: string): OrderQuery {
  return {
    keyword: "",
    dateRange: { from: addDays(today, -29), to: today },
    statuses: [],
    payMethods: [],
    sort: { field: "createdAt", direction: "desc" },
    page: 1,
    pageSize: 10,
  }
}

function useOrderQuery(
  today: string,
  onQuery: Orders01Props["onQuery"],
  onAction: Orders01Props["onAction"],
  labels: OrderLabels,
) {
  const sample = React.useMemo(
    () => (onQuery ? null : createSampleService(today)),
    [onQuery, today],
  )
  const queryOrders = onQuery ?? sample!.query
  const action = onAction ?? sample?.act
  const [query, setQuery] = React.useState(() => initialQuery(today))
  const [revision, reload] = React.useReducer((n) => n + 1, 0)
  const [response, setResponse] = React.useState<{
    query: OrderQuery
    revision: number
    result?: OrderResult
    error?: string
  } | null>(null)
  const [latest, setLatest] = React.useState<Order | null>(null)
  const locked = React.useRef(false)
  const [busy, setBusy] = React.useState(false)
  React.useEffect(() => {
    let active = true
    async function load() {
      try {
        const result = await queryOrders(query)
        if (!active) return
        const last = Math.max(1, Math.ceil(result.total / query.pageSize))
        if (query.page > last) {
          setQuery((current) =>
            current === query ? { ...current, page: last } : current,
          )
          return
        }
        setResponse({ query, revision, result })
      } catch (reason) {
        if (active)
          setResponse({
            query,
            revision,
            error:
              reason instanceof Error
                ? reason.message || labels.queryError
                : labels.queryError,
          })
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [query, revision, queryOrders, labels.queryError])

  const loading = response?.query !== query || response?.revision !== revision
  const result = response?.result
  const error = loading ? null : response?.error
  const tableLoading = loading && (!result || response?.query !== query)
  function filter(patch: Partial<OrderQuery>) {
    setQuery((current) => ({ ...current, ...patch, page: 1 }))
  }
  async function submit(command: OrderAction) {
    if (locked.current || !action) throw new Error(labels.busy)
    locked.current = true
    setBusy(true)
    try {
      const updated = await action(command)
      if (sample && onAction) sample.replace(updated)
      setLatest(updated)
      setResponse((previous) =>
        previous?.result
          ? {
              ...previous,
              result: {
                ...previous.result,
                rows: previous.result.rows.map((row) =>
                  row.id === updated.id ? updated : row,
                ),
              },
            }
          : previous,
      )
      reload()
    } finally {
      locked.current = false
      setBusy(false)
    }
  }
  function clearFilters() {
    filter({
      keyword: "",
      statuses: [],
      payMethods: [],
      dateRange: initialQuery(today).dateRange,
    })
  }
  return {
    query,
    result,
    error,
    loading,
    tableLoading,
    setQuery,
    filter,
    clearFilters,
    reload,
    latest,
    submit,
    busy,
    canAct: !!action,
  }
}
export { useOrderQuery }
