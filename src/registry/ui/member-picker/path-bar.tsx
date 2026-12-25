import type * as React from "react"
import { ChevronRight } from "lucide-react"

import type { MemberPickerLabels } from "./config"
import type { MemberPickerDepartment } from "./types"

/** 面包屑。`single` 时从公司开始，否则最前面多一级「全部」。 */
function PathBar({
  ref,
  trail,
  single,
  labels,
  onLeave,
}: {
  ref?: React.Ref<HTMLOListElement>
  trail: MemberPickerDepartment[]
  single: boolean
  labels: MemberPickerLabels
  /** 回到第几级，0 是最外层 */
  onLeave: (depth: number) => void
}) {
  const items = single && trail.length ? trail : [null, ...trail]
  return (
    <nav
      data-slot="member-picker-nav"
      aria-label={labels.path}
      className="min-w-0 flex-1"
    >
      <ol
        ref={ref}
        data-slot="member-picker-path"
        className="-mx-1.5 flex [scrollbar-width:none] items-center overflow-x-auto"
      >
        {items.map((node, i) => {
          const name = node?.name ?? labels.root
          return (
            <li key={node?.id ?? ""} className="flex shrink-0 items-center">
              {i > 0 && <ChevronRight aria-hidden="true" className="size-3" />}
              {i === items.length - 1 ? (
                <span
                  aria-current="location"
                  className="px-1.5 font-medium text-foreground"
                >
                  {name}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onLeave(node ? trail.indexOf(node) + 1 : 0)}
                  className="h-7 rounded-md px-1.5 outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset pointer-coarse:h-9"
                >
                  {name}
                </button>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export { PathBar }
