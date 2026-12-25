import { parseDate } from "@/registry/ui/bar-date-range/dates"

/**
 * 把手输的文字整理成 `YYYY-MM-DD`，认不出时返回 `null`。
 * 支持 `2026-12-1`、`2026/12/1`、`2026.12.1`、`20261201`、`2026年12月1日`；只写月日时算今年。
 */
function parseInput(text: string, today: string): string | null {
  const value = text
    .replace(/[\uFF01-\uFF5E]/g, (char) =>
      String.fromCharCode(char.charCodeAt(0) - 0xfee0),
    )
    .replace(/\s/g, "")
    .replace(/[年月./]/g, "-")
    .replace(/[日号]$/, "")
  return parseDate(
    /^\d{1,2}-\d{1,2}$/.test(value) ? `${today.slice(0, 4)}-${value}` : value,
  )
}

export { parseInput }
