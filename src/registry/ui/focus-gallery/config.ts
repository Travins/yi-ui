type FocusGalleryVariant = "flow" | "scale" | "stack"

/** 间距是相邻两项中心之间的距离，以项宽为单位。 */
const focusGalleryDefaults = {
  flow: {
    width: 300,
    ratio: 1,
    angle: 54,
    first: 0.84,
    gap: 0.38,
    depth: 145,
    scale: 0.96,
    opacity: 0.94,
  },
  scale: { width: 320, ratio: 1.25, scale: 0.82, opacity: 0.72 },
  stack: {
    width: 340,
    ratio: 1.25,
    first: 0.44,
    gap: 0.24,
    scale: 0.86,
    opacity: 0.98,
  },
} satisfies Record<FocusGalleryVariant, Record<string, number>>

type FocusGallerySettings = Partial<typeof focusGalleryDefaults.flow>
type FocusGalleryLabels = {
  gallery: string
  carousel: string
  previous: string
  next: string
  play: string
  pause: string
  /** position 从 1 开始。 */
  item: (position: number, count: number) => string
}

const DEFAULT_LABELS: FocusGalleryLabels = {
  gallery: "焦点画廊",
  carousel: "轮播",
  previous: "上一项",
  next: "下一项",
  play: "开始自动播放",
  pause: "暂停自动播放",
  item: (position, count) => `第 ${position} 项，共 ${count} 项`,
}

function autoplayDelay(autoplay: boolean | number) {
  if (autoplay === true) return 4000
  return typeof autoplay === "number" &&
    Number.isFinite(autoplay) &&
    autoplay > 0
    ? Math.min(autoplay, 2147483647)
    : 0
}

function wrap(index: number, count: number) {
  return ((index % count) + count) % count
}

/** 偶数项相距半圈时，保留原来的方向。 */
function shortest(delta: number, count: number) {
  const steps = delta % count
  return Math.abs(steps) > count / 2 ? steps - Math.sign(steps) * count : steps
}

/**
 * 循环时每侧露出的项数，再远一项就完全透明，换位因此看不见。
 * 两侧共占约一半，另一半留给单次滑动的行程；不足 5 项时返回 0，不循环。
 */
function loopBuffer(variant: FocusGalleryVariant, count: number) {
  if (count < 5) return 0
  return Math.min(variant === "stack" ? 4 : 9, Math.floor(count / 4))
}

export {
  focusGalleryDefaults,
  DEFAULT_LABELS,
  autoplayDelay,
  wrap,
  shortest,
  loopBuffer,
}
export type { FocusGalleryVariant, FocusGallerySettings, FocusGalleryLabels }
