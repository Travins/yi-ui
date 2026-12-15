"use client"

import * as React from "react"
import { Heart } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  FocusGallery,
  FocusGalleryItem,
  FocusGalleryControls,
} from "@/registry/ui/focus-gallery/focus-gallery"
import { covers, works } from "./focus-gallery-demo"

function Print({ index }: { index: number }) {
  const [liked, setLiked] = React.useState(false)
  const [title] = works[index]!
  return (
    <div className="flex size-full flex-col gap-2 rounded-xl bg-card p-2 shadow-md ring-1 ring-edge">
      <div className="min-h-0 flex-1">{covers[index]}</div>
      <div className="flex items-center justify-between px-1">
        <a
          className="rounded-sm text-sm font-medium underline underline-offset-4 focus-visible:ring-3 focus-visible:ring-ring/50"
          href="#print-description"
        >
          {title}
        </a>
        <Button
          aria-label={liked ? "取消收藏" : "收藏"}
          aria-pressed={liked}
          size="icon"
          variant="secondary"
          onClick={() => setLiked(!liked)}
        >
          <Heart className={cn(liked && "fill-current text-primary")} />
        </Button>
      </div>
    </div>
  )
}

export default function FocusGalleryScaleDemo() {
  const [value, setValue] = React.useState<string>(works[2][0])
  return (
    <FocusGallery
      variant="scale"
      defaultValue={works[2][0]}
      onValueChange={setValue}
      labels={{ gallery: "版画收藏" }}
    >
      {works.map(([title], index) => (
        <FocusGalleryItem key={title} value={title} className="rounded-xl">
          <Print index={index} />
        </FocusGalleryItem>
      ))}
      <FocusGalleryControls>
        <p
          id="print-description"
          tabIndex={-1}
          className="mb-3 scroll-mt-24 text-sm text-muted-foreground target:font-medium target:text-foreground"
        >
          {works.find(([title]) => title === value)?.[1]}
        </p>
      </FocusGalleryControls>
    </FocusGallery>
  )
}
