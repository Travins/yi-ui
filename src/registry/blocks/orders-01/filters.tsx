import { GridToolbarItem } from "@/registry/ui/grid-toolbar/grid-toolbar"
import { BarDateRange } from "@/registry/ui/bar-date-range/bar-date-range"
import { BarSelect } from "@/registry/ui/bar-select/bar-select"
import type {
  OrderLabels,
  OrderQuery,
  Orders01Props,
  OrderStatus,
  PayMethod,
} from "./types"

function OrdersFilters({
  today,
  query,
  change,
  labels,
  overrides,
}: {
  today: string
  query: OrderQuery
  change: (filter: Partial<OrderQuery>) => void
  labels: OrderLabels
  overrides: Orders01Props["labels"]
}) {
  return (
    <>
      <GridToolbarItem fullOnNarrow className="w-56 @min-[60rem]:w-80">
        <BarDateRange
          label={labels.dateRange}
          value={query.dateRange}
          today={today}
          labels={overrides?.date}
          clearable
          onValueChange={(dateRange) => change({ dateRange })}
        />
      </GridToolbarItem>
      <GridToolbarItem grow className="basis-24 @min-[40rem]:max-w-40">
        <BarSelect
          multiple
          aria-label={labels.statuses}
          placeholder={labels.allStatuses}
          value={query.statuses}
          labels={overrides?.select}
          options={Object.entries(labels.statusNames).map(([value, label]) => ({
            value,
            label,
          }))}
          onValueChange={(values) =>
            change({ statuses: values as OrderStatus[] })
          }
        />
      </GridToolbarItem>
      <GridToolbarItem grow className="basis-24 @min-[40rem]:max-w-40">
        <BarSelect
          multiple
          aria-label={labels.payMethods}
          placeholder={labels.allMethods}
          value={query.payMethods}
          labels={overrides?.select}
          options={Object.entries(labels.payNames).map(([value, label]) => ({
            value,
            label,
          }))}
          onValueChange={(values) =>
            change({ payMethods: values as PayMethod[] })
          }
        />
      </GridToolbarItem>
    </>
  )
}
export { OrdersFilters }
