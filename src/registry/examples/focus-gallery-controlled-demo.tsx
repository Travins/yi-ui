"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import {
  FocusGallery,
  FocusGalleryItem,
} from "@/registry/ui/focus-gallery/focus-gallery"
import { covers, works } from "./focus-gallery-demo"

const selection = works.slice(0, 5)

export default function FocusGalleryControlledDemo() {
  const [value, setValue] = React.useState<string>(selection[2]![0])
  return (
    <div className="w-full min-w-0">
      <FocusGallery
        value={value}
        onValueChange={setValue}
        labels={{ gallery: "精选作品" }}
        settings={{ width: 240, ratio: 1, scale: 0.85, opacity: 0.8 }}
      >
        {selection.map(([title], index) => (
          <FocusGalleryItem
            key={title}
            value={title}
            aria-label={title}
            className="rounded-xl"
          >
            {covers[index]}
          </FocusGalleryItem>
        ))}
      </FocusGallery>
      <div className="flex flex-wrap justify-center gap-1">
        {selection.map(([title]) => (
          <Button
            key={title}
            size="sm"
            variant={title === value ? "secondary" : "ghost"}
            aria-pressed={title === value}
            onClick={() => setValue(title)}
          >
            {title}
          </Button>
        ))}
      </div>
    </div>
  )
}
