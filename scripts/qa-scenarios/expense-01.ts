import type { Page } from "playwright-core"
import type { Scenario } from "./types"

const root = (page: Page) => page.locator("[data-slot=expense-01]")
/** 宽窄布局各有一个提交按钮，取看得见的 */
const button = (page: Page, name: string) =>
  page
    .getByRole("button", { name, exact: true })
    .locator("visible=true")
    .first()
const field = (page: Page, name: string) =>
  page.getByRole("textbox", { name, exact: true })
const status = (page: Page, text: string) =>
  page
    .locator("[data-slot=expense-01-status]")
    .filter({ hasText: text })
    .waitFor()
const total = (page: Page) =>
  page.locator("[data-slot=expense-01-total]").innerText()

/** 切换示例里的身份；桌面是下拉，触屏是底部面板 */
async function as(page: Page, name: string) {
  await page
    .locator("[data-slot=bar-select]", { hasText: "当前身份" })
    .locator("[data-slot=combobox-trigger]")
    .click()
  await page.getByRole("option", { name: new RegExp(`^${name}`) }).click()
  await page.getByRole("option").first().waitFor({ state: "hidden" })
}

async function submit(page: Page) {
  await button(page, "提交审批").click()
  await status(page, "审批中")
}

/** 审批表单里的确认按钮在表单内，和上面同名的操作按钮区分开 */
async function act(page: Page, action: string, comment = "") {
  await button(page, action).click()
  const form = page.locator("[data-slot=approval-actions-form]")
  if (comment) await form.getByRole("textbox").fill(comment)
  await form.locator("button[type=submit]").click()
  await form.waitFor({ state: "hidden" })
}

async function sendBack(page: Page) {
  await submit(page)
  await as(page, "林晓")
  await act(page, "退回", "酒店发票看不清")
  await status(page, "待重新提交")
}

export default {
  name: "报销审批",
  path: "/view/expense-01/",
  viewports: ["desktop", "mobile"],
  steps: [
    {
      name: "记一笔费用，合计、大写和审批流程一起变化",
      async run({ page, assert }) {
        assert((await total(page)).includes("3,234.50"), "初始合计不对")
        const boss = root(page).getByText("总经理审批")
        assert((await boss.count()) === 0, "不满 5000 元不应有总经理审批")
        await button(page, "记一笔").click()
        await field(page, "日期").fill("2026-12-24")
        await field(page, "日期").press("Enter")
        await page
          .locator("[data-slot=expense-01-item-form]")
          .locator("[data-slot=combobox-trigger]")
          .click()
        await page.getByRole("option", { name: "招待" }).click()
        await field(page, "说明").fill("客户晚餐")
        await field(page, "金额").fill("1765.5")
        await button(page, "保存这笔").click()
        const text = await total(page)
        assert(text.includes("5,000.00"), `合计是「${text}」`)
        assert(text.includes("伍仟元整"), `大写是「${text}」`)
        await boss.waitFor()
        await page.waitForFunction(() =>
          document.activeElement?.textContent?.includes("记一笔"),
        )
      },
    },
    {
      name: "空着保存会提示，没保存时不能提交整张单据",
      async run({ page, assert, visible }) {
        await button(page, "记一笔").click()
        await button(page, "保存这笔").click()
        await visible(page.getByText("请填写金额").first(), "没有提示缺少金额")
        await button(page, "提交审批").click()
        await visible(page.getByText("这笔费用还没保存"), "没有提示未保存")
        await button(page, "取消").click()
        assert(
          (await page.locator("[data-slot=expense-01-item-form]").count()) ===
            0,
          "取消后表单还在",
        )
        await submit(page)
      },
    },
    {
      name: "缺少票据时拦住提交，补上后可以提交",
      async run({ page, visible }) {
        await button(page, "移除高铁行程单.pdf").click()
        await button(page, "移除酒店发票.pdf").click()
        await button(page, "提交审批").click()
        await visible(page.getByText("请上传票据").first(), "没有提示上传票据")
        await page.locator("[data-slot=file-upload-input]").setInputFiles({
          name: "发票.pdf",
          mimeType: "application/pdf",
          buffer: Buffer.from("pdf"),
        })
        await submit(page)
        await visible(page.getByText("发票.pdf"), "提交后没有新上传的票据")
      },
    },
    {
      name: "提交失败时保留已填内容",
      viewport: "desktop",
      async run({ page, assert, visible }) {
        await field(page, "报销事由").fill("失败测试")
        await button(page, "提交审批").click()
        await visible(
          page.getByText("网络异常，请重试").locator("visible=true").first(),
          "没有显示失败原因",
        )
        assert(
          (await field(page, "报销事由").inputValue()) === "失败测试",
          "已填的事由丢了",
        )
      },
    },
    {
      name: "逐级同意后通过，报销人可以再填一张",
      async run({ page, assert }) {
        await submit(page)
        assert(
          await page.evaluate(() => document.activeElement?.tagName === "H1"),
          "提交后焦点没有移到标题",
        )
        for (const name of ["林晓", "傅晴", "方圆"]) {
          await as(page, name)
          await act(page, "同意")
        }
        await status(page, "已通过")
        await as(page, "许静宜")
        await button(page, "再填一张").click()
        await status(page, "填写中")
        assert(
          (await field(page, "报销事由").inputValue()) === "",
          "新的一张应该是空的",
        )
      },
    },
    {
      name: "退回后修改金额重新提交，按新金额安排第 2 轮",
      async run({ page, assert, visible }) {
        await sendBack(page)
        assert(
          (await button(page, "记一笔").count()) === 0,
          "审批人不应能修改内容",
        )
        await as(page, "许静宜")
        await visible(
          page.locator("[data-slot=expense-01-returned]", {
            hasText: "酒店发票看不清",
          }),
          "没有显示退回原因",
        )
        await button(page, "修改第 1 笔").click()
        await field(page, "金额").fill("4000")
        await field(page, "金额").press("Enter")
        await act(page, "重新提交", "已更换发票")
        await status(page, "审批中")
        await visible(root(page).getByText("第 2 轮"), "没有新一轮的分隔")
        await visible(root(page).getByText("已更换发票"), "没有显示提交说明")
        await visible(
          root(page).getByText("总经理审批"),
          "金额变大后没有补上总经理审批",
        )
        assert((await total(page)).includes("5,648.50"), "金额没有更新")
      },
    },
    {
      name: "撤销后可以带着原来的内容重新填写",
      viewport: "desktop",
      async run({ page, assert }) {
        await submit(page)
        await act(page, "撤销申请", "行程取消")
        await status(page, "已撤销")
        await button(page, "复制后重新填写").click()
        await status(page, "填写中")
        assert(
          (await field(page, "报销事由").inputValue()) === "上海客户拜访",
          "没有带上原来的内容",
        )
      },
    },
  ],
} satisfies Scenario
