"use client"

import * as React from "react"

import {
  AddressParser,
  type ParsedAddress,
} from "@/registry/ui/address-parser/address-parser"
import { BarSelect } from "@/registry/ui/bar-select/bar-select"

const loadRegions = () =>
  import("@/registry/lib/china-regions").then((m) => m.chinaRegions)

const SAMPLES = [
  {
    value: "compact",
    label: "没有分隔符",
    text: "江苏昆山花桥镇兆丰路18号3幢吴桐13800138000",
  },
  {
    value: "labels",
    label: "带标签的多行文字",
    text: "收货人：苏敏\n手机号码：139 1234 5678\n所在地区：江苏省 南京市 鼓楼区\n详细地址：中山北路 2 号 5 楼",
  },
  {
    value: "same",
    label: "有同名地区",
    text: "程诺 13800138000 朝阳区建国路88号",
  },
  {
    value: "virtual",
    label: "隐私号码",
    text: "陈先生 18412345678-8821 上海市浦东新区张江路88号",
  },
  {
    value: "partial",
    label: "没写区县和收件人",
    text: "0571-88886666转802 杭州市文三路90号",
  },
]

/** 换一种写法，看原文里哪一段被认成了什么。 */
export default function AddressParserDemo() {
  const [sample, setSample] = React.useState(SAMPLES[0]!)
  const [address, setAddress] = React.useState<ParsedAddress | null>(null)
  const rows = [
    {
      label: "收件人",
      color: "bg-[color:var(--flow-violet)]",
      value: address?.name,
    },
    {
      label: "电话",
      color: "bg-[color:var(--flow-blue)]",
      value:
        address &&
        address.phone + (address.extension && ` 转 ${address.extension}`),
    },
    {
      label: "地区",
      color: "bg-[color:var(--flow-green)]",
      value: address?.region.map((region) => region.name).join(" / "),
    },
    {
      label: "详细地址",
      color: "bg-[color:var(--flow-amber)]",
      value: address?.detail,
    },
  ]
  return (
    <section
      data-slot="address-parser-demo"
      className="w-full max-w-md overflow-hidden rounded-xl border border-edge bg-background shadow-xs"
    >
      <div className="grid gap-3 p-4">
        <BarSelect
          label="写法"
          clearable={false}
          options={SAMPLES}
          value={sample.value}
          onValueChange={(value) => {
            setSample(SAMPLES.find((item) => item.value === value) ?? sample)
            setAddress(null)
          }}
        />
        <AddressParser
          key={sample.value}
          autoParse
          regions={loadRegions}
          defaultValue={sample.text}
          onParse={setAddress}
        />
      </div>
      <dl className="divide-y divide-edge border-t border-edge text-sm">
        {rows.map(({ label, color, value }) => (
          <div
            key={label}
            className="grid grid-cols-[7.5rem_minmax(0,1fr)] divide-x divide-edge"
          >
            <dt className="flex items-center gap-2 px-4 py-2 text-muted-foreground">
              <span
                aria-hidden="true"
                className={`size-2 rounded-[2px] ${color}`}
              />
              {label}
            </dt>
            <dd className="min-h-9 px-4 py-2 wrap-break-word">
              {value || <span className="text-muted-foreground">—</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
