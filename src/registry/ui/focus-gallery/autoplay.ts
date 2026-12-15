/** 只在停稳或解除暂停时排一次，下一项的滚动会重新触发停稳检查。 */
function bindAutoplay(
  root: HTMLElement,
  signal: AbortSignal,
  reduced: MediaQueryList,
  delay: number,
  canAdvance: () => boolean,
  advance: () => void,
) {
  const region = root.parentElement!
  const live = region.querySelector<HTMLElement>(
    ':scope > [data-slot="focus-gallery-announcement"]',
  )!
  let timer = 0
  let paused = false
  let hovered = region.matches(":hover") && matchMedia("(hover: hover)").matches
  let pressed = false
  let visible = false
  let resumed: Element | null = null

  function cancel() {
    window.clearTimeout(timer)
  }
  // 鼠标点过按钮或拖过卡片，焦点也会留在画廊里，只有键盘焦点才需要停下。
  function focused() {
    const active = document.activeElement
    return (
      region.contains(active) &&
      active !== resumed &&
      active!.matches(":focus-visible")
    )
  }
  function schedule() {
    cancel()
    if (
      signal.aborted ||
      paused ||
      hovered ||
      pressed ||
      reduced.matches ||
      document.hidden ||
      !visible ||
      !canAdvance() ||
      focused()
    )
      return
    timer = window.setTimeout(() => {
      if (!canAdvance() || focused()) return
      live.ariaLive = "off"
      advance()
    }, delay)
  }
  function manual() {
    live.ariaLive = "polite"
  }
  function hover(event: PointerEvent) {
    if (event.pointerType !== "mouse") return
    hovered = event.type === "pointerenter"
    schedule()
  }
  function release() {
    if (!pressed) return
    pressed = false
    schedule()
  }
  const passive = { signal, passive: true }
  region.addEventListener("pointerenter", hover, passive)
  region.addEventListener("pointerleave", hover, passive)
  region.addEventListener(
    "pointerdown",
    () => {
      pressed = true
      manual()
      cancel()
    },
    passive,
  )
  window.addEventListener("pointerup", release, passive)
  window.addEventListener("pointercancel", release, passive)
  region.addEventListener("keydown", manual, { signal })
  region.addEventListener("click", manual, { signal })
  region.addEventListener("wheel", manual, passive)
  region.addEventListener("focusin", schedule, { signal })
  region.addEventListener(
    "focusout",
    () => {
      resumed = null
      schedule()
    },
    { signal },
  )
  reduced.addEventListener("change", schedule, { signal })

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry!.isIntersecting
    schedule()
  })
  function visibility() {
    if (document.hidden) pressed = false
    visible = false
    cancel()
    observer.disconnect()
    if (!document.hidden) observer.observe(root)
  }
  visibility()
  document.addEventListener("visibilitychange", visibility, { signal })
  signal.addEventListener("abort", () => {
    cancel()
    observer.disconnect()
    manual()
  })

  return {
    schedule,
    manual,
    setPaused(next: boolean) {
      if (paused === next) return
      paused = next
      // 主动恢复后允许焦点留在播放按钮上，移开再回来仍会暂停。
      resumed = paused
        ? null
        : region.querySelector('[data-slot="focus-gallery-autoplay"]:focus')
      schedule()
    },
  }
}

export { bindAutoplay }
