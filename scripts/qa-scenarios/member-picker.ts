import type { Page } from "playwright-core"
import type { Scenario } from "./types"

async function visitDemo(page: Page, suffix: string) {
  const path = `/demo/member-picker-${suffix}-mobile/`
  await page.goto(new URL(path, page.url()).href, {
    waitUntil: "domcontentloaded",
  })
  await page.locator("[data-slot=member-picker-trigger]").first().waitFor()
  await page.waitForLoadState("load")
}
const trigger = (page: Page, at = 0) =>
  page.locator("[data-slot=member-picker-trigger]").nth(at)
const search = (page: Page) => page.locator("[data-slot=member-picker-search]")
const path = (page: Page) =>
  page.locator("[data-slot=member-picker-path]").innerText()
const check = (page: Page, name: string | RegExp) =>
  page.getByRole("checkbox", { name })
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true })
const picked = (page: Page) =>
  page
    .locator("[data-slot=member-picker-selected-item]")
    .evaluateAll((items) =>
      items.map((item) => item.querySelector("button")?.ariaLabel ?? "锁定"),
    )
/** 焦点所在的行，不在列表里时返回标签名 */
const focused = (page: Page) =>
  page.evaluate(() => {
    const active = document.activeElement as HTMLElement | null
    return active?.dataset.rowMain ?? active?.tagName
  })

