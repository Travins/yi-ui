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
  /** position 从 1 开始。 */
  item: (position: number, count: number) => string
}

const DEFAULT_LABELS: FocusGalleryLabels = {
  gallery: "焦点画廊",
  carousel: "轮播",
  previous: "上一项",
  next: "下一项",
  item: (position, count) => `第 ${position} 项，共 ${count} 项`,
}

export { focusGalleryDefaults, DEFAULT_LABELS }
export type { FocusGalleryVariant, FocusGallerySettings, FocusGalleryLabels }
