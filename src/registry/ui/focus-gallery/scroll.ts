import { bindDrag, releaseTarget } from "./drag"
import { frameDelay } from "./styles"

/** 弹性滚动可能短暂越过首尾，不能提交越界索引。 */
function nearestIndex(position: number, count: number) {
  return Math.max(0, Math.min(count - 1, Math.round(position)))
}

/** 原生吸附轨道固定为等宽。仅测量吸附区域，不读变形后的外接矩形来计算进度。 */
function bindGallery(
  root: HTMLElement,
  initial: string,
  change: (value: string) => void,
  forceScript: boolean,
) {
  const region = root.parentElement!
  const controller = new AbortController()
  const { signal } = controller
  const items = Array.from(
    root.querySelectorAll<HTMLElement>(
      ':scope > [data-slot="focus-gallery-item"]',
    ),
  )
  const contents = items.map((item) =>
    item.querySelector<HTMLElement>('[data-slot="focus-gallery-content"]')!,
  )
  const values = items.map((item) => item.dataset.value!)
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
  const native =
    !forceScript &&
    CSS.supports("animation-timeline: view(x)") &&
    CSS.supports("view-timeline-inset: 1px")
  let index = Math.max(0, values.indexOf(initial))
  let target: number | undefined
  // 平滑滚动尚未到达的终点。连按方向键时从这里继续数，不会被吞掉。
  let heading: number | undefined
  let width = 0
  let viewport = 0
  let frame = 0

  const switching = root.hasAttribute("data-native") && !native
  if (native)
    for (const item of items) item.style.removeProperty("animation-delay")
  root.toggleAttribute("data-native", native)
  // 时间轴切换会保留原有进度。暂停动画归零后，负延迟才能精确表示项距。
  if (switching) {
    for (const item of items) {
      for (const animation of item.getAnimations({ subtree: true })) {
        if (
          animation instanceof CSSAnimation &&
          animation.animationName.startsWith("fg-")
        )
          animation.currentTime = 0
      }
    }
  }
  root.toggleAttribute("data-ready", true)

  // 只有中心和露出的相邻项允许 Tab 进入。更远的叠层仍可用鼠标点选。
  function updateFocus() {
    const bounds = root.getBoundingClientRect()
    const adjacent = [index - 1, index + 1].filter((i) => {
      const rect = items[i]?.firstElementChild?.getBoundingClientRect()
      return rect && rect.left < bounds.right && rect.right > bounds.left
    })
    contents.forEach((content, i) => {
      const inert = i !== index && !adjacent.includes(i)
      if (inert && content.contains(document.activeElement))
        region.focus({ preventScroll: true })
      content.inert = inert
    })
  }
  function sync() {
    if (!width || !root.clientWidth) return
    const position = root.scrollLeft / width
    if (!native)
      items.forEach((item, i) => {
        item.style.animationDelay = frameDelay(i - position)
      })
    const next = nearestIndex(position, items.length)
    if (target !== undefined && Math.abs(target * width - root.scrollLeft) <= 1)
      target = undefined
    if (next === index || target !== undefined) return
    // CSS 改宽时浏览器可能先重吸附、后派发尺寸通知，不能用旧宽度提交新索引。
    if (resize()) return
    index = next
    updateFocus()
    change(values[index]!)
  }
  function stop() {
    cancelAnimationFrame(frame)
    delete root.dataset.dragging
    target = heading = undefined
  }
  function move(next: number, instant = false) {
    if (!items[next] || !width) return
    stop()
    heading = next
    root.scrollTo({
      left: next * width,
      behavior: instant || reduced.matches ? "instant" : "smooth",
    })
    sync()
  }
  function resize() {
    // 祖先的 transform 会缩放外接矩形，但 scrollLeft 仍按布局像素计。
    const size =
      items[0] && root.clientWidth
        ? parseFloat(getComputedStyle(items[0]).width)
        : 0
    if (size === width && viewport === root.clientWidth) return false
    width = size
    viewport = root.clientWidth
    if (size) {
      move(index, true)
      updateFocus()
    }
    return true
  }

  // 拖动期间暂停吸附。将松手速度投影到最近的整项，再减速到该点。
  // 减速停在终点前 1px，恢复吸附后由 move 补齐：原地恢复吸附时浏览器不会登记新的
  // 吸附点，随后的第一次滚轮会被拉回来。
  bindDrag(root, signal, (speed) => {
    if (!width) return
    const start = root.scrollLeft
    const next = releaseTarget(
      start / width,
      reduced.matches ? 0 : speed,
      width,
      items.length,
    )
    const end = next * width + (next ? -1 : 1)
    const duration = reduced.matches
      ? 0
      : Math.min(420, 150 + (Math.abs(end - start) / width) * 130)
    const time = performance.now()
    function coast(now: number) {
      const t = duration ? Math.min(1, Math.max(0, (now - time) / duration)) : 1
      root.scrollLeft = end + (start - end) * (1 - t) ** 3
      sync()
      if (t < 1) frame = requestAnimationFrame(coast)
      else move(next, true)
    }
    coast(time)
  })
  function itemIndex(event: Event) {
    const item = (event.target as Element).closest<HTMLElement>(
      '[data-slot="focus-gallery-item"]',
    )
    return item ? items.indexOf(item) : -1
  }
  root.addEventListener("pointerdown", stop, { signal })
  root.addEventListener(
    "wheel",
    (event) => {
      if (event.deltaX) stop()
    },
    { signal, passive: true },
  )
  root.addEventListener(
    "click",
    (event) => {
      const next = itemIndex(event)
      if (next < 0 || next === index) return
      event.preventDefault()
      event.stopPropagation()
      move(next)
    },
    { signal, capture: true },
  )
  root.addEventListener(
    "focusin",
    (event) => {
      const next = itemIndex(event)
      if (next >= 0 && next !== index) move(next, true)
    },
    { signal },
  )
  region.addEventListener(
    "keydown",
    (event) => {
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        (event.target as HTMLElement).closest(
          'input,textarea,select,[contenteditable],[role="slider"]',
        )
      )
        return
      const from = heading ?? target ?? index
      const next = new Map([
        ["Home", 0],
        ["End", items.length - 1],
        ["ArrowLeft", from - 1],
        ["ArrowRight", from + 1],
      ]).get(event.key)
      if (next === undefined) return
      event.preventDefault()
      if (root.contains(event.target as Node))
        region.focus({ preventScroll: true })
      move(next)
    },
    { signal },
  )
  root.addEventListener("scroll", sync, { signal, passive: true })
  root.addEventListener(
    "scrollend",
    () => {
      heading = undefined
      updateFocus()
    },
    { signal },
  )
  // 视口变化时，浏览器可能先按新宽度重吸附，再通知 ResizeObserver。
  window.addEventListener(
    "resize",
    () => {
      resize()
      if (!root.scrollLeft && index > 0) move(index, true)
    },
    { signal },
  )
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(root)
  if (items[0]) observer.observe(items[0])

  return {
    move,
    step(direction: -1 | 1) {
      move((heading ?? target ?? index) + direction)
    },
    /** 外部换值时只同步画面，略过途中经过的选项。 */
    select(value: string) {
      const next = values.indexOf(value)
      if (next < 0 || next === index) return
      stop()
      index = next
      if (!width) return
      target = next
      root.scrollTo({
        left: next * width,
        behavior: reduced.matches ? "instant" : "smooth",
      })
      sync()
      updateFocus()
    },
    destroy() {
      stop()
      controller.abort()
      observer.disconnect()
    },
  }
}

export { bindGallery, nearestIndex }
