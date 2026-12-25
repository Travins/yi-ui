type AddressField = "name" | "phone" | "region" | "district" | "detail"

const FIELDS: Record<AddressField, string> = {
  name: "收件人",
  phone: "电话",
  region: "省市区",
  /** 只识别到省或市 */
  district: "区县",
  detail: "详细地址",
}

const DEFAULT_LABELS = {
  /** 输入框的名称，给读屏 */
  input: "地址文字",
  placeholder: "粘贴整段文字，自动识别收件人、电话和地址",
  paste: "粘贴并识别",
  parse: "识别",
  busy: "识别中…",
  clear: "清空",
  fields: FIELDS,
  /** `missing` 是没识别到的几项，都识别到时为空数组 */
  result: (missing: string[]) =>
    missing.length ? `没识别到${missing.join("、")}` : "识别完成，请核对",
  empty: "没有识别到地址，请检查文字",
  candidates: "有几个同名的地区，请选择",
  clipboardError: "读取不了剪贴板，请直接在框里粘贴",
  loadError: "地区数据加载失败，请重试",
}
type AddressParserLabels = typeof DEFAULT_LABELS

export { DEFAULT_LABELS }
export type { AddressField, AddressParserLabels }
