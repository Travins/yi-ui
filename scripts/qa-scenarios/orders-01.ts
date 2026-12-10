import type { Page } from "playwright-core"
import type { Scenario } from "./types"

const rows = (page: Page) => page.locator("tr[data-row-id]")
const dialog = (page: Page) => page.getByRole("dialog")
const search = (page: Page) => page.getByRole("searchbox", { name: "搜索订单" })
const count = (page: Page) => page.locator('[data-slot="stat-value"]').first()
const ready = (page: Page) =>
  page.locator('[aria-live="polite"][aria-busy="false"]').first().waitFor()
const date = (page: Page) => page.locator("[data-slot=bar-date-range-trigger]")
async function select(page: Page, label: string, values: string[]) {
  const trigger = page.getByRole("combobox", { name: label })
  await trigger.click()
  for (const value of values)
    await page.getByRole("option", { name: value, exact: true }).click()
  await page.keyboard.press("Escape")
  await ready(page)
}
async function openStatus(page: Page, status: string) {
  const row = rows(page).filter({ hasText: status }).first()
  const button = row.getByRole("button", { name: /^OD/ })
  const id = (await button.innerText()).trim()
  await button.click()
  await dialog(page).getByRole("heading", { name: id }).waitFor()
  return id
}
async function close(page: Page) {
  await page.keyboard.press("Escape")
  await dialog(page).waitFor({ state: "hidden" })
}

