"use client"

import {
  FocusGallery,
  FocusGalleryItem,
  FocusGalleryControls,
} from "@/registry/ui/focus-gallery/focus-gallery"
import { covers } from "./focus-gallery-demo"

const pages = [
  ["驻留计划", "寻找下一处创作空间"],
  ["海报工坊", "一张纸的七种可能"],
  ["展览日历", "周末看展指南"],
  ["设计年鉴", "把这一年装订成册"],
  ["印刷商店", "限量版画上新"],
  ["影像档案", "漫步在城市的边缘"],
  ["开放日", "来工作室坐坐"],
] as const

export default function FocusGalleryStackDemo() {
  return (
    <FocusGallery
      variant="stack"
      defaultValue="设计年鉴"
      labels={{ gallery: "页面模板" }}
    >
      {pages.map(([name, title], index) => (
        <FocusGalleryItem
          key={name}
          value={name}
          aria-label={name}
          className="rounded-xl"
        >
          <div className="@container flex size-full flex-col overflow-hidden rounded-xl bg-card shadow-md ring-1 ring-edge">
            <div className="flex items-center gap-[1.5cqw] bg-muted px-[4cqw] py-[3cqw]">
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  className="size-[2cqw] rounded-full bg-muted-foreground/40"
                />
              ))}
            </div>
            <div className="flex items-center justify-between p-[5cqw] text-[4cqw]">
              <strong>{name}</strong>
              <span className="text-muted-foreground">目录　关于</span>
            </div>
            <div className="flex min-h-0 flex-1 items-center gap-[4cqw] px-[5cqw] pb-[6cqw]">
              <div className="w-[36cqw]">
                <p className="text-[7.5cqw] leading-tight font-semibold text-balance">
                  {title}
                </p>
                <span className="mt-[5cqw] inline-block rounded-full bg-primary px-[3cqw] py-[1cqw] text-[3cqw] text-primary-foreground">
                  了解更多 ↗
                </span>
              </div>
              <div className="min-h-0 flex-1 self-stretch">
                {covers[index + 1]}
              </div>
            </div>
          </div>
        </FocusGalleryItem>
      ))}
      <FocusGalleryControls />
    </FocusGallery>
  )
}
