import type { Scenario } from "./types"

export default {
  name: "订单工作台",
  viewports: ["desktop", "mobile"],
  steps: [
    {
      name: "从概览用键盘进入订单，关闭详情后保留支付方式、第二页和焦点",
      viewport: "desktop",
      async run({ page, role, assert, shot }) {
        const nav = role("navigation", { name: "主导航" })
        await nav.getByRole("link", { name: "概览" }).click()
        await role("searchbox", { name: "搜索订单" }).waitFor({
          state: "hidden",
        })
        const orders = nav.getByRole("link", { name: "订单", exact: true })
        await orders.focus()
        await orders.press("Enter")
        const pay = role("combobox", { name: "支付方式" })
        await pay.click()
        await role("option", { name: "支付宝" }).click()
        await page.keyboard.press("Escape")
        const rows = page.locator("tr[data-row-id]")
        await rows.first().waitFor()
        await role("button", { name: "下一页", exact: true }).click()
        const row = rows.and(page.locator('[aria-rowindex="12"]'))
        const entry = row.getByRole("button", { name: /^OD/ })
        const id = await entry.innerText()
        await entry.press("Enter")
        const dialog = role("dialog")
        await dialog.getByRole("heading", { name: id }).waitFor()
        await shot("第二页订单详情")
        await page.keyboard.press("Escape")
        await dialog.waitFor({ state: "hidden" })
        assert((await pay.innerText()).includes("支付宝"), "支付方式丢失")
        assert((await entry.innerText()) === id, "页码或订单顺序改变")
        assert(
          await entry.evaluate((el) => el === document.activeElement),
          "焦点未返回订单",
        )
      },
    },
    {
      name: "取消待付款订单后，当前筛选的汇总与列表一起更新",
      viewport: "desktop",
      async run({ page, role, assert }) {
        await role("combobox", { name: "订单状态" }).click()
        await role("option", { name: "待付款", exact: true }).click()
        await page.keyboard.press("Escape")
        const rows = page.locator("tr[data-row-id]")
        const entry = rows.first().getByRole("button", { name: /^OD/ })
        const id = await entry.innerText()
        const count = page.locator('[data-slot="stat-value"]').first()
        const before = Number(await count.innerText())
        await entry.click()
        const dialog = role("dialog")
        await dialog
          .getByRole("button", { name: "取消订单", exact: true })
          .click()
        await dialog.getByRole("button", { name: "提交", exact: true }).click()
        await dialog.getByText("订单已取消", { exact: true }).waitFor()
        await page.keyboard.press("Escape")
        await dialog.waitFor({ state: "hidden" })
        await rows.filter({ hasText: id }).waitFor({ state: "detached" })
        assert(
          Number(await count.innerText()) === before - 1,
          "服务重查后订单数应减一",
        )
      },
    },
    {
      name: "手机抽屉切换概览与订单，从紧凑列表打开并关闭底部详情",
      viewport: "mobile",
      async run({ page, role, assert, shot }) {
        const menu = role("button", { name: "打开导航" })
        for (const name of ["概览", "订单"]) {
          await menu.click()
          const drawer = role("dialog")
          await drawer.getByRole("link", { name, exact: true }).click()
          await drawer.waitFor({ state: "hidden" })
        }
        const entry = role("list", { name: "订单列表" })
          .getByRole("button", { name: /OD/ })
          .first()
        await entry.press("Enter")
        const dialog = role("dialog")
        await dialog.getByRole("heading", { name: "金额构成" }).waitFor()
        assert(
          (await dialog.getAttribute("data-side")) === "bottom",
          "手机应从底部打开详情",
        )
        await shot("手机订单详情")
        await page.keyboard.press("Escape")
        await dialog.waitFor({ state: "hidden" })
        assert(
          await entry.evaluate((el) => el === document.activeElement),
          "焦点未返回手机列表",
        )
      },
    },
  ],
} satisfies Scenario
