"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import {
  DEFAULT_LABELS,
  type AddressField,
  type AddressParserLabels,
} from "./config"
import { parseAddress } from "./parse"
import type {
  AddressMatch,
  AddressParserProps,
  AddressRegion,
  ParsedAddress,
} from "./types"

/** 输入框和底色层的排版必须一致，折行才对得上 */
const TEXT =
  "col-start-1 row-start-1 min-h-20 w-full min-w-0 px-3 py-2.5 text-base leading-6 whitespace-pre-wrap wrap-break-word md:text-sm md:leading-6"

/** 没识别到的项，按表单里常见的顺序排列 */
function missingFields(address: ParsedAddress): AddressField[] {
  const missing: AddressField[] = []
  if (!address.name) missing.push("name")
  if (!address.phone) missing.push("phone")
  if (!address.region.length) missing.push("region")
  else if (address.region.at(-1)!.children?.length) missing.push("district")
  if (!address.detail) missing.push("detail")
  return missing
}

function describe(address: ParsedAddress, labels: AddressParserLabels) {
  const missing = missingFields(address)
  return labels.result(missing.map((field) => labels.fields[field]))
}

/** 各项在原文里的底色，示例里的图例用同一组颜色 */
const HIGHLIGHTS: Record<AddressMatch["field"], string> = {
  name: "bg-[color:var(--flow-violet)]/20",
  phone: "bg-[color:var(--flow-blue)]/20",
  region: "bg-[color:var(--flow-green)]/20",
  detail: "bg-[color:var(--flow-amber)]/25",
  postalCode: "bg-foreground/10",
}

/** 和输入框重叠的一层文字，只露出底色；同时把输入框撑到内容的高度 */
function Highlights({
  text,
  matches,
}: {
  text: string
  matches: AddressMatch[]
}) {
  const pieces: React.ReactNode[] = []
  let at = 0
  for (const { field, start, end } of matches) {
    pieces.push(text.slice(at, start))
    pieces.push(
      <mark
        key={start}
        data-field={field}
        className={cn(
          "rounded-xs box-decoration-clone text-transparent",
          HIGHLIGHTS[field],
        )}
      >
        {text.slice(start, end)}
      </mark>,
    )
    at = end
  }
  return (
    <div
      aria-hidden="true"
      data-slot="address-parser-highlights"
      className={cn(TEXT, "pointer-events-none text-transparent select-none")}
    >
      {pieces}
      {text.slice(at)}
      {/* 最后一个换行后面要有字，才占得住高度 */}
      {"\u200b"}
    </div>
  )
}

