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
/** 结果列表里某一项的文字 */
const result = (page: Page, label: string) =>
  page
    .locator("dl > div")
    .filter({ has: page.locator("dt", { hasText: label }) })
    .locator("dd")
    .innerText()
/** 原文里标出的文字，写成「字段=文字」 */
const marks = (page: Page) =>
  page
    .locator("[data-slot=address-parser-highlights] mark")
    .evaluateAll((els) =>
      els.map((el) => `${el.getAttribute("data-field")}=${el.textContent}`),
    )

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
      name: "打开后识别示例文字，在原文里标出四段",
      async run({ page, assert }) {
        await message(page, "识别完成")
        assert((await result(page, "收件人")) === "吴桐", "收件人不对")
        assert((await result(page, "电话")) === "13800138000", "电话不对")
        assert(
          (await result(page, "地区")) === "江苏省 / 苏州市 / 昆山市",
          "地区不对",
        )
        assert(
          (await result(page, "详细地址")) === "花桥镇兆丰路18号3幢",
          "详细地址不对",
        )
        const found = (await marks(page)).join(" ")
        assert(
          found ===
            "region=江苏昆山 detail=花桥镇兆丰路18号3幢 name=吴桐 phone=13800138000",
          `标记是「${found}」`,
        )
      },
    },
    {
      name: "粘贴后自动识别，标记和输入框的换行一致",
      async run({ page, assert }) {
        await message(page, "识别完成")
        await paste(
          page,
          "收货人：苏敏\n手机号码：139 1234 5678\n所在地区：江苏省 南京市 鼓楼区\n详细地址：中山北路 2 号 5 楼中山大厦东侧快递柜旁边的便利店".repeat(
            2,
          ),
        )
        await page.locator("dd").getByText("苏敏", { exact: true }).waitFor()
        const size = await page.evaluate(() => {
          const input = document.querySelector<HTMLElement>(
            "[data-slot=address-parser-input]",
          )!
          const marks = document.querySelector<HTMLElement>(
            "[data-slot=address-parser-highlights]",
          )!
          return [
            input.scrollHeight - marks.clientHeight,
            input.clientWidth - marks.clientWidth,
          ]
        })
        assert(
          size.every((gap) => Math.abs(gap) <= 1),
          `标记和文字错开：${size}`,
        )
      },
    },
    {
      name: "改动文字后标记消失，清空后回到初始状态",
      async run({ page, assert }) {
        await message(page, "识别完成")
        await input(page).press("End")
        await page.keyboard.type("1")
        assert((await marks(page)).length === 0, "改动后旧标记还在")
        await button(page, "清空").click()
        await button(page, "粘贴并识别").waitFor()
        assert(
          await input(page).evaluate((el) => el === document.activeElement),
          "清空后焦点没有回到输入框",
        )
        await input(page).fill("你好，明天见")
        await page.keyboard.press("Control+Enter")
        await message(page, "没有识别到地址")
        assert((await marks(page)).length === 0, "无关文字不应有标记")
        assert((await result(page, "收件人")) === "吴桐", "无关文字改了结果")
      },
    },
    {
      name: "同名地区列出选项，选定后采用",
      async run({ page, assert }) {
        await input(page).fill("程诺 13800138000 朝阳区建国路88号")
        await button(page, "识别").click()
        await message(page, "有几个同名的地区")
        assert((await result(page, "地区")) === "—", "没选定就填了地区")
        await button(page, "北京市 朝阳区").click()
        await page.getByText("北京市 / 朝阳区").waitFor()
        await message(page, "识别完成")
      },
    },
  ],
} satisfies Scenario