export default {
  name: "部门人员选择",
  path: "/demo/member-picker-mobile/",
  viewports: ["desktop", "mobile"],
  steps: [
    {
      name: "逐级进入、勾选整个部门和半选状态",
      viewport: "desktop",
      async run({ page, assert }) {
        const before = await picked(page)
        assert(before.length === 3, "默认应选中 3 人")
        await check(page, /^市场部/).click()
        assert((await picked(page)).length === 6, "勾选部门应加入 3 人")
        await check(page, /^市场部/).click()
        assert((await picked(page)).length === 3, "再点一次应取消整个部门")
        await button(page, "进入研发中心").click()
        assert((await path(page)).includes("研发中心"), "没有进入部门")
        assert(
          (await check(page, /^前端组/).getAttribute("aria-checked")) ===
            "mixed",
          "选中部分成员应为半选",
        )
        assert((await focused(page)) === "all", "进入后焦点应在第一行")
        await check(page, "全选本部门").click()
        assert((await picked(page)).length === 13, "全选应包含下级且不重复")
      },
    },
    {
      name: "纯键盘浏览，返回上级时焦点回到原部门",
      viewport: "desktop",
      async run({ page, assert, press }) {
        await search(page).focus()
        await press("ArrowDown")
        assert((await focused(page)) === "all", "方向键没有进入列表")
        await press("ArrowDown")
        await press("ArrowDown")
        assert((await focused(page)) === "d:rd", "没有移到研发中心")
        await press("ArrowRight")
        assert((await path(page)).includes("研发中心"), "右方向键没有进入")
        await press("End")
        assert((await focused(page)) === "m:u1008", "End 没有到最后一行")
        await press("Space")
        assert((await picked(page)).includes("移除陈默"), "空格没有勾选")
        await press("ArrowLeft")
        assert((await focused(page)) === "d:rd", "返回后焦点不在原部门")
        await press("ArrowLeft")
        assert((await focused(page)) === "d:rd", "最外层不应再返回")
      },
    },
    {
      name: "拼音搜索、回车选中、Esc 清空",
      viewport: "desktop",
      async run({ page, assert, press }) {
        const field = search(page)
        await field.fill("wtong")
        assert(
          (await page.locator("[data-slot=member-picker-row]").count()) === 0,
          "混写拼音不应匹配",
        )
        await field.fill("wut")
        await press("Enter")
        assert((await picked(page)).includes("移除吴桐"), "回车没有选中")
        await press("Escape")
        assert((await field.inputValue()) === "", "Esc 没有清空关键词")
        // 在部门里搜到并进入同一个部门，焦点不能丢
        await field.fill("yfzx")
        for (let i = 0; i < 2; i++) {
          await button(page, "进入研发中心").click()
          assert((await focused(page)) === "all", "进入搜索结果后焦点丢失")
          await field.fill("yfzx")
        }
      },
    },
    {
      name: "移除和清空后焦点仍在面板里",
      viewport: "desktop",
      async run({ page, assert }) {
        const label = () =>
          page.evaluate(() => document.activeElement?.ariaLabel)
        await button(page, "移除王思远").click()
        assert((await label()) === "移除沈一诺", "焦点没有交给下一项")
        await button(page, "移除沈一诺").click()
        assert((await label()) === "移除林晓", "焦点没有交给上一项")
        await button(page, "清空").click()
        assert((await picked(page)).length === 0, "没有清空")
        assert((await focused(page)) === "DIV", "清空后焦点丢到页面上")
      },
    },
    {
      name: "必填错误、单选、人数上限、提交",
      viewport: "desktop",
      async run({ page, role, assert, press }) {
        await visitDemo(page, "form")
        const submit = role("button", { name: "提交" })
        await submit.click()
        assert(
          (await trigger(page).getAttribute("aria-invalid")) === "true",
          "没有标记错误",
        )
        await trigger(page).click()
        await page.getByRole("dialog").waitFor()
        await page.locator("[data-slot=member-picker-search]:focus").waitFor()
        await search(page).fill("zmy")
        // 第一次 Esc 只清空关键词
        await press("Escape")
        assert(await page.getByRole("dialog").isVisible(), "弹层不应关闭")
        await search(page).fill("zmy")
        await press("Enter")
        await page.getByRole("dialog").waitFor({ state: "hidden" })
        assert(
          (await trigger(page).innerText()).includes("周明远"),
          "单选没有生效",
        )
        assert(
          (await trigger(page).getAttribute("aria-invalid")) === null,
          "选择后错误没有消失",
        )

        await trigger(page, 1).click()
        assert(
          (await check(page, /^产品部/).getAttribute("aria-disabled")) ===
            "true",
          "会超出上限的部门应不可勾选",
        )
        await check(page, /^产品部/).click({ force: true })
        assert((await picked(page)).length === 2, "超出上限仍被选中")
        await check(page, /^市场部/).click()
        assert((await picked(page)).length === 5, "刚好到上限应可选")
        await check(page, /^周明远/).click({ force: true })
        assert((await picked(page)).length === 5, "满员后仍能勾选")
        await press("Escape")
        await page.getByRole("dialog").waitFor({ state: "hidden" })
        await submit.click()
        const text = await role("status").innerText()
        assert(
          text.includes("审批人 u1001") &&
            text.includes("u1026、u1028、u1019、u1020、u1021"),
          "提交内容不符：" + text,
        )
      },
    },
    {
      name: "选部门时上级包含下级，可以退出去选整个公司",
      viewport: "desktop",
      async run({ page, assert }) {
        await visitDemo(page, "department")
        await trigger(page, 1).click()
        await button(page, "进入研发中心").click()
        const child = check(page, "前端组")
        assert(
          (await child.getAttribute("aria-checked")) === "true" &&
            (await child.getAttribute("aria-disabled")) === "true",
          "已被上级包含的部门应显示选中且不能单独取消",
        )
        await button(page, "全部").click()
        await check(page, "云岭科技").click()
        assert(
          (await picked(page)).join() === "移除云岭科技",
          "选中公司后应收起下级",
        )
      },
    },
    {
      name: "延迟加载，锁定的人不能移除",
      viewport: "desktop",
      async run({ page, assert }) {
        await visitDemo(page, "lazy")
        assert(
          (await trigger(page).innerText()).includes("陈默"),
          "加载前应显示备用名称",
        )
        await trigger(page).click()
        await page.locator("[data-slot=member-picker-list]").waitFor()
        assert(
          (await picked(page)).join() === "锁定,移除吴桐,移除魏然（已离职）",
          "锁定或离职成员显示不符",
        )
        await page
          .getByRole("dialog")
          .getByRole("button", { name: "清空" })
          .click()
        assert((await picked(page)).join() === "锁定", "清空应留下锁定的人")
        await page.keyboard.press("Escape")
        await page.getByRole("dialog").waitFor({ state: "hidden" })
        assert(
          (await button(page, "清空").count()) === 0,
          "只剩锁定的人时不应显示清除按钮",
        )
      },
    },
    {
      name: "触屏底部面板，勾选后点完成",
      viewport: "mobile",
      async run({ page, assert, box, settle, shot }) {
        await visitDemo(page, "form")
        await trigger(page, 1).tap()
        const sheet = page.locator("[data-slot=sheet-content]")
        assert(
          (await sheet.getAttribute("data-side")) === "bottom",
          "触屏应使用底部面板",
        )
        await settle()
        assert(
          (await focused(page)) !== "INPUT",
          "打开时不应聚焦搜索框，会弹出键盘",
        )
        const row = await box(check(page, /^市场部/))
        assert(row.height >= 44 && row.width >= 40, "勾选区域太小")
        await check(page, /^市场部/).tap()
        assert((await picked(page)).length === 5, "点按没有选中")
        await shot("触屏已选五人")
        await button(page, "完成").tap()
        await sheet.waitFor({ state: "hidden" })
        assert(
          (await trigger(page, 1).innerText()).includes("等 5 人"),
          "触发条没有更新人数",
        )
        await trigger(page).tap()
        await button(page, "进入财务部").tap()
        await page.getByRole("button", { name: /方圆/ }).last().tap()
        await sheet.waitFor({ state: "hidden" })
        assert(
          (await trigger(page).innerText()).includes("方圆"),
          "单选后应直接关闭",
        )
      },
    },
  ],
} satisfies Scenario
