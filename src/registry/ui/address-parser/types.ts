import type * as React from "react"

import type { AddressParserLabels } from "./config"

/** 地区数据，和省市区选择用的是同一种结构 */
type AddressRegion = {
  code: string
  name: string
  children?: AddressRegion[]
}

/** 地区数据，或第一次识别时才调用的加载函数 */
type AddressRegionsSource = AddressRegion[] | (() => Promise<AddressRegion[]>)

/** 识别到的一段文字在原文里的位置，`end` 不含 */
type AddressMatch = {
  field: "name" | "phone" | "region" | "detail" | "postalCode"
  start: number
  end: number
}

type ParsedAddress = {
  /** 收件人，没识别到时为空串，下同 */
  name: string
  /** 11 位手机号，或带区号的固定电话，如 `0571-88886666` */
  phone: string
  /** 分机号，或隐私号码的转接码 */
  extension: string
  /** 6 位邮政编码 */
  postalCode: string
  /** 从省到区县的路径。只写了省市时只有前面几级；没识别到，或有几个地方同名时为空 */
  region: AddressRegion[]
  /** 没写上级、又有几个地方同名时，全部可能的路径 */
  regionCandidates: AddressRegion[][]
  /** 去掉地区后的街道、门牌号 */
  detail: string
  /** 每一段在原文里的位置，按先后排列，可以用来标出识别结果 */
  matches: AddressMatch[]
}

type AddressParserProps = Omit<
  React.ComponentProps<"div">,
  "children" | "onChange" | "defaultValue"
> & {
  /** 地区数据，或返回它的加载函数。加载函数在第一次识别时调用，成功后不再重复 */
  regions: AddressRegionsSource
  /** 识别完成，或用户在同名地区里选定一个时调用 */
  onParse: (address: ParsedAddress) => void
  /** 初始文字 @default "" */
  defaultValue?: string
  /** 挂载后立即识别 `defaultValue` @default false */
  autoParse?: boolean
  disabled?: boolean
  /** 覆盖默认文案 */
  labels?: Partial<AddressParserLabels>
}

export type {
  AddressMatch,
  AddressParserProps,
  AddressRegion,
  AddressRegionsSource,
  ParsedAddress,
}
