import {
  addDays,
  monthStart,
  monthEnd,
  shiftMonth,
  type BarDateRangeValue,
} from "./dates"

/** 日历自己用到的文案 */
const CALENDAR_LABELS = {
  previous: "上一月",
  next: "下一月",
  weekdays: ["一", "二", "三", "四", "五", "六", "日"] as readonly string[],
  month: (date: string) =>
    `${Number(date.slice(0, 4))} 年 ${Number(date.slice(5, 7))} 月`,
  /** 月份标题按钮的用途，接在月份后面 */
  jump: "选择年月",
  years: "选择年份",
  back: "返回日历",
  yearName: (year: number) => `${year} 年`,
  monthName: (month: number) => `${month} 月`,
}

const DEFAULT_LABELS = {
  ...CALENDAR_LABELS,
  title: "选择日期范围",
  placeholder: "请选择日期",
  from: "开始日期",
  to: "结束日期",
  format: "YYYY-MM-DD",
  confirm: "确定",
  cancel: "取消",
  clear: "清空",
  selectStart: "请选择开始日期",
  selectEnd: "请选择结束日期",
  today: "今天",
  yesterday: "昨天",
  week: "近 7 天",
  thirtyDays: "近 30 天",
  thisMonth: "本月",
  lastMonth: "上月",
  invalid: "请输入有效的日期",
  incomplete: "请填写起止日期",
  reversed: "结束日期不能早于开始日期",
  min: (date: string) => `开始日期不能早于 ${date}`,
  max: (date: string) => `结束日期不能晚于 ${date}`,
  maxDays: (days: number) => `最多可选 ${days} 天（含首尾）`,
  disabled: "区间内含有不可选的日期",
  compactRange: ({ from, to }: BarDateRangeValue) =>
    from === to
      ? from
      : `${from} – ${from.slice(0, 4) === to.slice(0, 4) ? to.slice(5) : to}`,
  range: ({ from, to }: BarDateRangeValue) =>
    from === to ? from : `${from} — ${to}`,
}

type CalendarLabels = typeof CALENDAR_LABELS
type BarDateRangeLabels = typeof DEFAULT_LABELS
type BarDateRangePreset = {
  label: string
  getRange: (today: string) => BarDateRangeValue
}

function defaultPresets(labels: BarDateRangeLabels): BarDateRangePreset[] {
  return [
    { label: labels.today, getRange: (today) => ({ from: today, to: today }) },
    {
      label: labels.yesterday,
      getRange: (today) => ({
        from: addDays(today, -1),
        to: addDays(today, -1),
      }),
    },
    {
      label: labels.week,
      getRange: (today) => ({ from: addDays(today, -6), to: today }),
    },
    {
      label: labels.thirtyDays,
      getRange: (today) => ({ from: addDays(today, -29), to: today }),
    },
    {
      label: labels.thisMonth,
      getRange: (today) => ({ from: monthStart(today), to: monthEnd(today) }),
    },
    {
      label: labels.lastMonth,
      getRange: (today) => ({
        from: monthStart(shiftMonth(today, -1)),
        to: monthEnd(shiftMonth(today, -1)),
      }),
    },
  ]
}

export { CALENDAR_LABELS, DEFAULT_LABELS, defaultPresets }
export type { BarDateRangeLabels, BarDateRangePreset, CalendarLabels }
