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

export { bindDrag, releaseTarget }
