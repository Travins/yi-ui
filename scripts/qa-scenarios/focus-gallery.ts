import type { Locator, Page } from "playwright-core"
import type { Scenario } from "./types"

const viewport = '[data-slot="focus-gallery-viewport"]'
const active = '[data-slot="focus-gallery-item"][aria-current=true]'

async function open(page: Page, example = "") {
  await page.goto(
    new URL(`/demo/focus-gallery${example}-mobile/`, page.url()).href,
  )
  await page.locator(`${viewport}[data-ready]`).waitFor()
  return page.locator('[data-slot="focus-gallery"]')
}

// 断言变形层的实际中心，避免仅更新了标题或 aria-current 也算通过。
async function centered(gallery: Locator, title: string) {
  const item = gallery.locator(`${active}[data-value="${title}"]`)
  await item.waitFor()
  await item.evaluate(async (el) => {
    const end = performance.now() + 1800
    while (performance.now() < end) {
      const face = el.firstElementChild!.getBoundingClientRect()
      const view = el.parentElement!.getBoundingClientRect()
      if (Math.abs(face.left + face.right - view.left - view.right) < 3) return
      await new Promise(requestAnimationFrame)
    }
    throw new Error(`${el.getAttribute("data-value")} 没有居中`)
  })
}

export default {
  name: "焦点画廊",
  // 通用等待会等所有有限动画结束，滚动时间轴没有固定终点。每步从静态文档进入对应示例。
  path: "/md/components/focus-gallery.md",
  viewports: ["desktop", "mobile"],
  steps: [
    {
      name: "前后按钮、Home / End 与边界焦点",
      async run({ page, press, assert }) {
        const gallery = await open(page)
        const previous = gallery.getByRole("button", { name: "上一项" })
        const next = gallery.getByRole("button", { name: "下一项" })
        await previous.click()
        await centered(gallery, "日蚀")
        await next.click()
        await centered(gallery, "折叠空间")
        await gallery.focus()
        await press("Home")
        await centered(gallery, "引力场")
        assert(await previous.isDisabled(), "首项仍可后退")
        await press("End")
        await centered(gallery, "经纬")
        assert(await next.isDisabled(), "末项仍可前进")
        await previous.click()
        await centered(gallery, "星轨")
        await next.focus()
        await press("Enter")
        await centered(gallery, "经纬")
        assert(
          await next.evaluate((el) => el === document.activeElement),
          "到达末项后按钮失焦",
        )
      },
    },
    {
      name: "连按三次方向键走三项，只播报终点",
      viewport: "desktop",
      async run({ page, press, assert }) {
        const gallery = await open(page)
        await gallery.focus()
        const live = gallery.locator('[aria-live="polite"]')
        await live.evaluate((el) => {
          new MutationObserver(
            () =>
              (el.dataset.count = String(Number(el.dataset.count ?? 0) + 1)),
          ).observe(el, { subtree: true, childList: true, characterData: true })
        })
        for (let i = 0; i < 3; i++) await press("ArrowRight")
        await centered(gallery, "星轨")
        await page.waitForTimeout(280)
        assert(
          (await live.innerText()).includes("星轨") &&
            (await live.getAttribute("data-count")) === "1",
          "连续切换应只播报一次星轨",
        )
      },
    },
    {
      name: "翻转与堆叠侧面不透底，淡化薄罩继承圆角",
      viewport: "desktop",
      async run({ page, assert }) {
        for (const example of ["", "-stack"]) {
          const gallery = await open(page, example)
          const ok = await gallery.locator(`${active} + div`).evaluate((el) => {
            const face = el.firstElementChild!
            const veil = getComputedStyle(face.firstElementChild!, "::after")
            return (
              getComputedStyle(face).opacity === "1" &&
              veil.content !== "none" &&
              Number(veil.opacity) > 0 &&
              veil.backgroundColor ===
                getComputedStyle(document.body).backgroundColor &&
              veil.borderRadius !== "0px" &&
              veil.borderRadius === getComputedStyle(el).borderRadius
            )
          })
          assert(ok, `${example || "flow"} 侧面透明或薄罩缺失、圆角不一致`)
        }
      },
    },
    {
      name: "拖拽吸附后的第一次横向滚轮不会回弹",
      viewport: "desktop",
      async run({ page, box, assert }) {
        const gallery = await open(page)
        const area = await box(gallery.locator(active))
        const x = area.x + area.width * 0.8,
          y = area.y + area.height / 2
        await page.mouse.move(x, y)
        await page.mouse.down()
        await page.mouse.move(x - area.width * 0.72, y, { steps: 10 })
        await page.waitForTimeout(110)
        await page.mouse.up()
        await gallery.locator(`${viewport}:not([data-dragging])`).waitFor()
        await centered(gallery, "沙丘")
        await page.mouse.wheel(area.width * 0.7, 0)
        await page.waitForTimeout(650)
        assert(
          (await gallery.locator(active).getAttribute("data-value")) === "涟漪",
          "第一次横向滚轮被拉回原位",
        )
        await centered(gallery, "涟漪")
      },
    },
    {
      name: "点侧边项居中，纵向滚轮滚动页面",
      viewport: "desktop",
      async run({ page, box, assert }) {
        const gallery = await open(page)
        const side = await box(gallery.locator(`${active} + div > div`))
        await page.mouse.click(
          side.x + side.width / 2,
          side.y + side.height / 2,
        )
        await centered(gallery, "沙丘")
        await page.evaluate(() => (document.body.style.paddingBottom = "100vh"))
        await gallery.locator(active).hover()
        await page.mouse.wheel(0, 260)
        await page.waitForTimeout(350)
        assert(
          await page.evaluate(() => window.scrollY > 0),
          "竖向滚轮被画廊拦截",
        )
        await centered(gallery, "沙丘")
      },
    },
    {
      name: "减少动态效果时取消翻转并立即切换",
      viewport: "desktop",
      async run({ page, assert }) {
        await page.emulateMedia({ reducedMotion: "reduce" })
        try {
          const gallery = await open(page)
          await gallery.press("End")
          assert(
            (await gallery.locator(active).getAttribute("data-value")) ===
              "经纬",
            "切换没有立即到位",
          )
          assert(
            await gallery
              .locator("[data-value=星轨] > div")
              .evaluate(
                (el) => !getComputedStyle(el).transform.startsWith("matrix3d"),
              ),
            "仍然有三维翻转",
          )
        } finally {
          await page.emulateMedia({ reducedMotion: "no-preference" })
        }
      },
    },
    {
      name: "调整面板切换到脚本兜底，同页实例独立",
      viewport: "desktop",
      async run({ page, assert }) {
        await page.goto(new URL("/components/focus-gallery/", page.url()).href)
        const gallery = page.getByRole("region", { name: "线条习作" })
        await gallery.locator(`${viewport}[data-ready]`).waitFor()
        await page.getByRole("button", { name: "调整面板" }).first().click()
        await page.getByRole("switch", { name: "强制使用脚本兜底" }).click()
        await gallery.locator(`${viewport}:not([data-native])`).waitFor()
        await gallery.press("ArrowLeft")
        await centered(gallery, "日蚀")
        assert(
          await gallery
            .locator(`${active} + div > div`)
            .evaluate((el) =>
              getComputedStyle(el).transform.startsWith("matrix3d"),
            ),
          "脚本没有翻转相邻项",
        )
        await centered(page.getByRole("region", { name: "版画收藏" }), "回廊")
      },
    },
    {
      name: "作品链接与收藏可点，拖动不会误触",
      viewport: "desktop",
      async run({ page, box, assert }) {
        const gallery = await open(page, "-scale")
        const item = gallery.locator(active)
        const heart = item.getByRole("button")
        await heart.click()
        assert(
          (await heart.getAttribute("aria-pressed")) === "true",
          "收藏按钮无效",
        )
        for (const control of [heart, item.getByRole("link")]) {
          const { x, y, width, height } = await box(control)
          await page.mouse.move(x + width / 2, y + height / 2)
          await page.mouse.down()
          await page.mouse.move(x + width / 2 - 12, y + height / 2, {
            steps: 5,
          })
          await page.waitForTimeout(100)
          await page.mouse.up()
          await page.waitForTimeout(280)
        }
        assert(
          !page.url().includes("#") &&
            (await heart.getAttribute("aria-pressed")) === "true",
          "拖动时误触链接或收藏",
        )
        await item.getByRole("link").click()
        assert(page.url().endsWith("#print-description"), "作品链接无效")
      },
    },
    {
      name: "手机横滑后吸附到新项",
      viewport: "mobile",
      async run({ page, box, assert }) {
        const gallery = await open(page)
        const view = await box(gallery.locator(viewport))
        const cdp = await page.context().newCDPSession(page)
        for (let i = 0; i <= 12; i++) {
          await cdp.send("Input.dispatchTouchEvent", {
            type: i ? "touchMove" : "touchStart",
            touchPoints: [
              {
                x: view.x + view.width * (0.8 - i * 0.05),
                y: view.y + view.height / 2,
              },
            ],
          })
          await page.waitForTimeout(25)
        }
        await page.waitForTimeout(160)
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        })
        await cdp.detach()
        await page.waitForTimeout(650)
        assert(
          await gallery
            .locator(viewport)
            .evaluate(
              (el) =>
                el.scrollLeft >
                4.5 * el.children[0]!.getBoundingClientRect().width,
            ),
          "触屏没有横滑",
        )
        await centered(gallery, "沙丘")
      },
    },
  ],
} satisfies Scenario
