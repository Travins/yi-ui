import { BarDate } from "@/registry/ui/bar-date/bar-date"

export default function BarDatePanelDemo() {
  return (
    <BarDate
      label="还款日期"
      today="2026-12-25"
      defaultValue="2027-01-05"
      presentation="sheet"
      className="max-w-sm"
    />
  )
}
