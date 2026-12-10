import type * as React from "react"

import type { BarDateRangeLabels, BarDateRangePreset } from "./config"
import type { BarDateRangeValue, RangeLimits } from "./dates"

type BarDateRangeProps = Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "children"
> &
  RangeLimits & {
    /** 含首尾的受控区间，未选传 null。 */
    value?: BarDateRangeValue | null
    /** 非受控初值，也是表单重置的目标。 @default null */
    defaultValue?: BarDateRangeValue | null
    /** 完成选择或清空时触发。 */
    onValueChange?: (range: BarDateRangeValue | null) => void
    /** 方条内的字段名。 */
    label?: string
    /** 外部表单校验错误。 */
    error?: string
    /** 提交字段名前缀，分别追加 _from、_to。 */
    name?: string
    /** 所属表单的 id。 */
    form?: string
    /** 快捷项；空数组隐藏快捷项。 */
    presets?: readonly BarDateRangePreset[]
    /** 指定用于计算快捷项的本地日期。 */
    today?: string
    /** 允许清空。 @default false */
    clearable?: boolean
    /** 方条高度。 @default "default" */
    size?: "sm" | "default" | "lg"
    /** 强制使用底部面板，用于嵌入手机体验。 @default "auto" */
    presentation?: "auto" | "sheet"
    /** 覆盖默认中文文案、星期与格式化函数。 */
    labels?: Partial<BarDateRangeLabels>
  }

export type { BarDateRangeProps }
