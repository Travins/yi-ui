import type { Scenario } from "./types"

export default {
  name: "分段选择",
  path: "/view/auth-05/",
  viewports: ["desktop"],
  steps: [
    {
      name: "减少动态效果时选中块逐帧贴合当前选项",
      async run({ page, assert }) {
        await page.emulateMedia({ reducedMotion: "reduce" })
        await page.reload({ waitUntil: "networkidle", timeout: 30_000 })
        const group = page.getByRole("radiogroup", { name: "恢复码" })
        await group.scrollIntoViewIfNeeded()
        const option = group.getByRole("radio").nth(1)
        const [offset] = await Promise.all([
          group.evaluate(async (el) => {
            let max = 0
            const indicatorSlot = '[data-slot="segmented-control-indicator"]'
            const inset =
              el.querySelector(indicatorSlot)!.getBoundingClientRect().left -
              el.querySelector('[aria-checked="true"]')!.getBoundingClientRect()
                .left
            for (let frame = 0; frame < 30; frame++) {
              await new Promise(requestAnimationFrame)
              const indicator = el
                .querySelector(indicatorSlot)!
                .getBoundingClientRect()
              const selected = el
                .querySelector('[aria-checked="true"]')!
                .getBoundingClientRect()
              max = Math.max(
                max,
                Math.abs(indicator.left - selected.left - inset),
              )
            }
            return max
          }),
          option.click(),
        ])
        assert(
          (await option.getAttribute("aria-checked")) === "true",
          "应切换到第二项",
        )
        assert(offset < 1, `减少动态效果时仍有 ${offset}px 的水平偏移`)
      },
    },
  ],
} satisfies Scenario
