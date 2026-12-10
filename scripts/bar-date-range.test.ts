import assert from "node:assert/strict"
import test from "node:test"
import {
  addDays,
  monthEnd,
  orderedRange,
  parseDate,
  rangeIssue,
  shiftMonth,
  weekday,
} from "../src/registry/ui/bar-date-range/dates"
import {
  DEFAULT_LABELS,
  defaultPresets,
} from "../src/registry/ui/bar-date-range/config"

test("手输日期归一化，拒绝进位、混合分隔符和时区", () => {
  for (const date of ["2024/2/29", "20240229", " 2024-02-29 "])
    assert.equal(parseDate(date), "2024-02-29")
  for (const date of [
    "",
    "20260229",
    "2026/4/31",
    "2026-12/01",
    "2026-00-01",
    "0000-01-01",
    "2026-01-01Z",
  ])
    assert.equal(parseDate(date), null)
  assert.equal(parseDate("0099/1/1"), "0099-01-01")
})
test("跨夏令时、月末、世纪及年界的公历运算", () => {
  assert.equal(addDays("2026-03-07", 2), "2026-03-09")
  assert.equal(shiftMonth("2024-03-31", -1), "2024-02-29")
  assert.equal(monthEnd("1900-02-01"), "1900-02-28")
  assert.equal(weekday("0001-01-01"), 0)
  assert.equal(weekday("2026-12-06"), 6)
  assert.equal(addDays("9999-12-31", 1), "9999-12-31")
})
test("快捷项含首尾，完整月份跨年", () => {
  const presets = defaultPresets(DEFAULT_LABELS).map((p) =>
    p.getRange("2026-01-01"),
  )
  assert.deepEqual(
    presets.map((r) => [r.from, r.to]),
    [
      ["2026-01-01", "2026-01-01"],
      ["2025-12-31", "2025-12-31"],
      ["2025-12-26", "2026-01-01"],
      ["2025-12-03", "2026-01-01"],
      ["2026-01-01", "2026-01-31"],
      ["2025-12-01", "2025-12-31"],
    ],
  )
})
test("反向点选、包含禁用日和含首尾跨度", () => {
  const range = orderedRange("2026-04-01", "2026-03-30")
  assert.equal(range.from, "2026-03-30")
  assert.equal(rangeIssue(range, { maxDays: 3 }), null)
  assert.equal(rangeIssue(range, { maxDays: 2 }), "maxDays")
  assert.equal(rangeIssue(range, { min: "2026-03-31" }), "min")
  assert.equal(rangeIssue(range, { max: "2026-03-31" }), "max")
  assert.equal(
    rangeIssue(range, { disabled: (day) => day === "2026-03-31" }),
    "disabled",
  )
  assert.equal(rangeIssue({ from: range.to, to: range.from }, {}), "reversed")
  assert.equal(
    rangeIssue(
      { from: "9999-12-31", to: "9999-12-31" },
      { disabled: () => false },
    ),
    null,
  )
})
