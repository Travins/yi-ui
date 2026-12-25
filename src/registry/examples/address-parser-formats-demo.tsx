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
    value: "labels",
    label: "带标签的多行文字",
    text: "收货人：苏敏\n手机号码：139 1234 5678\n所在地区：江苏省 南京市 鼓楼区\n详细地址：中山北路 2 号 5 楼",
  },
  {
    value: "compact",
    label: "没有分隔符",
    text: "江苏昆山花桥镇兆丰路18号3幢吴桐13800138000",
  },
  {
    value: "same",
    label: "有同名地区",
    text: "程诺 13800138000 朝阳区建国路88号",
  },
  {
    value: "virtual",
    label: "隐私号码",
    text: "陈先生[8821] 18412345678-8821 上海市浦东新区张江路88号[8821]",
  },
  {
    value: "partial",
    label: "没写区县和收件人",
    text: "0571-88886666转802 杭州市文三路90号",
  },
]

/** 换一段文字，看各种写法的识别结果。 */
export default function AddressParserFormatsDemo() {
  const [sample, setSample] = React.useState(SAMPLES[0]!)
  const [address, setAddress] = React.useState<ParsedAddress | null>(null)
  const rows = address && [
    ["收件人", address.name],
    [
      "电话",
      address.extension
        ? `${address.phone} 转 ${address.extension}`
        : address.phone,
    ],
    ["地区", address.region.map((region) => region.name).join(" / ")],
    ["代码", address.region.at(-1)?.code],
    ["详细地址", address.detail],
  ]
  return (
    <section
      data-slot="address-parser-formats-demo"
      className="grid w-full max-w-md gap-3 rounded-xl border border-edge bg-background p-4 shadow-xs"
    >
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
        regions={loadRegions}
        defaultValue={sample.text}
        onParse={setAddress}
      />
      {rows && (
        <dl className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-y-1.5 text-sm">
          {rows.map(([label, value]) => (
            <React.Fragment key={label}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="wrap-break-word">
                {value || <span className="text-muted-foreground">没有</span>}
              </dd>
            </React.Fragment>
          ))}
        </dl>
      )}
    </section>
  )
}
