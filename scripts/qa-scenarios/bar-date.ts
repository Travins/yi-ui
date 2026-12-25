import type { Page } from "playwright-core"
import type { Scenario } from "./types"

const open = async (page: Page, demo: string) => {
  await page.goto(new URL(`/demo/bar-date-${demo}-mobile/`, page.url()).href, {
    waitUntil: "networkidle",
  })
}
const field = (page: Page, name: string) =>
  page.getByRole("textbox", { name, exact: true })
const day = (page: Page, date: string) => page.locator(`[data-day="${date}"]`)
const option = (page: Page, name: string) =>
  page
    .locator("[data-slot=bar-date-range-options]")
    .getByRole("button", { name, exact: true })
const panel = (page: Page) => page.locator("[data-slot=bar-date-panel]")
const focused = (page: Page, name: string) =>
  field(page, name).evaluate((el) => el === document.activeElement)

export default {
  name: "方条日期选择",
  path: "/demo/bar-date-mobile/",
  viewports: ["desktop", "mobile"],
  steps: [
    {
      name: "从日历里选一天，选完关闭，焦点回到输入框",
      async run({ page, assert }) {
        const due = field(page, "截止日期")
        await due.click()
        await day(page, "2026-12-30").click()
        await panel(page).waitFor({ state: "hidden" })
        assert((await due.inputValue()) === "2026-12-30", "没有选中日期")
        await page.waitForFunction(
          () => document.activeElement?.tagName === "INPUT",
        )
        assert(await focused(page, "截止日期"), "关闭后焦点没有回到输入框")
      },
    },
    {
      name: "手输时日历跟着翻页，回车整理格式，早于开始日期会提示",
      viewport: "desktop",
      async run({ page, assert }) {
        const due = field(page, "截止日期")
        await due.click()
        await page.keyboard.type("2027年2月3日")
        await day(page, "2027-02-03").waitFor()
        assert(await focused(page, "截止日期"), "日历打开后抢走了焦点")
        await page.keyboard.press("Enter")
        assert((await due.inputValue()) === "2027-02-03", "没有整理格式")
        await due.fill("2026-12-1")
        await page.keyboard.press("Enter")
        await page.getByText("不能早于 2026-12-25").first().waitFor()
        assert((await due.inputValue()) === "2026-12-1", "无效的文字被清掉")
        await page.getByRole("button", { name: "清除日期" }).last().click()
        assert((await due.inputValue()) === "", "没有清除")
      },
    },
    {
      name: "方向键进入日历，Esc 关闭并还回焦点",
      viewport: "desktop",
      async run({ page, assert }) {
        await field(page, "开始日期").focus()
        await page.keyboard.press("ArrowDown")
        await page.waitForFunction(
          () =>
            document.activeElement?.getAttribute("data-day") === "2026-12-25",
        )
        await page.keyboard.press("PageDown")
        await page.keyboard.press("Enter")
        assert(
          (await field(page, "开始日期").inputValue()) === "2027-01-25",
          "键盘没有选中下个月的同一天",
        )
        await page.waitForFunction(
          () => document.activeElement?.tagName === "INPUT",
        )
        await page.keyboard.press("ArrowDown")
        await panel(page).waitFor()
        await page.keyboard.press("Escape")
        await panel(page).waitFor({ state: "hidden" })
        await page.waitForFunction(
          () => document.activeElement?.tagName === "INPUT",
        )
        assert(await focused(page, "开始日期"), "Esc 后焦点丢失")
      },
    },
    {
      name: "日历打开时按 Tab 能走到下一个字段，途中关闭日历",
      viewport: "desktop",
      async run({ page, assert, settle }) {
        await field(page, "开始日期").click()
        await panel(page).waitFor()
        // 日历按钮、下一个字段（必填时没有清除键）
        for (let i = 0; i < 2; i++) {
          await page.keyboard.press("Tab")
          await settle()
        }
        assert(await focused(page, "截止日期"), "Tab 没有走到截止日期")
        assert(!(await panel(page).isVisible()), "离开后日历还开着")
      },
    },
    {
      name: "生日先选年份再选月日",
      async run({ page, assert }) {
        await open(page, "birthday")
        await field(page, "生日").click()
        await option(page, "1992").click()
        await option(page, "6 月").click()
        await day(page, "1992-06-12").click()
        assert(
          (await field(page, "生日").inputValue()) === "1992-06-12",
          "年月跳转后没有选中日期",
        )
        await page.getByText("34 岁").waitFor()
      },
    },
    {
      name: "从日历标题跳年月，Esc 先回到日历",
      viewport: "desktop",
      async run({ page, assert }) {
        await field(page, "开始日期").click()
        await page.locator("[data-slot=bar-date-range-month]").click()
        await option(page, "12 月").waitFor()
        await page.keyboard.press("Escape")
        await day(page, "2026-12-25").waitFor()
        assert(await panel(page).isVisible(), "Esc 直接关掉了弹层")
      },
    },
    {
      name: "周末和节假日不能选，手输也不行",
      async run({ page, assert, visible }) {
        await open(page, "limits")
        const date = field(page, "上门日期")
        await date.click()
        await day(page, "2026-12-26").click({ force: true })
        assert(await panel(page).isVisible(), "点禁用的日期不应关闭")
        await day(page, "2026-12-28").click()
        assert((await date.inputValue()) === "2026-12-28", "工作日没有选中")
        await date.fill("2027-1-1")
        await date.press("Enter")
        await visible(
          page.getByText("周末和元旦不上门").first(),
          "手输节假日没有提示",
        )
      },
    },
    {
      name: "提交、必填拦截和重置",
      viewport: "desktop",
      async run({ page, assert }) {
        const save = page.getByRole("button", { name: "保存", exact: true })
        const output = page.locator("output")
        const due = field(page, "截止日期")
        await due.fill("2027/3/28")
        await save.click()
        assert(
          (await output.innerText()) === "2026-12-25 至 2027-03-28",
          `提交的是「${await output.innerText()}」`,
        )
        // 开始日期改到截止日期之后，原来的截止日期作废
        await field(page, "开始日期").fill("2027-4-1")
        await page.keyboard.press("Enter")
        assert((await due.inputValue()) === "", "过期的截止日期没有清掉")
        await due.fill("2027-4-2")
        await page.getByRole("button", { name: "重置", exact: true }).click()
        assert((await due.inputValue()) === "", "截止日期没有恢复初值")
        assert(
          (await field(page, "开始日期").inputValue()) === "2026-12-25",
          "开始日期没有恢复初值",
        )
        await field(page, "开始日期").fill("")
        await save.click()
        assert((await output.innerText()) === "", "必填为空时仍然提交了")
      },
    },
  ],
} satisfies Scenario
