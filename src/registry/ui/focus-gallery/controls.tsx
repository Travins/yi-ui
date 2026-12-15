"use client"

import * as React from "react"
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type {
  FocusGalleryLabels,
  FocusGallerySettings,
  FocusGalleryVariant,
} from "./config"

type FocusGalleryReport = {
  variant: FocusGalleryVariant
  settings: FocusGallerySettings
  reflection: boolean
}
type FocusGalleryTuning = Partial<FocusGalleryReport> & {
  /** 文档和验收用，强制走脚本兜底。 */
  forceScript?: boolean
  /** 回报覆盖前的示例参数。 */
  onReport?: (report: FocusGalleryReport) => void
}
const FocusGalleryTuningContext = React.createContext<FocusGalleryTuning>({})

const GalleryContext = React.createContext<{
  values: string[]
  index: number
  buffer: number
  start: number
  variant: FocusGalleryVariant
  reflection: boolean
  labels: FocusGalleryLabels
  playback: React.ReactNode
  move: (direction: -1 | 1) => void
  go: (index: number) => void
} | null>(null)

function useGallery() {
  const context = React.useContext(GalleryContext)
  if (!context) throw new Error("请把画廊项和控制器直接放在 FocusGallery 内")
  return context
}

function PlaybackButton({
  paused,
  onClick,
}: {
  paused: boolean
  onClick: () => void
}) {
  const { labels } = useGallery()
  return (
    <Button
      data-slot="focus-gallery-autoplay"
      size="icon-sm"
      variant="ghost"
      className="motion-reduce:hidden"
      aria-label={paused ? labels.play : labels.pause}
      onClick={onClick}
    >
      {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
    </Button>
  )
}

function FocusGalleryControls({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  const { values, index, buffer, labels, playback, move, go } = useGallery()
  const count = values.length
  const wide = playback && count === 9
  return (
    <div
      data-slot="focus-gallery-controls"
      className={cn("@container text-center", className)}
      {...props}
    >
      {children}
      <div className="flex flex-wrap items-center justify-center gap-1">
        {playback}
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={labels.previous}
          disabled={!buffer && index === 0}
          focusableWhenDisabled
          className="aria-disabled:opacity-40"
          onClick={() => move(-1)}
        >
          <ArrowLeft aria-hidden="true" />
        </Button>
        {count <= 9 && (
          <div
            className={cn(
              "hidden",
              wide ? "@min-[28rem]:flex" : "@min-[26rem]:flex",
            )}
          >
            {values.map((value, i) => (
              <Button
                key={value}
                size="icon-sm"
                variant="ghost"
                aria-label={labels.item(i + 1, count)}
                aria-pressed={i === index}
                onClick={() => go(i)}
              >
                <span
                  data-slot="focus-gallery-indicator"
                  aria-hidden="true"
                  className={cn(
                    "size-1.5 rounded-full bg-muted-foreground/40",
                    i === index && "w-3 bg-primary",
                  )}
                />
              </Button>
            ))}
          </div>
        )}
        <span
          data-slot="focus-gallery-page"
          className={cn(
            "min-w-16 text-sm whitespace-nowrap tabular-nums",
            count <= 9 &&
              (wide ? "@min-[28rem]:hidden" : "@min-[26rem]:hidden"),
          )}
        >
          {count ? index + 1 : 0} / {count}
        </span>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={labels.next}
          disabled={!buffer && index >= count - 1}
          focusableWhenDisabled
          className="aria-disabled:opacity-40"
          onClick={() => move(1)}
        >
          <ArrowRight aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}

export {
  GalleryContext,
  PlaybackButton,
  useGallery,
  FocusGalleryControls,
  FocusGalleryTuningContext,
}
export type { FocusGalleryReport, FocusGalleryTuning }
