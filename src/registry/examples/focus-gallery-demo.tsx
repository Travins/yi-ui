"use client"

import * as React from "react"
import {
  FocusGallery,
  FocusGalleryItem,
  FocusGalleryControls,
} from "@/registry/ui/focus-gallery/focus-gallery"

export const works = [
  ["引力场", "远处的光点被拉向同一个圆心。", "violet"],
  ["海风", "细线穿过弯道，掀起一排浪头。", "cyan"],
  ["回廊", "一扇扇方窗沿着对角线向内旋转。", "amber"],
  ["日蚀", "两轮弧光在暗处交叠。", "rose"],
  ["折叠空间", "一叠薄片绕轴旋转，折出连续的曲面。", "blue"],
  ["沙丘", "起伏的沙脊在风里缓慢错开。", "amber"],
  ["涟漪", "水面的圆环从一角荡到另一角。", "green"],
  ["星轨", "椭圆轨道围出一颗空心的星球。", "violet"],
  ["经纬", "两组斜线从网格的缝隙里穿过。", "cyan"],
] as const

function pattern(index: number, i: number) {
  const x = i * 8 - 92
  const k = 110 - i * 4
  const r = 18 + i * 3
  const rotate = (angle: number) => `rotate(${angle})`
  const path = (d: string, transform?: string) => (
    <path d={d} transform={transform} />
  )
  switch (index) {
    case 0: {
      const dot = {
        cx: 8 + i * 0.26,
        r: 0.45 + i / 220,
        transform: rotate(i * 137.5),
      }
      return <circle {...dot} fill="currentColor" />
    }
    case 1:
      return path(
        `M-110 ${i * 4 - 20} Q-30 ${i * 7 - 240} 0 0 T110 ${i * 4 - 50}`,
      )
    case 2:
      return path(`M-${k} -${k} H${k} V${k} H-${k} Z`, rotate(i * 4))
    case 3:
      return (
        <g>
          <circle cx="-38" cy="-25" r={r} />
          <circle cx="38" cy="25" r={r} />
        </g>
      )
    case 4: {
      const transform = `translate(0 ${52 - i * 4.5}) scale(1 .48) ${rotate(i * 3.8)}`
      const sheet = { x: -67, y: -63, width: 134, height: 126, rx: 10 }
      const paper = { fill: "var(--paper)", strokeWidth: 2.5 }
      return <rect {...sheet} {...paper} transform={transform} />
    }
    case 5:
      return path(
        `M-120 ${i * 5 - 65} C-15 ${i * 3 - 190} 5 ${i * 8 + 20} 120 ${i * 5 - 65}`,
      )
    case 6:
      return <circle cx={-63 + i * 3} cy={63 - i * 3} r={6 + i * 4.5} />
    case 7:
      return <ellipse rx="87" ry="33" transform={rotate(i * 7.5)} />
    default:
      return path(`M-90 ${x} L${x} 90 M90 ${-x} L${-x} -90`)
  }
}

function Cover({ index }: { index: number }) {
  return (
    <svg
      viewBox="-100 -100 200 200"
      aria-hidden="true"
      style={
        {
          "--flow-tone": `var(--flow-${works[index]![2]},var(--primary))`,
        } as React.CSSProperties
      }
      className="size-full rounded-xl bg-(--paper) text-background shadow-md [--paper:color-mix(in_oklab,var(--flow-tone)_68%,var(--foreground))] dark:text-foreground dark:[--paper:color-mix(in_oklab,var(--flow-tone)_56%,var(--background))]"
    >
      <g fill="none" stroke="currentColor" strokeWidth={index === 5 ? 2 : 1.1}>
        {Array.from({ length: index === 0 ? 360 : 24 }, (_, i) => (
          <React.Fragment key={i}>{pattern(index, i)}</React.Fragment>
        ))}
      </g>
    </svg>
  )
}

export const covers = works.map(([key], i) => <Cover key={key} index={i} />)

export default function FocusGalleryDemo() {
  const [current, setCurrent] = React.useState<string>(works[4][0])
  return (
    <FocusGallery
      defaultValue={works[4][0]}
      onValueChange={setCurrent}
      labels={{
        gallery: "线条习作",
        item: (n, total) => `${works[n - 1]![0]}，第 ${n} 项，共 ${total} 项`,
      }}
    >
      {works.map(([title], i) => (
        <FocusGalleryItem
          key={title}
          value={title}
          className="rounded-xl"
          reflection={covers[i]}
        >
          {covers[i]}
        </FocusGalleryItem>
      ))}
      <FocusGalleryControls>
        <p className="text-lg font-semibold tracking-tight">{current}</p>
        <p className="mt-1 mb-3 text-sm text-muted-foreground">
          {works.find(([title]) => title === current)?.[1]}
        </p>
      </FocusGalleryControls>
    </FocusGallery>
  )
}
