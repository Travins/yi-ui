import type { BarFieldProps } from "@/registry/ui/bar-field/bar-field"

import type { BarDateLabels, BarDatePreset } from "./config"

type BarDateProps = Omit<
  BarFieldProps,
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "onChange"
  | "type"
  | "inputMode"
  | "icon"
  | "suffix"
  | "clearLabel"
  | "inputRef"
  | "readOnly"
  | "min"
  | "max"
> & {
  /** 受控日期 `YYYY-MM-DD`，未选传 `null` */
  value?: string | null
  /** 非受控初值，也是表单重置的目标 @default null */
  defaultValue?: string | null
  /** 选好、输入完或清除时调用。输入无效时传 `null` */
  onValueChange?: (date: string | null) => void
  /** 可选的最早日期，含当天 */
  min?: string
  /** 可选的最晚日期，含当天 */
  max?: string
  /** 返回 `true` 时这一天不能选，如周末和节假日 */
  disabledDate?: (date: string) => boolean
  /** 日历下方的快捷项，空数组不显示 @default 今天 */
  presets?: readonly BarDatePreset[]
  /** 打开时先显示什么。生日这类离今天很远的日期用 `"year"` @default "day" */
  startView?: "day" | "year"
  /** 指定「今天」，用于固定示例和测试 */
  today?: string
  /** 弹层形态：`auto` 在触屏或窄屏用底部面板 @default "auto" */
  presentation?: "auto" | "sheet"
  /** 覆盖默认文案 */
  labels?: Partial<BarDateLabels>
}

export type { BarDateProps }
