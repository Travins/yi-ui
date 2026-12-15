"use client"

import * as React from "react"
import { cva } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { useControllableState } from "@/registry/hooks/use-controllable-state"
import {
  DEFAULT_LABELS,
  autoplayDelay,
  loopBuffer,
  shortest,
  wrap,
  focusGalleryDefaults,
  type FocusGalleryLabels,
  type FocusGallerySettings,
  type FocusGalleryVariant,
} from "./config"
import {
  GalleryContext,
  PlaybackButton,
  useGallery,
  FocusGalleryControls,
  FocusGalleryTuningContext,
  type FocusGalleryReport,
  type FocusGalleryTuning,
} from "./controls"
import { bindGallery } from "./scroll"
import { galleryStyles } from "./styles"

type FocusGalleryProps = Omit<React.ComponentProps<"div">, "defaultValue"> & {
  /** 当前项的标识。 */
  value?: string
  /** 初始项的标识，默认选中第一项。 */
  defaultValue?: string
  /** 距中心最近的项改变或受控自动播放请求下一项时触发。 */
  onValueChange?: (value: string) => void
  /**
   * 首尾循环，至少需要 5 项。
   * @default false
   */
  loop?: boolean
  /**
   * 停稳后自动前进。true 等待 4000 毫秒，也可传入正数指定毫秒数。
   * @default false
   */
  autoplay?: boolean | number
  /**
   * 两侧项的排列方式。
   * @default "flow"
   */
  variant?: FocusGalleryVariant
  /** 覆盖当前外观的默认参数。width、depth 用像素，ratio 为宽高比，angle 用度，first、gap 为项宽倍数，scale、opacity 为侧边缩放和浓度。 */
  settings?: FocusGallerySettings
  /** 区域、角色、导航和播放按钮、项序号的文案。 */
  labels?: Partial<FocusGalleryLabels>
}

type FocusGalleryItemProps = React.ComponentProps<"div"> & {
  /** 画廊内唯一的标识。 */
  value: string
  /** 仅在翻转外观下显示的静态镜像，可复用封面或另传缩略图。 */
  reflection?: React.ReactNode
}

const focusGalleryVariants = cva(
  "@container relative isolate w-full min-w-0 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
  {
    variants: {
      variant: {
        flow: "[--fg-effect:fg-flow]",
        scale: "[--fg-effect:fg-scale]",
        stack: "[--fg-effect:fg-stack]",
      },
    },
    defaultVariants: { variant: "flow" },
  },
)

/** 横向滚动时让最靠近中心的一项正对视口。子项按直接子级的顺序排列。 */
function FocusGallery({
  value,
  defaultValue,
  onValueChange,
  loop = false,
  autoplay = false,
  variant: original = "flow",
  settings,
  labels,
  children,
  className,
  ...props
}: FocusGalleryProps) {
  const tuning = React.useContext(FocusGalleryTuningContext)
  const { onReport, forceScript = false } = tuning
  const variant = tuning.variant ?? original
  const viewport = React.useRef<HTMLDivElement>(null)
  const gallery = React.useRef<ReturnType<typeof bindGallery> | null>(null)
  const parts = React.Children.toArray(children)
  const controls = parts.filter(
    (child) =>
      React.isValidElement(child) && child.type === FocusGalleryControls,
  )
  const items = parts.filter(
    (child): child is React.ReactElement<FocusGalleryItemProps> =>
      React.isValidElement(child) && child.type === FocusGalleryItem,
  )
  const values = items.map((child) => child.props.value)
  const buffer = loop ? loopBuffer(variant, items.length) : 0
  const middle = Math.floor(items.length / 2)
  const delay = items.length > 1 ? autoplayDelay(autoplay) : 0
  const controlled = value !== undefined
  const [paused, setPaused] = React.useState(false)
  const playback = delay ? (
    <PlaybackButton paused={paused} onClick={() => setPaused(!paused)} />
  ) : null
  const hasReflection = items.some((child) => !!child.props.reflection)
  const reflection =
    variant === "flow" && hasReflection && tuning.reflection !== false
  React.useEffect(() => {
    onReport?.({
      variant: original,
      settings: { ...focusGalleryDefaults[original], ...settings },
      reflection: original === "flow" && hasReflection,
    })
  }, [original, settings, hasReflection, onReport])

  const [selected, setSelected] = useControllableState({
    prop: value,
    defaultProp: defaultValue ?? values[0] ?? "",
    onChange: onValueChange,
  })
  const index = Math.max(0, values.indexOf(selected))
  // 首屏定位变量只供水合前使用，滚动时更新它们会让所有后代重复计算样式。
  const [start] = React.useState(index)
  const current = values[index] ?? ""
  const text = { ...DEFAULT_LABELS, ...labels }
  const announcement =
    items[index]?.props["aria-label"] ??
    (values.length ? text.item(index + 1, values.length) : "")
  const [message, setMessage] = React.useState(announcement)
  React.useEffect(() => {
    const node = viewport.current!
    let timer: number
    function schedule() {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setMessage(announcement), 180)
    }
    schedule()
    node.addEventListener("scroll", schedule, { passive: true })
    return () => {
      node.removeEventListener("scroll", schedule)
      window.clearTimeout(timer)
    }
  }, [announcement])

  const order = JSON.stringify(values)
  const latest = React.useRef(current)
  React.useLayoutEffect(() => {
    latest.current = current
  }, [current])
  React.useLayoutEffect(() => {
    const instance = bindGallery(
      viewport.current!,
      latest.current,
      setSelected,
      { forceScript, buffer, delay, controlled },
    )
    gallery.current = instance
    return instance.destroy
  }, [order, setSelected, forceScript, buffer, delay, controlled])
  React.useLayoutEffect(() => {
    gallery.current?.autoplay?.setPaused(paused)
  })
  React.useLayoutEffect(() => {
    gallery.current?.select(current)
  }, [current])

  // 堆叠时多留出一层侧边项。窄屏下保留足够的卡片操作空间。
  const breakpoint = variant === "stack" ? 660 : 480
  const params = {
    ...focusGalleryDefaults.flow,
    ...focusGalleryDefaults[variant],
    ...settings,
    ...tuning.settings,
  }
  const width = `min(var(--focus-gallery-width, min(${params.width}px, max(152px, ${(params.width * 100) / breakpoint}cqw))), 80cqw)`
  return (
    <GalleryContext.Provider
      value={{
        variant,
        values,
        index,
        buffer,
        start,
        reflection,
        labels: text,
        playback,
        go: (next) => gallery.current?.move(next),
        move: (direction) => gallery.current?.step(direction),
      }}
    >
      <div
        data-slot="focus-gallery"
        data-variant={variant}
        data-loop={buffer ? "" : undefined}
        role="region"
        aria-roledescription={text.carousel}
        aria-label={text.gallery}
        tabIndex={0}
        className={cn(focusGalleryVariants({ variant }), className)}
        {...props}
      >
        <style href="focus-gallery" precedence="default">
          {galleryStyles}
        </style>
        <div
          ref={viewport}
          data-slot="focus-gallery-viewport"
          data-variant={variant}
          tabIndex={-1}
          className={cn(
            "[container-type:inline-size] relative isolate flex w-full cursor-grab snap-x snap-mandatory [scrollbar-width:none] items-start overflow-x-auto overflow-y-hidden overscroll-x-contain py-5 outline-none select-none data-dragging:cursor-grabbing data-dragging:snap-none",
            reflection &&
              "pb-[calc(var(--fg-width)*0.2/var(--focus-gallery-ratio,var(--fg-ratio))+4px)]",
          )}
          style={
            {
              "--fg-start": buffer ? middle - buffer : start,
              ...(buffer && { "--fg-cut": buffer + 1 }),
              [buffer ? "--fg-base-width" : "--fg-width"]: width,
              "--fg-ratio": params.ratio,
              "--fg-angle": `${params.angle}deg`,
              "--fg-first": params.first,
              "--fg-gap": params.gap,
              "--fg-depth": `${params.depth}px`,
              "--fg-scale": params.scale,
              "--fg-opacity": params.opacity,
            } as React.CSSProperties
          }
        >
          <div
            data-slot="focus-gallery-track"
            data-loop={buffer ? "" : undefined}
            style={
              {
                "--fg-buffer": buffer,
                "--fg-steps": items.length - 1 - buffer * 2,
              } as React.CSSProperties
            }
          >
            {items}
          </div>
        </div>
        <span
          data-slot="focus-gallery-announcement"
          className="sr-only"
          aria-live="polite"
          aria-atomic="true"
        >
          {message}
        </span>
        {controls.length
          ? controls
          : playback && (
              <div className="flex justify-center motion-reduce:hidden">
                {playback}
              </div>
            )}
      </div>
    </GalleryContext.Provider>
  )
}

