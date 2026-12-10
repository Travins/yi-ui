import type { Locator, Page } from "playwright-core"

import type { Scenario } from "./types"

const button = (page: Page | Locator, name: string) =>
  page.getByRole("button", { name, exact: true })
const heading = (page: Page, name: string) =>
  page.getByRole("heading", { name, level: 2, exact: true })
const dialog = (page: Page, name: string) =>
  page.getByRole("dialog", { name, exact: true })
const alert = (page: Page, name: string) =>
  page.getByRole("alertdialog", { name, exact: true })
const active = (locator: Locator) =>
  locator.evaluate((element) => element === document.activeElement)

async function navigate(page: Page, section: string) {
  const desktop = page.locator('[data-slot="account-01-nav"]')
  if (await desktop.isVisible()) await button(desktop, section).click()
  else await page.getByRole("radio", { name: section, exact: true }).click()
}

async function reauthenticate(page: Page, confirm = true) {
  const prompt = dialog(page, "再次验证身份")
  await prompt.waitFor()
  if (confirm) {
    await prompt.getByLabel("验证密码", { exact: true }).fill("Cloud-2026")
    await button(prompt, "验证").click()
  } else await button(prompt, "取消验证").click()
  await prompt.waitFor({ state: "hidden" })
}

export default {
  name: "个人中心",
  viewports: ["desktop", "mobile"],
  steps: [
    {
      name: "桌面左导航与窄屏分段切换",
      async run({ page, assert }) {
        const desktop = (page.viewportSize()?.width ?? 0) >= 768
        assert(
          (await page.locator('[data-slot="account-01-nav"]').isVisible()) ===
            desktop,
          "宽屏才显示左导航",
        )
        assert(
          (await page.locator('[data-slot="account-01-tabs"]').isVisible()) ===
            !desktop,
          "窄屏才显示顶部导航",
        )
        await navigate(page, "登录与安全")
        await heading(page, "登录与安全").waitFor()
        await navigate(page, "账号绑定")
        await heading(page, "账号绑定").waitFor()
        await button(page, "去填写头像").click()
        await heading(page, "个人资料").waitFor()
        await page.waitForFunction(() =>
          document.activeElement?.closest('[data-account-focus="avatar"]'),
        )
      },
    },
    {
      name: "资料保存成功、服务端失败后保留草稿",
      async run({ page, visible, assert }) {
        const nickname = page.getByRole("textbox", { name: "昵称" })
        await nickname.fill("清禾")
        await visible(
          page.getByText("已修改", { exact: true }),
          "填写昵称后应显示已修改",
        )
        await button(page, "保存").click()
        await visible(
          page.getByText("资料已保存", { exact: true }),
          "保存完成应播报",
        )
        await visible(
          page
            .locator('[data-slot="account-01-summary"]')
            .getByText("清禾", { exact: true }),
          "摘要应采用新昵称",
        )
        await nickname.fill("保存失败")
        await button(page, "保存").click()
        await visible(
          page
            .getByRole("alert")
            .filter({ hasText: "资料保存失败，请稍后重试。" }),
          "应显示失败的原因",
        )
        assert((await nickname.inputValue()) === "保存失败", "草稿应保留")
        await button(page, "放弃修改").click()
        assert(
          (await nickname.inputValue()) === "清禾",
          "放弃后恢复最近保存的值",
        )
      },
    },
    {
      name: "用户名检查占用、可用，并拦截占用值",
      async run({ page, visible, assert }) {
        const username = page.getByRole("textbox", { name: "用户名" })
        await username.fill("admin")
        await visible(
          page.getByText("正在检查用户名…", { exact: true }),
          "应显示检查中",
        )
        await visible(
          page.getByText("该用户名已占用", { exact: true }),
          "应显示占用",
        )
        await button(page, "保存").click()
        assert(await active(username), "表单保存被拦截后应聚焦用户名")
        await username.fill("qinghe_2026")
        await visible(
          page.getByText("该用户名可用", { exact: true }),
          "应显示可用",
        )
      },
    },
    {
      name: "未保存时离开，可继续编辑或放弃",
      async run({ page, assert }) {
        const nickname = page.getByRole("textbox", { name: "昵称" })
        await nickname.fill("未保存的昵称")
        await navigate(page, "账号绑定")
        const prompt = alert(page, "放弃未保存的修改？")
        await button(prompt, "继续编辑").click()
        await prompt.waitFor({ state: "hidden" })
        assert(
          (await nickname.inputValue()) === "未保存的昵称",
          "继续编辑应保留输入",
        )
        await navigate(page, "账号绑定")
        await button(prompt, "放弃并离开").click()
        await heading(page, "账号绑定").waitFor()
        await navigate(page, "个人资料")
        assert(
          (await nickname.inputValue()) === "林清禾",
          "放弃后应恢复已保存值",
        )
      },
    },
    {
      name: "更换手机：发送、倒计时、二次验证、错误验证码与重试",
      async run({ page, visible, assert }) {
        await navigate(page, "账号绑定")
        await button(page, "更换手机号").click()
        const change = dialog(page, "更换手机号")
        await change
          .getByRole("textbox", { name: "手机号" })
          .fill("13912348901")
        await button(change, "发送验证码").click()
        const countdown = change.getByRole("button", { name: /秒后重发/ })
        await visible(countdown, "发送成功应显示重发倒计时")
        assert(await countdown.isDisabled(), "倒计时期间禁止重发")
        await change.getByRole("textbox", { name: "验证码" }).fill("000000")
        await button(change, "确认").click()
        await reauthenticate(page)
        await visible(
          change.getByRole("alert").filter({ hasText: "验证码错误" }),
          "应显示错误验证码",
        )
        await change.getByRole("textbox", { name: "验证码" }).fill("123456")
        await button(change, "确认").click()
        await change.waitFor({ state: "hidden" })
        await visible(
          page.getByText("139 •••• 8901", { exact: true }),
          "验证后应显示新的脱敏手机号",
        )
      },
    },
    {
      name: "仅剩第三方登录时禁止解绑",
      async run({ page, assert, visible }) {
        await page
          .getByRole("radio", { name: "仅第三方登录", exact: true })
          .click()
        await navigate(page, "账号绑定")
        const remove = button(page, "解绑 GitHub")
        assert(await remove.isDisabled(), "最后一种登录方式不可解绑")
        await visible(
          page.getByText("账号至少需要保留一种登录方式。"),
          "应解释解绑被禁止的原因",
        )
      },
    },
    {
      name: "取消二次验证后保留验证器状态",
      async run({ page, visible }) {
        await navigate(page, "登录与安全")
        await button(page, "关闭验证器").click()
        const close = alert(page, "关闭验证器")
        await button(close, "确认").click()
        await reauthenticate(page, false)
        await button(close, "取消").click()
        await visible(
          page.getByText("已开启", { exact: true }),
          "取消后不可关闭验证器",
        )
      },
    },
    {
      name: "单个会话下线成功，失败后仍在列表",
      async run({ page, assert, visible }) {
        await navigate(page, "登录与安全")
        const row = (device: string) =>
          page
            .locator('[data-slot="account-01-session"]')
            .filter({ hasText: device })
        const prompt = alert(page, "下线这台设备")
        assert(
          (await button(row("MacBook Pro"), "下线").count()) === 0,
          "当前设备没有下线按钮",
        )
        await button(row("iPhone 16"), "下线").click()
        await button(prompt, "确认").click()
        await row("iPhone 16").waitFor({ state: "hidden" })
        await button(row("Windows PC"), "下线").click()
        await button(prompt, "确认").click()
        await visible(
          prompt.getByRole("alert").filter({ hasText: "设备下线失败" }),
          "失败应显示原因",
        )
        await button(prompt, "取消").click()
        await visible(row("Windows PC"), "失败的设备应保留")
      },
    },
    {
      name: "注销须确认用户名，可以撤销申请",
      async run({ page, visible }) {
        await navigate(page, "账号操作")
        await button(page, "注销账号").click()
        const prompt = alert(page, "注销账号")
        await button(prompt, "注销账号").click()
        await visible(
          prompt.getByText("请输入与当前账号一致的用户名。"),
          "先输入用户名才能提交",
        )
        await prompt
          .getByRole("textbox", { name: /输入用户名/ })
          .fill("lin_qinghe")
        await button(prompt, "注销账号").click()
        await reauthenticate(page)
        await prompt.waitFor({ state: "hidden" })
        await visible(page.getByText(/剩余 \d+ 天/), "应显示冷静期剩余天数")
        await button(page, "撤销注销").click()
        await visible(button(page, "注销账号"), "取消后可再次申请")
      },
    },
    {
      name: "键盘启动、Tab 循环及 Esc 关闭归还焦点",
      async run({ page, assert }) {
        await navigate(page, "账号绑定")
        const trigger = button(page, "更换手机号")
        await trigger.focus()
        await page.keyboard.press("Enter")
        const popup = dialog(page, "更换手机号")
        await popup.waitFor()
        for (let index = 0; index < 7; index++) {
          await page.keyboard.press("Tab")
          // 焦点到达边缘的焦点守卫后，下一帧才被送回对话框另一端；等它落定再断言，也避免连按快过真人
          await page.waitForFunction(
            () =>
              !document.activeElement?.hasAttribute(
                "data-base-ui-focus-guard",
              ),
          )
          assert(
            await popup.evaluate((element) =>
              element.contains(document.activeElement),
            ),
            "Tab 焦点应留在对话框",
          )
        }
        await page.keyboard.press("Escape")
        await popup.waitFor({ state: "hidden" })
        await page.waitForFunction(
          () =>
            document.activeElement?.getAttribute("aria-label") === "更换手机号",
        )
        assert(await active(trigger), "关闭后返回触发按钮")
      },
    },
  ],
} satisfies Scenario
