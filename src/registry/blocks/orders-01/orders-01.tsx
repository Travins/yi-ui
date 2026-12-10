"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"
import { DataTable } from "@/registry/blocks/data-table-01/data-table"
import {
  GridContainer,
  GridSection,
} from "@/registry/ui/grid-layout/grid-layout"
import {
  StatCard,
  StatLabel,
  StatValue,
} from "@/registry/ui/stat-card/stat-card"
import { localDate } from "@/registry/ui/bar-date-range/dates"
import { OrderActions } from "./actions"
import { useOrderColumns } from "./columns"
import { DEFAULT_LABELS } from "./config"
import { OrderDetail } from "./detail"
import { OrdersFilters } from "./filters"
import { money } from "./money"
import { useOrderQuery } from "./use-order-query"
import type { Order, Orders01Props } from "./types"

const getId = (row: Order) => row.id
const emptyRows: Order[] = []
function OrdersView({
  today,
  onQuery,
  onAction,
  labels: overrides,
  className,
  ...props
}: Orders01Props & { today: string }) {
  const labels = React.useMemo(
    () => ({ ...DEFAULT_LABELS, ...overrides }),
    [overrides],
  )
  const { columns, apiRef } = useOrderColumns(labels)
  const {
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
    canAct,
  } = useOrderQuery(today, onQuery, onAction, labels)
  const values = [
    result?.summary.count.toString(),
    result && money(result.summary.paidCents),
    result && money(result.summary.refundedCents),
  ]
  return (
    <div
      data-slot="orders-01"
      className={cn(
        "overflow-clip bg-background py-4 text-foreground sm:py-8",
        className,
      )}
      {...props}
    >
      <GridContainer className="[--grid-gutter:1rem] [--grid-width:76rem] sm:[--grid-gutter:3rem]">
        <GridSection topLine className="px-4 py-4 sm:px-6">
          <h1 className="text-xl font-semibold tracking-tight">
            {labels.title}
          </h1>
        </GridSection>
        <GridSection
          className="grid grid-cols-[0.72fr_1.2fr_1.2fr] divide-x divide-dashed divide-edge sm:grid-cols-3"
          aria-live="polite"
          aria-busy={loading}
        >
          {[labels.count, labels.paidTotal, labels.refundedTotal].map(
            (name, i) => (
              <StatCard
                key={i}
                className="gap-2 rounded-none border-0 bg-transparent px-2.5 py-4 sm:px-6 sm:py-5"
              >
                <StatLabel>{name}</StatLabel>
                {loading ? (
                  <Skeleton
                    aria-label={labels.loading}
                    className="h-5 w-16 max-w-full"
                  />
                ) : (
                  <StatValue
                    value={values[i] ?? "—"}
                    className="font-mono text-[clamp(0.875rem,3.5vw,1.5rem)] break-all"
                  />
                )}
              </StatCard>
            ),
          )}
        </GridSection>
        <GridSection>
          <DataTable
            className="[&_[data-slot=data-table-list]]:font-mono"
            apiRef={apiRef}
            mode="manual"
            columns={columns}
            data={result?.rows ?? emptyRows}
            getRowId={getId}
            rowCount={result?.total ?? 0}
            loading={tableLoading}
            error={error}
            onRetry={reload}
            filtered
            onClearFilters={clearFilters}
            globalFilter={query.keyword}
            onGlobalFilterChange={(keyword) => filter({ keyword })}
            sorting={
              query.sort
                ? [
                    {
                      id: query.sort.field,
                      desc: query.sort.direction === "desc",
                    },
                  ]
                : []
            }
            onSortingChange={(sorting) => {
              const sort = sorting.at(-1)
              filter({
                sort:
                  sort && (sort.id === "paidCents" || sort.id === "createdAt")
                    ? { field: sort.id, direction: sort.desc ? "desc" : "asc" }
                    : null,
              })
            }}
            pagination={{ pageIndex: query.page - 1, pageSize: query.pageSize }}
            onPaginationChange={({ pageIndex, pageSize }) =>
              setQuery((current) => ({
                ...current,
                page: pageIndex + 1,
                pageSize,
              }))
            }
            labels={{
              dataset: labels.list,
              searchField: labels.searchField,
              search: labels.search,
              detailDescription: labels.detailDescription,
              ...overrides?.table,
            }}
            toolbar={
              <OrdersFilters
                today={today}
                query={query}
                labels={labels}
                overrides={overrides}
                change={filter}
              />
            }
            renderDetail={(row) => {
              const order =
                result?.rows.find((item) => item.id === row.id) ??
                (latest?.id === row.id ? latest : row)
              return (
                <OrderDetail key={order.id} order={order} labels={labels}>
                  {canAct && (
                    <OrderActions
                      order={order}
                      labels={labels}
                      amountLabels={overrides?.amount}
                      busy={busy}
                      onSubmit={submit}
                    />
                  )}
                </OrderDetail>
              )
            }}
          />
        </GridSection>
      </GridContainer>
    </div>
  )
}

function Orders01({
  today,
  onQuery,
  onAction,
  labels,
  ...props
}: Orders01Props) {
  const [local, setLocal] = React.useState("")
  React.useEffect(() => {
    if (today) return
    const frame = requestAnimationFrame(() => setLocal(localDate(Date.now())))
    return () => cancelAnimationFrame(frame)
  }, [today])
  const day = today ?? local
  if (!day)
    return (
      <div
        data-slot="orders-01"
        {...props}
        className={cn("min-h-96", props.className)}
        aria-busy="true"
      >
        {labels?.loading ?? DEFAULT_LABELS.loading}
      </div>
    )
  return (
    <OrdersView
      key={day}
      today={day}
      onQuery={onQuery}
      onAction={onAction}
      labels={labels}
      {...props}
    />
  )
}
export { Orders01 }
export type {
  Order,
  OrderAction,
  OrderQuery,
  OrderResult,
  OrderSummary,
  OrderStatus,
  PayMethod,
  Orders01Props,
} from "./types"