/** 吸附区域始终等宽，绘制层单独变形。内容有圆角时，把同样的圆角类写在这里，侧边淡化会跟随。 */
function FocusGalleryItem({
  value,
  reflection,
  children,
  className,
  style,
  ...props
}: FocusGalleryItemProps) {
  const {
    variant,
    values,
    index,
    buffer,
    start,
    labels,
    reflection: showReflection,
  } = useGallery()
  const logical = values.indexOf(value)
  const distance = buffer
    ? shortest(logical - index, values.length)
    : logical - index
  const middle = Math.floor(values.length / 2)
  const slot = wrap(logical - start + middle, values.length)
  return (
    <div
      data-slot="focus-gallery-item"
      role="group"
      aria-label={labels.item(logical + 1, values.length)}
      aria-current={distance === 0 || undefined}
      data-value={value}
      data-state={distance === 0 ? "active" : "idle"}
      className={cn(
        "pointer-events-none relative shrink-0 snap-center",
        className,
      )}
      style={
        {
          "--fg-initial": buffer ? slot - middle : logical - start,
          ...(buffer && { "--fg-slot": slot }),
          ...style,
        } as React.CSSProperties
      }
      {...props}
    >
      <div
        data-slot="focus-gallery-face"
        className={cn(
          "pointer-events-auto relative size-full",
          distance !== 0 && "cursor-pointer",
          Math.abs(distance) > (buffer || (variant === "stack" ? 4 : 9)) &&
            "pointer-events-none",
        )}
      >
        <div
          data-slot="focus-gallery-content"
          className={cn(
            "relative size-full",
            distance !== 0 && "pointer-events-none",
          )}
        >
          {children}
        </div>
        {showReflection && reflection && (
          <div
            data-slot="focus-gallery-reflection"
            aria-hidden="true"
            inert
            className="pointer-events-none absolute top-[calc(100%+4px)] size-full -scale-y-100 mask-t-from-0% mask-t-to-20% opacity-25"
          >
            {reflection}
          </div>
        )}
      </div>
    </div>
  )
}

export {
  FocusGallery,
  FocusGalleryItem,
  FocusGalleryControls,
  FocusGalleryTuningContext,
  focusGalleryDefaults,
  focusGalleryVariants,
}
export type {
  FocusGalleryVariant,
  FocusGallerySettings,
  FocusGalleryLabels,
  FocusGalleryReport,
  FocusGalleryTuning,
  FocusGalleryItemProps,
  FocusGalleryProps,
}
