import type { Scenario } from "./types"

export const headerStep: Scenario["steps"][number] = {
  name: "桌面两侧顶栏底边均为 56px",
  viewport: "desktop",
  async run({ page, box, assert }) {
    const main = await box(page.locator('[data-slot="sidebar-inset"] header'))
    const side = await box(
      page
        .locator(
          '[data-slot="sidebar-header"], [data-slot="sidebar-03-panel-header"], [data-slot="sidebar-04-header"]',
        )
        .first(),
    )
    assert(Math.abs(main.y + main.height - 56) < 1, "主区顶栏底边应为 56px")
    assert(Math.abs(side.y + side.height - 56) < 1, "侧栏顶部横带底边应为 56px")
  },
}

export const mobileDemoBarStep: Scenario["steps"][number] = {
  name: "手机演示控制默认收起，支持键盘展开与收起",
  viewport: "mobile",
  async run({ role, box, assert, page }) {
    const bar = role("region", { name: "演示控制" })
    const height = (await box(bar)).height
    // 收起后只剩摘要行和提示行；提示行写着演示验证码等，必须一直看得到
    assert(height <= 140, `收起的演示控制条应在 140px 以内，实际 ${height}px`)
    const hint = bar.locator("p[id]:not([role])").first()
    assert(
      (await hint.count()) === 0 || (await hint.isVisible()),
      "收起时提示行应仍然可见",
    )
    const toggle = bar.getByRole("button", { name: /演示设置/ })
    const panelId = await toggle.getAttribute("aria-controls")
    assert(
      panelId && (await page.locator(`[id="${panelId}"]`).count()) === 1,
      "展开按钮应关联选项区域",
    )
    assert(
      (await toggle.getAttribute("aria-expanded")) === "false",
      "默认应收起",
    )
    assert(
      (await bar.getByRole("radio").count()) === 0,
      "收起的选项应移出无障碍树",
    )
    await toggle.press("Enter")
    assert(
      (await toggle.getAttribute("aria-expanded")) === "true" &&
        (await bar.getByRole("radio").first().isVisible()),
      "回车应展开全部选项",
    )
    await toggle.press("Space")
    assert(
      (await toggle.getAttribute("aria-expanded")) === "false" &&
        (await bar.getByRole("radio").count()) === 0,
      "空格应收起选项",
    )
  },
}
