import type { Page } from "playwright-core"
import type { Scenario } from "./types"

const rows = (page: Page) => page.locator("tr[data-row-id]")
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true })
const dialog = (page: Page) => page.locator("[data-slot=team-dialog]")
const message = (page: Page, text: string) =>
  page.locator("[data-slot=team-message]").filter({ hasText: text }).waitFor()
const seats = (page: Page) =>
  page.locator("[data-slot=stat-value]").first().innerText()

/** 在部门人员选择的弹层里按名称选一项，再关掉弹层 */
async function pick(page: Page, name: RegExp | string, keyword: string) {
  await page.locator("[data-slot=member-picker-search]").fill(keyword)
  await page
    .locator("[data-slot=member-picker-list]")
    .getByRole("checkbox", { name })
    .first()
    .click()
  // 焦点在勾选框上，按一次就关闭弹层；再按会关掉外面的对话框
  await page.keyboard.press("Escape")
  await page
    .locator("[data-slot=member-picker-search]")
    .waitFor({ state: "hidden" })
}

export default {
  name: "团队成员管理",
  viewports: ["desktop", "mobile"],
  steps: [
    {
      name: "拼音搜索、部门含下级和角色筛选，清除后恢复",
      viewport: "desktop",
      async run({ page, assert }) {
        const field = page.getByRole("searchbox", { name: "搜索成员" })
        await field.fill("zym")
        assert((await rows(page).count()) === 1, "拼音首字母没有匹配到人")
        await field.fill("")
        await page.getByRole("button", { name: /^部门/ }).click()
        await pick(page, /产品部/, "cpb")
        assert((await rows(page).count()) === 6, "部门筛选应包含下级")
        await page.getByRole("combobox", { name: "角色" }).click()
        await page.getByRole("option", { name: "所有者", exact: true }).click()
        await page.keyboard.press("Escape")
        await button(page, "清除筛选").first().click()
        assert((await rows(page).count()) === 10, "清除筛选后没有恢复")
      },
    },
    {
      name: "邀请：识别名单、跳过已加入、格式和接口错误、成功后切到待加入",
      viewport: "desktop",
      async run({ page, assert, visible }) {
        await button(page, "邀请成员").click()
        const field = page.getByRole("textbox", { name: "邮箱或手机号" })
        const send = dialog(page).getByRole("button", { name: "发送邀请" })
        await send.click()
        await visible(
          dialog(page).getByRole("alert").filter({ hasText: "至少一个" }),
          "空名单没有提示",
        )
        await field.fill("林晓 <linxiao@example.com>\nnew@example.com，坏地址")
        await send.click()
        await visible(
          dialog(page).getByText("无法识别：坏地址"),
          "没有指出无法识别的内容",
        )
        assert(
          await field.evaluate((el) => el === document.activeElement),
          "出错后焦点应回到输入框",
        )
        await field.fill("error@example.com")
        await send.click()
        await visible(
          dialog(page).getByText("邮件服务暂时不可用，请稍后重试"),
          "没有显示接口错误",
        )
        assert(
          (await field.inputValue()) === "error@example.com",
          "失败后应保留输入",
        )
        await field.fill("linxiao@example.com\nnew@example.com")
        await visible(
          dialog(page).getByText("将邀请 1 人；1 人已在团队中，将跳过"),
          "识别结果不符",
        )
        await dialog(page).getByRole("button", { name: /^部门/ }).click()
        await pick(page, "设计组，产品部", "sjz")
        assert(await dialog(page).isVisible(), "选完部门后对话框不应关闭")
        await send.click()
        await message(page, "已邀请 1 人")
        const first = page.locator("[data-slot=team-invite]").first()
        assert(
          (await first.innerText()).includes("new@example.com") &&
            (await first.innerText()).includes("产品部 / 设计组"),
          "待加入列表没有新邀请",
        )
        assert((await seats(page)) === "26 / 30", "席位没有更新")
      },
    },
    {
      name: "超出席位不能邀请，撤回后释放席位",
      viewport: "desktop",
      async run({ page, assert, visible }) {
        await button(page, "邀请成员").click()
        await page
          .getByRole("textbox", { name: "邮箱或手机号" })
          .fill(
            Array.from({ length: 6 }, (_, i) => `p${i}@example.com`).join("\n"),
          )
        await visible(
          dialog(page).getByText("席位不够，最多还能邀请 5 人"),
          "没有提示席位不足",
        )
        await dialog(page).getByRole("button", { name: "取消" }).click()
        await dialog(page).waitFor({ state: "hidden" })
        await page.getByRole("radio", { name: /待加入/ }).click()
        await button(page, "撤回发给 13800138021 的邀请").click()
        await message(page, "已撤回邀请")
        assert((await seats(page)) === "24 / 30", "撤回后席位没有释放")
        assert(
          await page.evaluate(() => document.activeElement?.tagName !== "BODY"),
          "撤回后焦点丢失",
        )
      },
    },
    {
      name: "详情里修改角色并保存，移除前必须选交接人",
      viewport: "desktop",
      async run({ page, assert, visible }) {
        await button(page, "查看许静宜").click()
        const detail = page.locator("[data-slot=team-member-detail]")
        const save = detail.getByRole("button", { name: "保存修改" })
        assert(await save.isDisabled(), "没有改动时不应能保存")
        await detail.getByRole("combobox").click()
        await page.getByRole("option", { name: "管理员", exact: true }).click()
        await save.click()
        await message(page, "已保存")
        assert(await save.isDisabled(), "保存后应回到未改动状态")
        await detail.getByRole("button", { name: "移除" }).click()
        const confirm = dialog(page).getByRole("button", { name: "移除" })
        await confirm.click()
        await visible(
          dialog(page).getByText("请选择交接人"),
          "没有要求选择交接人",
        )
        await dialog(page)
          .getByRole("button", { name: /^交接给/ })
          .click()
        const field = page.locator("[data-slot=member-picker-search]")
        await field.fill("xjy")
        assert(
          (await page.locator("[data-slot=member-picker-row]").count()) === 0,
          "不能交接给正在移除的人",
        )
        await field.fill("linx")
        await field.press("Enter")
        await confirm.click()
        await message(page, "已移除 1 人")
        await detail.waitFor({ state: "hidden" })
        assert(
          (await button(page, "查看许静宜").count()) === 0,
          "移除后仍在列表里",
        )
      },
    },
    {
      name: "批量停用跳过自己，恢复后席位回来",
      viewport: "desktop",
      async run({ page, assert, visible }) {
        for (const index of [0, 4, 5])
          await rows(page).nth(index).getByRole("checkbox").click()
        await page
          .getByRole("toolbar")
          .getByRole("button", { name: "停用" })
          .click()
        await visible(
          dialog(page).getByText("另有 1 人不能操作，将跳过"),
          "没有说明会跳过自己",
        )
        await dialog(page).getByRole("button", { name: "停用" }).click()
        await message(page, "已停用 2 人")
        assert((await seats(page)) === "23 / 30", "停用后席位没有释放")
        assert(
          (await page.getByRole("toolbar").count()) === 0 ||
            (await page
              .getByRole("toolbar")
              .waitFor({ state: "hidden" })
              .then(() => true)),
          "完成后应清空选择",
        )
        await button(page, "许静宜 的操作").click()
        await page.getByRole("menuitem", { name: "恢复" }).click()
        await dialog(page).getByRole("button", { name: "恢复" }).click()
        await message(page, "已恢复 1 人")
        assert((await seats(page)) === "24 / 30", "恢复后应占用席位")
      },
    },
    {
      name: "管理员管不了其他管理员，普通成员只读",
      viewport: "desktop",
      async run({ page, assert }) {
        await page.getByRole("radio", { name: "管理员" }).click()
        await button(page, "查看陈默").click()
        const detail = page.locator("[data-slot=team-member-detail]")
        assert(
          (await detail.innerText()).includes("你的角色不能管理这位成员"),
          "没有说明原因",
        )
        assert(
          (await detail.getByRole("button", { name: "移除" }).count()) === 0,
          "管理员不应能移除其他管理员",
        )
        await page.keyboard.press("Escape")
        await detail.waitFor({ state: "hidden" })
        await page.getByRole("radio", { name: "成员", exact: true }).click()
        assert(
          (await button(page, "邀请成员").count()) === 0,
          "普通成员不应看到邀请按钮",
        )
      },
    },
    {
      name: "触屏：列表、详情、底部面板调整部门",
      viewport: "mobile",
      async run({ page, assert, shot }) {
        await page
          .getByRole("button", { name: /沈一诺/ })
          .first()
          .tap()
        const detail = page.locator("[data-slot=team-member-detail]")
        await detail.getByRole("button", { name: /^部门/ }).tap()
        await page.getByRole("checkbox", { name: /市场部/ }).tap()
        await shot("手机调整部门")
        await button(page, "完成").tap()
        await detail.getByRole("button", { name: "保存修改" }).tap()
        await message(page, "已保存")
        assert(
          (
            await detail.getByRole("button", { name: /^部门/ }).innerText()
          ).includes("市场部"),
          "部门没有保存",
        )
      },
    },
  ],
} satisfies Scenario
