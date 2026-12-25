import { CALENDAR_LABELS } from "@/registry/ui/bar-date-range/config"

const WEEKDAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"]

const DEFAULT_LABELS = {
  ...CALENDAR_LABELS,
  title: "选择日期",
  placeholder: "年-月-日",
  open: "打开日历",
  clear: "清除日期",
  today: "今天",
  /** 日期后面的星期，`day` 从 0（周一）数 */
  weekday: (day: number) => WEEKDAYS[day] ?? "",
  invalid: "请输入有效的日期，如 2026-12-01",
  min: (date: string) => `不能早于 ${date}`,
  max: (date: string) => `不能晚于 ${date}`,
  unavailable: "这一天不能选",
}
type BarDateLabels = typeof DEFAULT_LABELS

type BarDatePreset = {
  label: string
  /** 参数是本地日期 `YYYY-MM-DD` */
  getDate: (today: string) => string
}

export { DEFAULT_LABELS }
export type { BarDateLabels, BarDatePreset }
