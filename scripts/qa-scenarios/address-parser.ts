import type { Page } from "playwright-core"
import type { Scenario } from "./types"

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true })
const input = (page: Page) => page.getByRole("textbox", { name: "地址文字" })
const message = (page: Page, text: string) =>
  page
    .locator("[data-slot=address-parser-message]")
    .filter({ hasText: text })
    .waitFor()
const value = (page: Page, name: string) =>
  page.locator(`form input[name=${name}]`).inputValue()

/** 触发一次真实的粘贴事件 */
async function paste(page: Page, text: string) {
  await input(page).fill("")
  await input(page).focus()
  await page.evaluate((data) => {
    const target = document.activeElement as HTMLTextAreaElement
    const clipboardData = new DataTransfer()
    clipboardData.setData("text/plain", data)
    target.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData, bubbles: true }),
    )
    document.execCommand("insertText", false, data)
  }, text)
}

export default {
  name: "地址智能识别",
  path: "/demo/address-parser-mobile/",
  viewports: ["desktop", "mobile"],
  steps: [
    {
      name: "点识别后填好四项，地区存的是区县代码",
      async run({ page, assert }) {
        await button(page, "识别").click()
        await message(page, "识别完成")
        assert((await value(page, "name")) === "林晓", "收件人不对")
        assert((await value(page, "phone")) === "13800138000", "电话不对")
        assert((await value(page, "region")) === "330106", "地区代码不对")
        assert(
          (await value(page, "detail")) === "文一西路588号2幢301室",
          "详细地址不对",
        )
        await button(page, "保存地址").click()
        await page.getByText("地址已保存").waitFor()
      },
    },
    {
      name: "粘贴后自动识别，缺少的项不清掉已填内容",
      async run({ page, assert }) {
        await page.locator("form input[name=name]").fill("苏敏")
        await paste(page, "杭州市文三路90号 13900139000")
        await message(page, "没识别到收件人、区县")
        assert((await value(page, "name")) === "苏敏", "已填的收件人被清掉")
        assert((await value(page, "phone")) === "13900139000", "电话不对")
        await page.getByText("请补选区县").first().waitFor()
      },
    },
    {
      name: "清空后回到初始状态，无关文字不改表单",
      async run({ page, assert }) {
        await button(page, "识别").click()
        await message(page, "识别完成")
        await button(page, "清空").click()
        await button(page, "粘贴并识别").waitFor()
        assert(
          await input(page).evaluate((el) => el === document.activeElement),
          "清空后焦点没有回到输入框",
        )
        await input(page).fill("你好，明天见")
        await page.keyboard.press("Control+Enter")
        await message(page, "没有识别到地址")
        assert((await value(page, "name")) === "林晓", "无关文字改了表单")
      },
    },
    {
      name: "同名地区列出选项，选定后采用",
      async run({ page }) {
        await page.goto(
          new URL("/demo/address-parser-formats-mobile/", page.url()).href,
          { waitUntil: "networkidle" },
        )
        await input(page).fill("程诺 13800138000 朝阳区建国路88号")
        await button(page, "识别").click()
        await message(page, "有几个同名的地区")
        await button(page, "北京市 朝阳区").click()
        await page.getByText("北京市 / 朝阳区").waitFor()
        await page.getByText("110105").waitFor()
        await message(page, "识别完成")
      },
    },
  ],
} satisfies Scenario
