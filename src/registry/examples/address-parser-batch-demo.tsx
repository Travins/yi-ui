"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
  parseAddress,
  type ParsedAddress,
} from "@/registry/ui/address-parser/address-parser"

const SAMPLE = `林晓 13800138000 浙江省杭州市西湖区文一西路588号
成都市武侯区天府大道北段1700号，赵一鸣，15928000000
广东东莞市长安镇振安路12号 沈一诺 13900139000
杜若 北京朝阳望京街10号`

/** 每行一个地址，直接用 `parseAddress` 批量处理。 */
export default function AddressParserBatchDemo() {
  const [text, setText] = React.useState(SAMPLE)
  const [rows, setRows] = React.useState<ParsedAddress[]>([])
  const [error, setError] = React.useState("")

  async function parse() {
    setError("")
    try {
      const { chinaRegions } = await import("@/registry/lib/china-regions")
      setRows(
        text
          .split("\n")
          .filter((line) => line.trim())
          .map((line) => parseAddress(line, chinaRegions)),
      )
    } catch {
      setError("地区数据加载失败，请重试")
    }
  }

  return (
    <section
      data-slot="address-parser-batch-demo"
      className="grid w-full max-w-lg gap-3 rounded-xl border border-edge bg-background p-4 shadow-xs"
    >
      <label htmlFor="address-batch" className="text-sm font-medium">
        批量导入，每行一个地址
      </label>
      <Textarea
        id="address-batch"
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          setRows([])
        }}
      />
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="text-xs text-muted-foreground">
          {error || (rows.length > 0 && `共 ${rows.length} 个地址`)}
        </p>
        <Button type="button" onClick={() => void parse()}>
          识别
        </Button>
      </div>
      {rows.length > 0 && (
        <ul className="divide-y divide-edge rounded-lg border border-edge">
          {rows.map((row, i) => (
            <li key={i} className="px-3 py-2 text-sm">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-medium">{row.name || "未识别"}</span>
                {row.phone ? (
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {row.phone}
                  </span>
                ) : (
                  <span className="text-xs text-destructive">缺少电话</span>
                )}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {row.region.map((region) => region.name).join(" ")} {row.detail}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
