"use client"

import * as React from "react"
import { Search, X } from "lucide-react"

import { Button } from "@/components/ui/button"

function SearchField({
  inputRef,
  label,
  clearLabel,
  value,
  onChange,
  onDown,
  onSubmit,
}: {
  inputRef?: React.Ref<HTMLInputElement>
  label: string
  clearLabel: string
  value: string
  onChange: (value: string) => void
  /** 按下方向键，把焦点交给结果列表 */
  onDown: () => void
  onSubmit: () => void
}) {
  return (
    <div
      data-slot="member-picker-search-field"
      className="flex h-10 shrink-0 items-center gap-2 border-b border-edge px-3 focus-within:bg-muted/40 pointer-coarse:h-12"
    >
      <Search
        aria-hidden="true"
        className="size-4 shrink-0 text-muted-foreground"
      />
      <input
        ref={inputRef}
        type="search"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        data-slot="member-picker-search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          // 输入法组词时，方向键和回车是在选候选词
          if (event.nativeEvent.isComposing) return
          if (event.key === "ArrowDown") {
            event.preventDefault()
            onDown()
          } else if (event.key === "Enter") {
            // 面板可能嵌在表单里，回车不能把表单提交出去
            event.preventDefault()
            if (!value.trim()) return
            event.currentTarget.select()
            onSubmit()
          } else if (event.key === "Escape" && value) {
            // 先清空关键词，再按一次才关闭弹层
            event.stopPropagation()
            onChange("")
          }
        }}
        className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={clearLabel}
          className="-mr-1.5 text-muted-foreground"
          onClick={(event) => {
            onChange("")
            event.currentTarget.parentElement?.querySelector("input")?.focus()
          }}
        >
          <X aria-hidden="true" />
        </Button>
      )}
    </div>
  )
}

export { SearchField }
