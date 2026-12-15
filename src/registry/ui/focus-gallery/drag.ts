import { shortest, wrap } from "./config"

/** 取最近一小段的速度，限制一次甩动跨越的距离。停住再松手时只就近吸附。 */
function releaseTarget(
  position: number,
  velocity: number,
  width: number,
  count: number,
) {
  const extra = Math.max(-2, Math.min(2, (velocity * 145) / width))
  return Math.max(0, Math.min(count - 1, Math.round(position + extra)))
}

/** 只接管鼠标。触屏和触控板保留浏览器原有的方向判定和惯性。 */
function bindDrag(
  root: HTMLElement,
  signal: AbortSignal,
  release: (velocity: number) => void,
) {
  let drag:
    | {
        id: number
        start: number
        left: number
        x: number
        time: number
        speed: number
      }
    | undefined
  let moved = false

  root.addEventListener("dragstart", (event) => event.preventDefault(), {
    signal,
  })
  root.addEventListener(
    "pointerdown",
    (event) => {
      moved = false
      if (event.pointerType !== "mouse" || event.button !== 0) return
      drag = {
        id: event.pointerId,
        start: event.clientX,
        left: root.scrollLeft,
        x: event.clientX,
        time: event.timeStamp,
        speed: 0,
      }
    },
    { signal },
  )
  window.addEventListener(
    "pointermove",
    (event) => {
      if (!drag || event.pointerId !== drag.id) return
      const dx = drag.start - event.clientX
      if (!moved) {
        if (Math.abs(dx) < 5) return
        moved = true
        root.setPointerCapture(event.pointerId)
        root.dataset.dragging = ""
      }
      const dt = event.timeStamp - drag.time
      if (dt > 0) {
        const velocity = (drag.x - event.clientX) / dt
        drag.speed = dt > 80 ? velocity : 0.6 * velocity + 0.4 * drag.speed
        drag.x = event.clientX
        drag.time = event.timeStamp
      }
      root.scrollLeft = drag.left + dx
    },
    { signal },
  )
  function finish(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return
    const speed =
      event.type === "pointerup" && event.timeStamp - drag.time < 80
        ? drag.speed
        : 0
    drag = undefined
    if (moved) release(speed)
  }
  window.addEventListener("pointerup", finish, { signal })
  window.addEventListener("pointercancel", finish, { signal })
  root.addEventListener(
    "click",
    (event) => {
      if (!moved || event.detail === 0) return
      event.preventDefault()
      event.stopImmediatePropagation()
      moved = false
    },
    { signal, capture: true },
  )
}

/** scrollend 也可能来自上一次瞬时定位。再核对两帧位置，新的输入会撤销检查。 */
function watchRest(root: HTMLElement, signal: AbortSignal, settle: () => void) {
  let timer = 0
  let frame = 0
  let mouse = false
  let touches = 0
  let scrolling = false
  function cancel() {
    window.clearTimeout(timer)
    cancelAnimationFrame(frame)
  }
  function held() {
    return mouse || touches > 0 || root.hasAttribute("data-dragging")
  }
  function finish() {
    scrolling = false
    settle()
  }
  function check() {
    cancel()
    const left = root.scrollLeft
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (!held() && left === root.scrollLeft) finish()
      })
    })
  }
  function defer() {
    scrolling = true
    cancel()
    // 没有 scrollend、手势在边界或浏览器合并了滚动事件时也能收尾。
    timer = window.setTimeout(check, 200)
  }
  const passive = { signal, passive: true }
  root.addEventListener("scroll", defer, passive)
  root.addEventListener(
    "scrollend",
    () => {
      // 轨道尽头没有余量。若再等两帧，紧接着按下的鼠标会从死端起拖。
      if (
        !held() &&
        (root.scrollLeft === 0 ||
          root.scrollLeft === root.scrollWidth - root.clientWidth)
      ) {
        cancel()
        finish()
      } else check()
    },
    passive,
  )
  root.addEventListener("wheel", defer, passive)
  root.addEventListener(
    "pointerdown",
    (event) => {
      if (event.pointerType === "mouse" && event.button === 0) {
        mouse = true
        cancel()
      }
    },
    passive,
  )
  function up(event: PointerEvent) {
    if (event.pointerType === "mouse" && mouse) {
      mouse = false
      defer()
    }
  }
  window.addEventListener("pointerup", up, passive)
  window.addEventListener("pointercancel", up, passive)
  // 原生横滑开始时 pointercancel 早于松手，必须单独跟踪触点。
  function contact(event: TouchEvent) {
    touches = event.targetTouches.length
    if (touches) cancel()
    else defer()
  }
  root.addEventListener("touchstart", contact, passive)
  root.addEventListener("touchend", contact, passive)
  root.addEventListener("touchcancel", contact, passive)
  signal.addEventListener("abort", cancel)
  return { defer, held, busy: () => scrolling || held() }
}

