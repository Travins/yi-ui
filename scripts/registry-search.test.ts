import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import test from "node:test"
import fuzzysort from "fuzzysort"

import registry from "../registry.json"

/** 和 shadcn CLI、MCP 的搜索一致：同一版本的 fuzzysort、同样的字段和门限 */
function search(query: string) {
  return fuzzysort
    .go(query, registry.items, {
      keys: ["name", "title", "description"],
      threshold: -10000,
    })
    .map((result) => result.obj.name)
}

const queries: [query: string, name: string][] = [
  ["login", "auth-01"],
  ["sign up", "auth-06"],
  ["2fa", "auth-05"],
  ["otp", "auth-03"],
  ["magic link", "auth-08"],
  ["sso", "auth-04"],
  ["calendar", "bar-date"],
  ["date picker", "bar-date"],
  ["date range", "bar-date-range"],
  ["employee", "member-picker"],
  ["org chart", "member-picker"],
  ["approval", "approval-flow"],
  ["workflow", "approval-flow"],
  ["address form", "address-parser"],
  ["cascader", "region-picker"],
  ["currency input", "amount-input"],
  ["phone number", "phone-input"],
  ["dropzone", "file-upload"],
  ["combobox", "bar-select"],
  ["select", "bar-select"],
  ["input", "bar-field"],
  ["stepper", "steps"],
  ["switch", "toggle-switch"],
  ["slider", "value-slider"],
  ["color picker", "color-picker"],
  ["table", "data-table-01"],
  ["pagination", "grid-pagination"],
  ["chart", "chart-card"],
  ["sparkline", "mini-chart"],
  ["kpi", "stat-card"],
  ["dashboard", "app-shell-01"],
  ["sidebar", "sidebar-01"],
  ["tree view", "sidebar-03"],
  ["ai chat", "agent-chat-01"],
  ["profile", "account-01"],
  ["settings", "settings-01"],
  ["checkout", "checkout-01"],
  ["expense", "expense-01"],
  ["reimbursement", "expense-01"],
  ["报销", "expense-01"],
  ["order", "orders-01"],
  ["carousel", "focus-gallery"],
  ["timeline", "timeline"],
  ["marquee", "marquee"],
  ["map", "globe"],
  ["日期", "bar-date"],
  ["登录", "auth-01"],
  ["审批", "approval-flow"],
  ["地址", "address-parser"],
]

test("常用的中英文叫法都能搜到对应条目", () => {
  const missing = queries.flatMap(([query, name]) => {
    const found = search(query)
    const rank = found.indexOf(name)
    return rank >= 0 && rank < 10
      ? []
      : [
          `${query} → ${name}：${rank < 0 ? "没有" : `第 ${rank + 1}`}（${found.slice(0, 5)}）`,
        ]
  })
  assert.deepEqual(missing, [])
})

test("每个条目的标题和说明都是中英对照", () => {
  for (const item of registry.items) {
    assert.match(item.title, /^[^·]+ · [\x20-\x7e]+$/, `${item.name} 的标题`)
    assert.match(
      item.description,
      /。 [A-Z0-9][\x20-\x7e]{20,}\.$/,
      `${item.name} 的说明末尾要有一句英文`,
    )
    const doc = ["components", "blocks", "pages"]
      .map((section) => `content/docs/${section}/${item.name}.mdx`)
      .find((file) => existsSync(file))
    const titleEn =
      doc && readFileSync(doc, "utf8").match(/^titleEn: *"?(.+?)"?$/m)?.[1]
    if (titleEn)
      assert.equal(item.title.split(" · ")[1], titleEn, `${item.name} 的英文名`)
  }
})
