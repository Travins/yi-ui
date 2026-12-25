import type * as React from "react"

import type { MemberPickerLabels } from "./config"

type MemberPickerDepartment = {
  /** 部门 ID，在所有部门中唯一 */
  id: string
  name: string
  /** 音节用空格隔开的全拼，如 "yan fa zhong xin"，用于拼音和首字母搜索 */
  pinyin?: string
  children?: MemberPickerDepartment[]
  /** 选部门时不能选中它，仍可进入下级 */
  disabled?: boolean
}

type MemberPickerMember = {
  /** 成员 ID，在所有成员中唯一 */
  id: string
  name: string
  /** 所在部门的 ID，兼任时写多个 */
  departmentIds: string[]
  /** 音节用空格隔开的全拼，如 "lin xiao"，用于拼音和首字母搜索 */
  pinyin?: string
  /** 岗位等说明，显示在姓名后面 */
  title?: string
  /** 头像地址；不传时显示姓名文字 */
  avatar?: string
  /** 额外的搜索词，如工号、英文名、手机尾号 */
  keywords?: string[]
  /** 不能勾选；已经选中的也不能移除 */
  disabled?: boolean
}

type MemberPickerData = {
  departments: MemberPickerDepartment[]
  /** 选部门时可以省略 */
  members?: MemberPickerMember[]
}

/** 通讯录数据，或第一次用到时才调用的加载函数 */
type MemberPickerSource = MemberPickerData | (() => Promise<MemberPickerData>)

type MemberPickerSelect = "member" | "department"

type MemberPickerValueProps =
  | {
      /** 是否多选 @default false */
      multiple?: false
      /** 当前值：成员或部门的 ID，多选时是数组 */
      value?: string | null
      /** 非受控时的初始值 */
      defaultValue?: string | null
      /** 选择变化时调用 */
      onValueChange?: (value: string | null) => void
      max?: undefined
    }
  | {
      multiple: true
      value?: string[]
      defaultValue?: string[]
      onValueChange?: (value: string[]) => void
      /** 最多选几个，仅多选有效 */
      max?: number
    }

type MemberPickerBaseProps = Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "onChange" | "onSelect"
> & {
  /** 部门与成员数据，也可以传返回 Promise 的加载函数 */
  data: MemberPickerSource
  /** 选成员还是选部门 @default "member" */
  select?: MemberPickerSelect
  /** ID 对应的名称，数据还没加载或成员已离职时显示 */
  fallbackNames?: Record<string, string>
  /** 覆盖默认文案 */
  labels?: Partial<MemberPickerLabels>
}

type MemberPickerPanelProps = MemberPickerBaseProps & MemberPickerValueProps

type MemberPickerProps = MemberPickerBaseProps &
  MemberPickerValueProps & {
    /** 条内标签；省略时必须提供 aria-label */
    label?: string
    /** 未选择时的占位文字 */
    placeholder?: string
    /** 高度档 @default "default" */
    size?: "sm" | "default" | "lg"
    /** 显示清除按钮 @default true */
    clearable?: boolean
    /** 错误提示 */
    error?: React.ReactNode
    /** 辅助说明 */
    description?: React.ReactNode
    /** 表单字段名，提交 ID；多选时每个 ID 一个同名字段 */
    name?: string
    /** 关联的表单 ID */
    form?: string
    /** @default false */
    disabled?: boolean
  }

export type {
  MemberPickerDepartment,
  MemberPickerMember,
  MemberPickerData,
  MemberPickerSource,
  MemberPickerSelect,
  MemberPickerPanelProps,
  MemberPickerProps,
}