/** origin 是 scrollLeft 为零对应的序号。目标保留整圈数，只有访问内容时才取模。 */
function createLoop(
  root: HTMLElement,
  items: HTMLElement[],
  buffer: number,
  rest: ReturnType<typeof watchRest>,
  sync: () => void,
  reduced: MediaQueryList,
) {
  const count = items.length
  const middle = Math.floor(count / 2) - buffer
  const last = count - 1 - buffer * 2
  let origin = 0
  let width = 0
  let goal: number | undefined
  let destination: number | undefined
  let external = false

  function slot(index: number) {
    return wrap(index - origin + buffer, count) - buffer
  }
  function center(at: number) {
    origin = at - middle
    items.forEach((item, i) => {
      const place = slot(i)
      item.style.order = String(place + buffer)
      item.style.scrollSnapAlign = place < 0 || place > last ? "none" : "center"
    })
    // 保持原吸附目标的元素身份不变。读写间不让出绘制机会。
    root.scrollTo({ left: middle * width, behavior: "instant" })
    sync()
  }
  function current() {
    return Math.max(0, Math.min(last, Math.round(root.scrollLeft / width)))
  }
  function stop() {
    goal = destination = undefined
    external = false
  }
  function settle() {
    if (!width || !root.clientWidth) return
    const at = current()
    if (Math.abs(root.scrollLeft - at * width) > 0.5) return
    if (destination !== undefined && at !== destination) return
    sync()
    destination = undefined
    const absolute = origin + at
    if (goal === absolute) stop()
    if (at !== middle) center(absolute)
    if (goal !== undefined) travel()
  }
  function travel() {
    if (!width || goal === undefined || rest.held()) return
    const to = Math.max(0, Math.min(last, goal - origin))
    if (destination === to) return
    destination = to
    rest.defer()
    root.scrollTo({
      left: to * width,
      behavior: reduced.matches ? "instant" : "smooth",
    })
    sync()
    if (reduced.matches) settle()
  }
  return {
    slot,
    last,
    settle,
    ready: () =>
      goal === undefined && destination === undefined && current() === middle,
    stop,
    resize(index: number, size: number) {
      // 拖动和惯性途中只更新测量值，避免尺寸通知打断当前手势。
      const moving = width && size && (rest.busy() || destination !== undefined)
      width = size
      if (moving) {
        destination = undefined
        rest.defer()
        return
      }
      stop()
      if (width) center(index)
    },
    logical() {
      return external ? undefined : wrap(origin + current(), count)
    },
    move(next: number, controlled = false) {
      const from = origin + current()
      external = controlled
      goal = from + shortest(next - wrap(from, count), count)
      travel()
    },
    step(direction: number) {
      external = false
      goal = (goal ?? origin + current()) + direction
      travel()
    },
    release(place: number) {
      destination = place
      root.scrollTo({ left: place * width, behavior: "instant" })
      sync()
      rest.defer()
    },
  }
}

export { bindDrag, releaseTarget, watchRest, createLoop }
