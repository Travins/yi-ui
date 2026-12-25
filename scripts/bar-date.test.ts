import assert from "node:assert/strict"
import test from "node:test"
import { parseInput } from "../src/registry/ui/bar-date/input"

const TODAY = "2026-12-25"

test("常见写法都整理成同一种格式", () => {
  for (const text of [
    "2026-12-1",
    "2026/12/01",
    "2026.12.1",
    "20261201",
    "2026年12月1日",
    " 2026 年 12 月 1 号 ",
    "２０２６－１２－０１",
  ])
    assert.equal(parseInput(text, TODAY), "2026-12-01", text)
})

test("只写月日时算今年", () => {
  assert.equal(parseInput("3-8", TODAY), "2026-03-08")
  assert.equal(parseInput("3月8日", TODAY), "2026-03-08")
})

test("不存在的日期和认不出的文字返回 null", () => {
  for (const text of ["2026-02-29", "2026-13-1", "2026-4-31", "明天", "12", ""])
    assert.equal(parseInput(text, TODAY), null, text)
  assert.equal(parseInput("2028-02-29", TODAY), "2028-02-29")
})
