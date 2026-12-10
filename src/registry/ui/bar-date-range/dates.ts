/** 对外只传日期字符串。内部用 UTC 的整天序号计算公历日期，不经过当地午夜或夏令时。 */
type BarDateRangeValue = { from: string; to: string }
type RangeLimits = {
  /** 可选的最早日期，含当天。 */
  min?: string
  /** 可选的最晚日期，含当天。 */
  max?: string
  /** 区间最多包含的日历天数。 */
  maxDays?: number
  /** 返回 true 会禁用当天，也禁止任何区间跨过该日。 */
  disabled?: (date: string) => boolean
}
const DAY = 86_400_000
const FIRST = "0001-01-01"
const LAST = "9999-12-31"

function parseDate(text: string): string | null {
  const value = text.trim()
  const parts = /^(\d{4})([-/])(\d{1,2})\2(\d{1,2})$/.exec(value)
  const compact = /^(\d{4})(\d{2})(\d{2})$/.exec(value)
  const fields = parts ? [parts[1], parts[3], parts[4]] : compact?.slice(1)
  const [year, month, day] = fields ?? []
  if (!year || !month || !day) return null
  const iso = [year, month.padStart(2, "0"), day.padStart(2, "0")].join("-")
  const time = Date.parse(iso + "T00:00:00Z")
  if (iso < FIRST || !Number.isFinite(time)) return null
  return new Date(time).toISOString().slice(0, 10) === iso ? iso : null
}

function ordinal(date: string) {
  return Date.parse(date + "T00:00:00Z") / DAY
}

function addDays(date: string, count: number) {
  const time = Math.max(
    ordinal(FIRST),
    Math.min(ordinal(LAST), ordinal(date) + count),
  )
  return new Date(time * DAY).toISOString().slice(0, 10)
}

function monthStart(date: string) {
  return date.slice(0, 8) + "01"
}

function monthEnd(date: string) {
  const last = new Date(ordinal(monthStart(date)) * DAY)
  last.setUTCMonth(last.getUTCMonth() + 1, 0)
  return last.toISOString().slice(0, 10)
}

/** 同月日优先，例如 1 月 31 日向后翻页会落在 2 月最后一天。 */
function shiftMonth(date: string, offset: number) {
  const first = new Date(ordinal(monthStart(date)) * DAY)
  first.setUTCMonth(first.getUTCMonth() + offset)
  if (first.getUTCFullYear() < 1) return FIRST
  if (first.getUTCFullYear() > 9999) return LAST
  const start = first.toISOString().slice(0, 10)
  const end = monthEnd(start)
  const sameDay = start.slice(0, 8) + date.slice(8)
  return sameDay < end ? sameDay : end
}

/** 周一为 0，周日为 6。 */
function weekday(date: string) {
  return (((ordinal(date) + 3) % 7) + 7) % 7
}

function orderedRange(a: string, b: string): BarDateRangeValue {
  return a <= b ? { from: a, to: b } : { from: b, to: a }
}

function rangeIssue(
  range: BarDateRangeValue,
  { min, max, maxDays, disabled }: RangeLimits,
) {
  const { from, to } = range
  if (parseDate(from) !== from || parseDate(to) !== to) return "invalid"
  if (from > to) return "reversed"
  if (min && from < min) return "min"
  if (max && to > max) return "max"
  if (maxDays !== undefined && ordinal(to) - ordinal(from) + 1 > maxDays)
    return "maxDays"
  if (disabled) {
    const last = ordinal(to)
    for (let day = ordinal(from); day <= last; day++) {
      if (disabled(new Date(day * DAY).toISOString().slice(0, 10)))
        return "disabled"
    }
  }
  return null
}

function localDate(time: number) {
  const date = new Date(time)
  return [
    String(date.getFullYear()).padStart(4, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-")
}

export {
  FIRST,
  LAST,
  addDays,
  localDate,
  monthEnd,
  monthStart,
  orderedRange,
  ordinal,
  parseDate,
  rangeIssue,
  shiftMonth,
  weekday,
}
export type { BarDateRangeValue, RangeLimits }