/** 粘贴整段地址文字，识别出收件人、电话、地区和详细地址，交给 `onParse` 填表。 */
function AddressParser({
  regions,
  onParse,
  defaultValue = "",
  autoParse = false,
  disabled,
  labels: overrides,
  className,
  ...props
}: AddressParserProps) {
  const labels = { ...DEFAULT_LABELS, ...overrides }
  const input = React.useRef<HTMLTextAreaElement>(null)
  const loaded = React.useRef<AddressRegion[]>(undefined)
  /** 只采用最后一次识别的结果 */
  const run = React.useRef(0)
  const pasted = React.useRef(false)
  const [text, setText] = React.useState(defaultValue)
  /** 标在原文上的识别结果，文字一改就作废 */
  const [matches, setMatches] = React.useState<AddressMatch[]>([])
  const [busy, setBusy] = React.useState(false)
  const [message, setMessage] = React.useState("")
  const [failed, setFailed] = React.useState(false)
  /** 有同名地区、等用户选择的结果 */
  const [choice, setChoice] = React.useState<ParsedAddress | null>(null)

  function show(next: string, error = false) {
    setMessage(next)
    setFailed(error)
  }

  function reset() {
    run.current++
    setBusy(false)
    setChoice(null)
    setMatches([])
    show("")
  }

  async function parse(source: string) {
    reset()
    if (!source.trim()) return
    const id = run.current
    let data = Array.isArray(regions) ? regions : loaded.current
    if (!data && typeof regions === "function") {
      setBusy(true)
      try {
        data = loaded.current = await regions()
      } catch {
        if (id === run.current) show(labels.loadError, true)
        return
      } finally {
        if (id === run.current) setBusy(false)
      }
      if (id !== run.current) return
    }
    const address = parseAddress(source, data ?? [])
    const { name, phone, region, regionCandidates } = address
    if (!name && !phone && !region.length && !regionCandidates.length) {
      show(labels.empty, true)
      return
    }
    setMatches(address.matches)
    if (regionCandidates.length) {
      setChoice(address)
      show(labels.candidates)
    } else show(describe(address, labels))
    onParse(address)
  }

  const parseInitial = React.useEffectEvent(() => {
    if (autoParse) void parse(defaultValue)
  })
  React.useEffect(() => {
    // 等首屏画完再识别，数据按需加载
    const timer = window.setTimeout(parseInitial)
    return () => window.clearTimeout(timer)
  }, [])

  async function paste() {
    try {
      const value = await navigator.clipboard.readText()
      if (value.trim()) {
        setText(value)
        void parse(value)
        return
      }
      input.current?.focus()
    } catch {
      show(labels.clipboardError, true)
      input.current?.focus()
    }
  }

  function choose(region: AddressRegion[]) {
    if (!choice) return
    const address = { ...choice, region, regionCandidates: [] }
    setChoice(null)
    show(describe(address, labels))
    onParse(address)
    // 选项会消失，焦点回到输入框
    input.current?.focus({ preventScroll: true })
  }

  const empty = !text.trim()
  return (
    <div
      {...props}
      data-slot="address-parser"
      data-disabled={disabled || undefined}
      className={cn(
        "w-full min-w-0 rounded-lg border border-edge bg-muted/60 transition-colors focus-within:border-foreground/25 focus-within:bg-background dark:focus-within:bg-input/30 data-disabled:opacity-50",
        className,
      )}
    >
      <div className="grid max-h-48 overflow-y-auto overscroll-contain">
        <Highlights text={text} matches={matches} />
        <textarea
          ref={input}
          data-slot="address-parser-input"
          aria-label={labels.input}
          placeholder={labels.placeholder}
          rows={1}
          spellCheck={false}
          autoComplete="off"
          disabled={disabled}
          value={text}
          className={cn(
            TEXT,
            "relative block h-full resize-none overflow-hidden bg-transparent outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed",
          )}
          onPaste={() => {
            pasted.current = true
          }}
          onChange={(event) => {
            const next = event.target.value
            setText(next)
            if (pasted.current) void parse(next)
            else reset()
            pasted.current = false
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey))
              return
            event.preventDefault()
            void parse(text)
          }}
        />
      </div>
      {choice && (
        <div
          role="group"
          aria-label={labels.candidates}
          data-slot="address-parser-candidates"
          className="flex flex-wrap gap-1.5 px-3 pb-2.5"
        >
          {choice.regionCandidates.map((path) => (
            <Button
              key={path.at(-1)!.code}
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={() => choose(path)}
            >
              {path.map((region) => region.name).join(" ")}
            </Button>
          ))}
        </div>
      )}
      <div className="flex items-center gap-2 border-t border-dashed border-edge py-2 pr-2 pl-3">
        <p
          role="status"
          data-slot="address-parser-message"
          className={cn(
            "min-w-0 flex-1 text-xs text-muted-foreground",
            failed && "text-destructive",
          )}
        >
          {message}
        </p>
        {!empty && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={() => {
              reset()
              setText("")
              input.current?.focus()
            }}
          >
            {labels.clear}
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={disabled || busy}
          aria-busy={busy || undefined}
          onClick={() => void (empty ? paste() : parse(text))}
        >
          {busy ? labels.busy : empty ? labels.paste : labels.parse}
        </Button>
      </div>
    </div>
  )
}

export { AddressParser, parseAddress }
export type { AddressParserLabels } from "./config"
export type {
  AddressMatch,
  AddressParserProps,
  AddressRegion,
  AddressRegionsSource,
  ParsedAddress,
} from "./types"
