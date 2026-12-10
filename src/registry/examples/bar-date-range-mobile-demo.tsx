import { BarDateRange } from "@/registry/ui/bar-date-range/bar-date-range"

export default function BarDateRangeMobileDemo() {
  return (
    <div
      data-slot="bar-date-range-mobile-demo"
      className="w-full max-w-sm rounded-xl border border-edge bg-background p-4 shadow-xs"
    >
      <h3 className="mb-3 text-sm font-medium">申请出差</h3>
      <BarDateRange
        label="行程日期"
        size="lg"
        today="2026-12-10"
        presentation="sheet"
        clearable
      />
    </div>
  )
}
