import type { Page } from "playwright-core"
import type { Scenario } from "./types"

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true })
const actions = (page: Page) => page.locator("[data-slot=approval-actions]")
const nodes = (page: Page) => page.locator("[data-slot=approval-flow-node]")
const current = (page: Page) => page.locator("[aria-current=step]")
const done = (page: Page, text: string) =>
  actions(page).getByRole("status").filter({ hasText: text }).waitFor()

/** 换到另一个示例页 */
const open = (page: Page, name: string) =>
  page.goto(new URL(`/demo/${name}-mobile/`, page.url()).href, {
    waitUntil: "networkidle",
  })

/** 在部门人员选择的弹层里搜索并选一个人 */
async function pick(page: Page, keyword: string, name: RegExp) {
  await page.locator("[data-slot=member-picker-search]").fill(keyword)
  await page
    .locator("[data-slot=member-picker-list]")
    .getByRole("button", { name })
    .first()
    .click()
}

async function identity(page: Page, name: RegExp) {
  await page.getByRole("combobox", { name: "当前身份" }).click()
  await page.getByRole("option", { name }).click()
}

export default {
  name: "审批流程",
  path: "/demo/approval-flow-mobile/",
  viewports: ["desktop", "mobile"],
  steps: [
    {
      name: "同意后轮到下一个节点，焦点留在操作区并播报结果",
      async run({ page, assert }) {
        await button(page, "同意").click()
        await button(page, "确认同意").click()
        await done(page, "已同意")
        const text = await current(page).innerText()
        assert(text.includes("人事备案"), `当前节点是「${text}」`)
        assert(
          await actions(page).evaluate((el) => el === document.activeElement),
          "提交后焦点没有留在操作区",
        )
      },
    },
    {
      name: "拒绝必须填意见，填写后流程结束",
      async run({ page, assert }) {
        await button(page, "拒绝").click()
        await button(page, "确认拒绝").click()
        await actions(page)
          .getByRole("alert")
          .filter({ hasText: "请填写审批意见" })
          .waitFor()
        const field = page.getByRole("textbox", { name: "审批意见" })
        await page.waitForFunction(
          () => document.activeElement?.tagName === "TEXTAREA",
        )
        await field.fill("缺少发票")
        assert(
          (await actions(page).getByRole("alert").count()) === 0,
          "开始填写后错误没有消失",
        )
        await button(page, "确认拒绝").click()
        await done(page, "已拒绝")
        assert((await nodes(page).count()) === 3, "拒绝后还留着后面的节点")
        assert((await current(page).count()) === 0, "拒绝后仍有进行中的节点")
      },
    },
    {
      name: "转交要先选人，选好后由对方处理",
      async run({ page, assert }) {
        await button(page, "转交").click()
        await button(page, "确认转交").click()
        await actions(page).getByText("请选择成员").last().waitFor()
        await page.locator("[data-slot=member-picker-trigger]").click()
        await pick(page, "苏敏", /苏敏/)
        await page
          .locator("[data-slot=member-picker-search]")
          .waitFor({ state: "hidden" })
        await button(page, "确认转交").click()
        await done(page, "已转交")
        const text = await current(page).innerText()
        assert(
          text.includes("转交给苏敏") && text.includes("待处理"),
          `转交后显示为「${text}」`,
        )
      },
    },
    {
      name: "催办直接提交，接口报错时保留已填的意见",
      viewport: "desktop",
      async run({ page, assert }) {
        await open(page, "approval-flow-roles")
        await button(page, "催办").click()
        await done(page, "已提醒审批人")
        await button(page, "撤销申请").click()
        const field = page.getByRole("textbox", { name: "审批意见" })
        await field.fill("失败")
        await button(page, "确认撤销申请").click()
        await actions(page)
          .getByRole("alert")
          .filter({ hasText: "网络异常" })
          .waitFor()
        assert((await field.inputValue()) === "失败", "报错后意见被清空")
        await button(page, "取消").click()
      },
    },
    {
      name: "退回到发起人，重新提交后从头审批",
      viewport: "desktop",
      async run({ page, assert }) {
        await open(page, "approval-flow-roles")
        await identity(page, /方圆/)
        await button(page, "退回").click()
        await page.getByRole("combobox", { name: "退回到" }).click()
        await page.getByRole("option", { name: "发起申请" }).click()
        await page.getByRole("textbox", { name: "审批意见" }).fill("补发票")
        await button(page, "确认退回").click()
        await page.getByText("退回到「发起申请」").waitFor()
        await identity(page, /林晓/)
        await button(page, "重新提交").click()
        await button(page, "确认重新提交").click()
        await done(page, "已重新提交")
        const text = await current(page).innerText()
        assert(
          text.includes("直属上级") && text.includes("周明远"),
          `重新提交后当前节点是「${text}」`,
        )
        assert((await nodes(page).count()) === 8, "退回前的经过没有保留")
      },
    },
    {
      name: "展开和收起其余审批人",
      async run({ page, assert }) {
        await open(page, "approval-flow-modes")
        const people = nodes(page)
          .first()
          .locator("[data-slot=approval-flow-person]")
        assert((await people.count()) === 3, "默认应显示 3 人")
        await button(page, "展开其余 5 人").click()
        assert((await people.count()) === 8, "展开后应显示 8 人")
        await button(page, "收起").click()
        assert((await people.count()) === 3, "收起后应显示 3 人")
      },
    },
  ],
} satisfies Scenario
