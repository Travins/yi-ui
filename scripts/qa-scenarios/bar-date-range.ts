import type { Page } from "playwright-core"
import type { Scenario } from "./types"

async function visitDemo(page: Page, suffix: string) {
  const path = `/demo/bar-date-range-${suffix}-mobile/`
  await page.goto(new URL(path, page.url()).href, {
    waitUntil: "domcontentloaded",
  })
  await page.locator("[data-slot=bar-date-range-trigger]").waitFor()
}
function trigger(page: Page, demo = "") {
  return page
    .locator(`[data-slot="bar-date-range${demo}-demo"]`)
    .locator("[data-slot=bar-date-range-trigger]")
}
function button(page: Page, name: string) {
  return page.getByRole("dialog").getByRole("button", { name, exact: true })
}
function date(page: Page, day: string) {
  return page.locator(`[data-day="${day}"]`)
}

export default {
  name: "方条日期范围",
  path: "/demo/bar-date-range-mobile/",
  viewports: ["desktop", "mobile"],
  steps: [
    {
      name: "默认与自定义快捷项，实际区间和清空",
      viewport: "desktop",
      async run({ page, assert }) {
        const field = trigger(page)
        await field.click()
        await button(page, "近 30 天").click()
        assert(
          (await field.innerText()).includes("近 30 天") &&
            (await field.innerText()).includes("2026-11-11 — 2026-12-10"),
          "快捷项或起止日期不符",
        )
        await field.click()
        await button(page, "清空").click()
        assert((await field.innerText()).includes("请选择日期"), "未清空")
        await visitDemo(page, "presets")
        const custom = trigger(page, "-presets")
        await custom.click()
        await button(page, "今年截至今天").click()
        assert(
          (await custom.innerText()).includes("2026-01-01 — 2026-12-10"),
          "自定义快捷项未生效",
        )
      },
    },
    {
      name: "双月跨年逆向选择，悬停预览",
      viewport: "desktop",
      async run({ page, assert, shot }) {
        const field = trigger(page)
        await field.click()
        assert(
          (await page.getByRole("dialog").getByRole("grid").count()) === 2,
          "桌面应显示两个月",
        )
        await date(page, "2027-01-03").click()
        await date(page, "2026-12-30").hover()
        assert(
          (await date(page, "2027-01-01").getAttribute("data-preview")) !==
            null,
          "跨年预览未覆盖中间日",
        )
        await shot("跨年悬停预览")
        await date(page, "2026-12-30").click()
        assert(
          (await field.innerText()).includes("2026-12-30 — 2027-01-03"),
          "反向选择没有对调",
        )
      },
    },
    {
      name: "边界、跨度和区间中的周末",
      viewport: "desktop",
      async run({ page, assert }) {
        await visitDemo(page, "limits")
        await trigger(page, "-limits").click()
        for (const day of ["2026-12-01", "2026-12-29", "2026-12-12"])
          assert(await date(page, day).isDisabled(), day + " 应不可选")
        await date(page, "2026-12-10").click()
        await date(page, "2026-12-18").click()
        const error = page.locator("[data-slot=bar-date-range-error]")
        assert(
          (await error.innerText()).includes("最多可选 5 天"),
          "未说明超长原因",
        )
        await date(page, "2026-12-14").click()
        assert((await error.innerText()).includes("不可选"), "不应跨周末")
        await button(page, "本月").click()
        assert(
          (await error.innerText()).includes("不能早于"),
          "快捷项也需检查 min",
        )
        const from = page.getByLabel("开始日期", { exact: true }),
          to = page.getByLabel("结束日期", { exact: true })
        await from.fill("2026-12-28")
        await to.fill("2026-12-31")
        await to.press("Tab")
        assert((await error.innerText()).includes("不能晚于"), "手输应检查 max")
        await to.fill("2026-12-28")
        await button(page, "确定").click()
        assert(
          (await trigger(page, "-limits").innerText()).includes("2026-12-28"),
          "修正后未成功",
        )
      },
    },
    {
      name: "日期失焦校验、规范化、提交与重置",
      viewport: "desktop",
      async run({ page, assert }) {
        await visitDemo(page, "form")
        const field = trigger(page, "-form")
        await field.click()
        const from = page.getByRole("textbox", { name: "开始日期" }),
          to = page.getByRole("textbox", { name: "结束日期" })
        await from.fill("2026-02-30")
        await from.press("Tab")
        assert(
          (
            await page.locator("[data-slot=bar-date-range-error]").innerText()
          ).includes("有效的日期"),
          "非法日期应报错",
        )
        await from.fill("2026/12/1")
        await to.fill("20261209")
        await to.press("Tab")
        assert(
          (await from.inputValue()) === "2026-12-01" &&
            (await to.inputValue()) === "2026-12-09",
          "日期未归一化",
        )
        await button(page, "确定").click()
        const form = page.locator("[data-slot=bar-date-range-form-demo]")
        async function submit() {
          await form.getByRole("button", { name: "提交", exact: true }).click()
          return JSON.parse(await form.getByRole("status").innerText())
        }
        const data = await submit()
        assert(
          data.period_from === "2026-12-01" && data.period_to === "2026-12-09",
          "隐藏字段提交错误",
        )
        await field.click()
        await button(page, "清空").click()
        const empty = await submit()
        assert(
          empty.period_from === "" && empty.period_to === "",
          "清空后仍提交旧值",
        )
        await form.getByRole("button", { name: "重置" }).click()
        const reset = await submit()
        assert(
          reset.period_from === "2026-12-01" &&
            reset.period_to === "2026-12-03",
          "表单重置未恢复默认区间",
        )
      },
    },
    {
      name: "纯键盘跨月选择，Esc 归还焦点",
      viewport: "desktop",
      async run({ page, assert, press }) {
        const field = trigger(page)
        await field.focus()
        await press("Enter")
        const active = () =>
          page.evaluate(() => document.activeElement?.getAttribute("data-day"))
        assert((await active()) === "2026-12-04", "键盘打开应聚焦已选起点")
        for (const [key, day] of [
          ["Home", "2026-11-30"],
          ["End", "2026-12-06"],
          ["PageDown", "2027-01-06"],
          ["PageUp", "2026-12-06"],
          ["ArrowDown", "2026-12-13"],
          ["ArrowUp", "2026-12-06"],
          ["ArrowLeft", "2026-12-05"],
          ["ArrowRight", "2026-12-06"],
        ] as const) {
          await press(key)
          assert((await active()) === day, key + " 焦点不符")
        }
        await press("Enter")
        await press("ArrowRight")
        await press("Enter")
        assert(
          (await field.innerText()).includes("2026-12-06 — 2026-12-07"),
          "键盘未完成区间",
        )
        await page.getByRole("dialog").waitFor({ state: "hidden" })
        await field.press("Enter")
        await date(page, "2026-12-06").waitFor()
        await press("Escape")
        await page.getByRole("dialog").waitFor({ state: "hidden" })
        await field.and(page.locator(":focus")).waitFor()
        assert(
          await field.evaluate((el) => el === document.activeElement),
          "Esc 未归还焦点",
        )
      },
    },
    {
      name: "网格工具栏铺满并实际筛选订单",
      viewport: "desktop",
      async run({ page, assert, box }) {
        await visitDemo(page, "toolbar")
        const field = trigger(page, "-toolbar")
        const outer = page.locator("[data-slot=bar-date-range-toolbar-demo]")
        const cell = await box(outer.locator("[data-slot=grid-toolbar-item]"))
        const area = await box(field)
        assert(
          Math.abs(cell.width - area.width) <= 2 &&
            Math.abs(cell.height - area.height) <= 2,
          "方条没有铺满整格",
        )
        await field.click()
        await button(page, "今天").click()
        assert(
          (await outer.getByRole("listitem").count()) === 1 &&
            (await outer.getByRole("list").innerText()).includes("YD-1210"),
          "筛选结果错误",
        )
      },
    },
    {
      name: "底部单月面板，选择和清空均可撤销或确定",
      viewport: "mobile",
      async run({ page, assert, shot }) {
        await visitDemo(page, "form")
        const field = trigger(page, "-form")
        const value = () => page.locator("input[name=period_from]").inputValue()
        await field.click()
        assert(
          await page
            .locator("[data-slot=sheet-content][data-side=bottom]")
            .isVisible(),
          "触屏应使用底部面板",
        )
        assert((await page.getByRole("grid").count()) === 1, "触屏应显示一个月")
        await button(page, "今天").click()
        assert((await value()) === "2026-12-01", "未确认就改变了表单")
        await shot("触屏选择草稿")
        await button(page, "取消").click()
        assert((await value()) === "2026-12-01", "取消未保留原值")
        await field.click()
        await button(page, "昨天").click()
        await button(page, "确定").click()
        assert((await value()) === "2026-12-09", "确认未应用")
        await field.click()
        await button(page, "清空").click()
        await button(page, "取消").click()
        assert((await value()) === "2026-12-09", "取消清空失败")
        await field.click()
        await button(page, "清空").click()
        await button(page, "确定").click()
        assert((await value()) === "", "确认清空失败")
      },
    },
  ],
} satisfies Scenario