export default {
  name: "订单查询",
  viewports: ["desktop", "mobile"],
  steps: [
    {
      name: "日期含首尾，多选状态与支付方式组合后回第一页，空结果清除",
      viewport: "desktop",
      async run({ page, assert }) {
        await ready(page)
        assert(
          (await count(page).innerText()) === "120",
          "默认近 30 天应有 120 单",
        )
        await date(page).click()
        await dialog(page)
          .getByRole("button", { name: "近 7 天", exact: true })
          .click()
        await ready(page)
        assert((await count(page).innerText()) === "28", "近 7 天应有 28 单")
        await page.getByRole("button", { name: "下一页", exact: true }).click()
        await ready(page)
        await select(page, "订单状态", ["待付款", "待发货"])
        assert((await count(page).innerText()) === "8", "两个状态应各有 4 单")
        assert(
          (await rows(page).first().getAttribute("aria-rowindex")) === "2",
          "筛选未回首页",
        )
        await select(page, "支付方式", ["银行卡"])
        assert(
          (await count(page).innerText()) === "2",
          "两个状态与银行卡交集应有 2 单",
        )
        await search(page).fill("无此订单")
        await page
          .getByRole("button", { name: "清除筛选", exact: true })
          .click()
        await ready(page)
        assert(
          (await count(page).innerText()) === "120" &&
            (await date(page).innerText()).includes("近 30 天"),
          "应恢复默认日期与全部订单",
        )
        assert((await search(page).inputValue()) === "", "关键词应清空")
      },
    },
    {
      name: "关键词匹配姓名、订单号和手机尾号，迟到的旧响应不覆盖新结果",
      viewport: "desktop",
      async run({ page, assert }) {
        const field = search(page)
        await field.fill("林")
        await page
          .locator('[aria-live="polite"][aria-busy="true"]')
          .first()
          .waitFor()
        await field.fill("3013")
        await ready(page)
        const id = "OD202611060002"
        assert(
          (await rows(page).count()) === 1 &&
            (await rows(page).first().getAttribute("data-row-id")) === id,
          "手机尾号应只匹配订单 2",
        )
        // 单字请求固定 600ms；新请求 300ms。等旧请求也完成，再核对一次。
        await page.waitForTimeout(650)
        assert(
          (await count(page).innerText()) === "1" &&
            (await rows(page).innerText()).includes("陈锦"),
          "迟到结果覆盖了当前搜索",
        )
        await field.fill("林小满")
        await ready(page)
        assert((await count(page).innerText()) === "14", "收货人订单数不符")
        await field.fill(id.toLowerCase())
        await ready(page)
        assert(
          (await rows(page).first().getAttribute("data-row-id")) === id,
          "订单号搜索不匹配",
        )
      },
    },
    {
      name: "查询错误可重试",
      viewport: "desktop",
      async run({ page, visible }) {
        await search(page).fill("error")
        await visible(
          page.getByText("订单服务暂时不可用", { exact: true }),
          "缺少查询错误",
        )
        await page.getByRole("button", { name: "重试", exact: true }).click()
        await visible(
          page.getByRole("button", { name: "清除筛选" }),
          "重试后没有返回当前关键词的真实空结果",
        )
      },
    },
    {
      name: "金额排序、翻页和键盘查看详情，焦点和滚动位置归还",
      viewport: "desktop",
      async run({ page, assert }) {
        const viewport = page.viewportSize()!
        await page.setViewportSize({ ...viewport, height: 620 })
        await select(page, "支付方式", ["支付宝"])
        const dateHeader = page.getByRole("columnheader", { name: /下单时间/ })
        await dateHeader.getByRole("button").click()
        await ready(page)
        const times = await rows(page).locator("time").allTextContents()
        const ascendingTime =
          (await dateHeader.getAttribute("aria-sort")) === "ascending"
        assert(
          times.length === 10 &&
            times.every(
              (x, i) =>
                i === 0 ||
                (ascendingTime ? x >= times[i - 1]! : x <= times[i - 1]!),
            ),
          "时间排序错误",
        )
        await page
          .getByRole("columnheader", { name: /实付金额/ })
          .getByRole("button")
          .click()
        await ready(page)
        const amounts = await rows(page)
          .locator('[data-column="paidCents"]')
          .allTextContents()
        const values = amounts.map((text) =>
          Number(text.replace(/[^\d.]/g, "")),
        )
        const ascending =
          (await page
            .getByRole("columnheader", { name: /实付金额/ })
            .getAttribute("aria-sort")) === "ascending"
        assert(
          values.length === 10 &&
            values.every(
              (x, i) =>
                i === 0 ||
                (ascending ? x >= values[i - 1]! : x <= values[i - 1]!),
            ),
          "金额顺序错误",
        )
        await page.getByRole("button", { name: "下一页", exact: true }).click()
        await ready(page)
        const entry = rows(page).nth(5).getByRole("button", { name: /^OD/ })
        const id = await entry.innerText()
        await entry.focus()
        const position = () =>
          page.evaluate(() => [
            window.scrollY,
            document.querySelector('[data-slot="data-table-scroll"]')
              ?.scrollLeft,
          ])
        await page.evaluate(() => window.scrollTo(0, 180))
        const before = await position()
        assert(before[0]! > 0, "应在已滚动的页面验证关闭详情")
        await entry.press("Enter")
        await dialog(page).getByRole("heading", { name: id }).waitFor()
        assert(
          (await dialog(page).getAttribute("data-side")) === "right",
          "桌面应为右侧详情",
        )
        await close(page)
        assert(
          await entry.evaluate((node) => node === document.activeElement),
          "焦点没有归还订单号",
        )
        assert(
          (await rows(page).first().getAttribute("aria-rowindex")) === "12" &&
            (
              await page.getByRole("combobox", { name: "支付方式" }).innerText()
            ).includes("支付宝"),
          "页码或筛选丢失",
        )
        assert(
          JSON.stringify(await position()) === JSON.stringify(before),
          "关闭详情后滚动位置改变",
        )
        await page.setViewportSize(viewport)
      },
    },
    {
      name: "发货校验、失败回滚与成功同步，追加备注",
      viewport: "desktop",
      async run({ page, assert, visible }) {
        const id = await openStatus(page, "待发货")
        const sheet = dialog(page),
          submit = sheet.getByRole("button", { name: "提交", exact: true })
        await sheet.getByRole("button", { name: "发货", exact: true }).click()
        await submit.click()
        await visible(sheet.getByRole("alert"), "应校验物流公司")
        await sheet.getByRole("textbox", { name: "物流公司" }).fill("顺丰")
        const tracking = sheet.getByRole("textbox", { name: "运单号" })
        await tracking.fill("12")
        await submit.click()
        await visible(
          sheet.getByText("运单号须为 6 至 32 位字母或数字"),
          "运单号格式没有校验",
        )
        await tracking.fill("000000")
        await submit.click()
        await visible(
          sheet.getByText("物流公司未接收该运单"),
          "发货失败原因未显示",
        )
        assert(
          (await sheet.locator("[data-slot=stat-badge]").innerText()) ===
            "待发货" && (await tracking.inputValue()) === "000000",
          "失败应保留状态与草稿",
        )
        await tracking.fill("SF123456")
        await submit.click()
        await visible(sheet.getByText("顺丰 · SF123456"), "发货成功未写入记录")
        await sheet
          .getByRole("button", { name: "添加备注", exact: true })
          .click()
        await sheet.getByRole("textbox", { name: "备注内容" }).fill("放置前台")
        await submit.click()
        await visible(sheet.getByText("放置前台"), "备注未写入")
        await close(page)
        assert(
          (await page.locator(`tr[data-row-id="${id}"]`).innerText()).includes(
            "已发货",
          ),
          "表格状态未同步",
        )
      },
    },
    {
      name: "退款超限、二次确认、失败保留输入，成功更新明细和汇总",
      viewport: "desktop",
      async run({ page, assert, visible }) {
        const before = await page
          .locator("[data-slot=stat-value]")
          .nth(2)
          .innerText()
        const id = await openStatus(page, "已完成")
        const sheet = dialog(page)
        await sheet.getByRole("button", { name: "退款", exact: true }).click()
        const amount = sheet.getByRole("textbox", { name: "退款金额" })
        const reason = sheet.getByRole("textbox", { name: "退款原因" })
        const submit = sheet.getByRole("button", { name: "提交", exact: true })
        await amount.fill("999999")
        await reason.fill("失败")
        await submit.click()
        await visible(
          sheet.getByText("退款金额须大于零且不超过可退金额"),
          "超额退款应被拦截",
        )
        await amount.fill("0.01")
        await submit.click()
        const confirm = page.getByRole("alertdialog")
        assert((await confirm.innerText()).includes("¥0.01"), "确认金额错误")
        await confirm
          .getByRole("button", { name: "确认退款", exact: true })
          .click()
        await visible(
          sheet.getByText("退款未成功，请核对原因后重试"),
          "退款失败原因未显示",
        )
        assert(
          (await reason.inputValue()) === "失败" &&
            (await amount.inputValue()) === "0.01",
          "失败应保留退款草稿",
        )
        await reason.fill("退差价")
        await submit.click()
        await confirm
          .getByRole("button", { name: "确认退款", exact: true })
          .click()
        await visible(sheet.getByText("¥0.01 · 退差价"), "退款记录或金额不符")
        await close(page)
        await ready(page)
        const after = await page
          .locator("[data-slot=stat-value]")
          .nth(2)
          .innerText()
        const cents = (value: string) => Number(value.replace(/\D/g, ""))
        assert(cents(after) === cents(before) + 1, "筛选汇总应只增加一分")
        assert(
          (await page.locator(`tr[data-row-id="${id}"]`).innerText()).includes(
            "退款中",
          ),
          "部分退款状态未同步",
        )
      },
    },
    {
      name: "待付款订单取消后移出筛选，仍可查看处理记录",
      viewport: "desktop",
      async run({ page, assert, visible }) {
        await select(page, "订单状态", ["待付款"])
        const id = await openStatus(page, "待付款")
        await dialog(page)
          .getByRole("button", { name: "取消订单", exact: true })
          .click()
        await dialog(page)
          .getByRole("button", { name: "提交", exact: true })
          .click()
        await visible(
          dialog(page).getByText("订单已取消", { exact: true }),
          "取消记录未显示",
        )
        await ready(page)
        assert(
          (await dialog(page).locator("[data-slot=stat-badge]").innerText()) ===
            "已取消",
          "脱离筛选后详情应保留最新状态",
        )
        await close(page)
        assert(
          (await page.locator(`tr[data-row-id="${id}"]`).count()) === 0,
          "已取消订单仍在待付款列表",
        )
      },
    },
    {
      name: "手机列表键盘打开底部详情并归还焦点",
      viewport: "mobile",
      async run({ page, assert }) {
        const list = page.getByRole("list", { name: "订单列表" })
        const entry = list.getByRole("button", { name: /OD/ }).first()
        await entry.focus()
        await entry.press("Enter")
        const sheet = dialog(page)
        await sheet.getByRole("heading", { name: "金额构成" }).waitFor()
        assert(
          (await sheet.getAttribute("data-side")) === "bottom",
          "手机应使用底部 Sheet",
        )
        await close(page)
        assert(
          await entry.evaluate((node) => node === document.activeElement),
          "手机列表入口没有恢复焦点",
        )
      },
    },
  ],
} satisfies Scenario
