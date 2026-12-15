"use client"

import * as React from "react"
import Image from "next/image"

import {
  FocusGallery,
  FocusGalleryControls,
  FocusGalleryItem,
} from "@/registry/ui/focus-gallery/focus-gallery"

const sketches = [
  ["拆解「易」字", "intent.jpg"],
  ["用铅笔试画四种「日」", "hand-sheet.jpg"],
  ["从旧标志减到六根斜杠", "evolution.jpg"],
  ["调整上杠的厚度和位置", "variants.png"],
  ["沿辅助线手工制图", "construction-sketch.jpg"],
  ["核对斜率和间距", "construction.png"],
  ["缩小到 16 像素", "sizes.png"],
  ["把斜杠挤出成立体", "isometric-sketch.jpg"],
] as const

export default function FocusGalleryAutoplayDemo() {
  const [title, setTitle] = React.useState<string>(sketches[0][0])
  return (
    <FocusGallery
      loop
      autoplay={3000}
      onValueChange={setTitle}
      labels={{ gallery: "「易」字标志设计手稿" }}
      settings={{ width: 360, ratio: 1.25 }}
    >
      {sketches.map(([caption, file]) => (
        <FocusGalleryItem
          key={file}
          value={caption}
          aria-label={caption}
          className="rounded-xl"
        >
          <Image
            src={`/images/blog/logo-design/${file}`}
            alt={caption}
            fill
            loading={file === sketches[0][1] ? "eager" : "lazy"}
            sizes="540px"
            className="rounded-xl bg-card object-cover shadow-md ring-1 ring-edge"
          />
        </FocusGalleryItem>
      ))}
      <FocusGalleryControls>
        <p className="mb-3 text-sm font-medium">{title}</p>
      </FocusGalleryControls>
    </FocusGallery>
  )
}
