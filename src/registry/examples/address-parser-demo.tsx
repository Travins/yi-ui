"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import {
  AddressParser,
  type ParsedAddress,
} from "@/registry/ui/address-parser/address-parser"
import { BarField } from "@/registry/ui/bar-field/bar-field"
import { RegionPicker } from "@/registry/ui/region-picker/region-picker"

const loadRegions = () =>
  import("@/registry/lib/china-regions").then((m) => m.chinaRegions)

const SAMPLE = "林晓 13800138000 浙江省杭州市西湖区文一西路588号2幢301室"
const EMPTY = { name: "", phone: "", region: null, partial: false, detail: "" }

type AddressForm = {
  name: string
  phone: string
  region: string | null
  /** 只识别到省市，还要补选区县 */
  partial: boolean
  detail: string
}

export default function AddressParserDemo() {
  const [form, setForm] = React.useState<AddressForm>(EMPTY)
  const [saved, setSaved] = React.useState(false)

  function update(next: Partial<AddressForm>) {
    setForm((current) => ({ ...current, ...next }))
    setSaved(false)
  }

  function fill(address: ParsedAddress) {
    const last = address.region.at(-1)
    update({
      // 没识别到的项保留已经填好的内容
      ...(address.name && { name: address.name }),
      ...(address.phone && {
        phone: address.extension
          ? `${address.phone}-${address.extension}`
          : address.phone,
      }),
      ...(last && { region: last.code, partial: !!last.children?.length }),
      ...(address.detail && { detail: address.detail }),
    })
  }

  return (
    <form
      data-slot="address-parser-demo"
      className="grid w-full max-w-md gap-3 rounded-xl border border-edge bg-background p-4 shadow-xs"
      onSubmit={(event) => {
        event.preventDefault()
        if (!form.partial) setSaved(true)
      }}
    >
      <h3 className="text-sm font-medium">新增收货地址</h3>
      <AddressParser
        regions={loadRegions}
        defaultValue={SAMPLE}
        onParse={fill}
      />
      <BarField
        label="收件人"
        name="name"
        autoComplete="name"
        required
        value={form.name}
        onValueChange={(name) => update({ name })}
      />
      <BarField
        label="电话"
        name="phone"
        type="tel"
        autoComplete="tel"
        required
        value={form.phone}
        onValueChange={(phone) => update({ phone })}
      />
      <RegionPicker
        label="所在地区"
        name="region"
        required
        regions={loadRegions}
        value={form.region}
        error={form.partial ? "请补选区县" : undefined}
        onValueChange={(region) => update({ region, partial: false })}
      />
      <BarField
        label="详细地址"
        name="detail"
        autoComplete="street-address"
        required
        value={form.detail}
        onValueChange={(detail) => update({ detail })}
      />
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="text-xs text-muted-foreground">
          {saved ? "地址已保存" : ""}
        </p>
        <Button type="submit">保存地址</Button>
      </div>
    </form>
  )
}
