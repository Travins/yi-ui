import type * as React from "react"

import type {
  ApprovalAction,
  ApprovalNode,
} from "@/registry/ui/approval-flow/approval-flow"
import type { MemberPickerSource } from "@/registry/ui/member-picker/member-picker"

import type { ExpenseLabels } from "./config"

type ExpenseCategory = { value: string; label: string }

type ExpenseItem = {
  id: string
  /** 发生日期，本地 `YYYY-MM-DD` */
  date: string
  /** 费用类型，对应 `categories` 的 `value` */
  category: string
  description: string
  /** 金额，整数分 */
  amountCents: number
}

type ExpenseAttachment = {
  id: string
  name: string
  /** 字节数 */
  size: number
  /** 有地址时可以点开查看 */
  url?: string
}

/** 表单里填写的内容 */
type ExpenseDraft = {
  reason: string
  /** 费用归属的部门 */
  departmentId: string | null
  items: ExpenseItem[]
  /** 已经上传过的票据 */
  attachments: ExpenseAttachment[]
  /** 抄送人的 ID */
  copyTo: string[]
}

type ExpenseSubmission = ExpenseDraft & {
  totalCents: number
  /** 这次新选的票据，由 `onSubmit` 上传 */
  files: File[]
  /** 重新提交时填的说明，第一次提交为空串 */
  comment: string
}

/** 已经提交的报销单。状态由 `nodes` 算出，不用另外传 */
type ExpenseClaim = ExpenseDraft & {
  id: string
  /** 单号，原样显示 */
  number: string
  /** 提交时间，原样显示 */
  createdAt: string
  applicant: { id: string; name: string }
  departmentName: string
  nodes: ApprovalNode[]
}

type Expense01Props = Omit<React.ComponentProps<"div">, "onSubmit"> & {
  /** 当前登录的人 */
  currentUserId: string
  /** 正在查看的报销单；不传时填写新的一张 */
  claim?: ExpenseClaim | null
  /** 新建时预先填好的内容，如复制自另一张报销单 */
  defaultDraft?: Partial<ExpenseDraft>
  categories?: ExpenseCategory[]
  /** 通讯录，选部门、抄送人、转交和加签时使用 */
  members: MemberPickerSource
  /**
   * 按填写的内容给出接下来的审批节点，不含发起人。填写时用来预览，金额变化后会重新计算。
   * 不传时不显示预览，实际流程以 `onSubmit` 之后的 `claim.nodes` 为准
   */
  planFlow?: (draft: ExpenseDraft, totalCents: number) => ApprovalNode[]
  /**
   * 必须上传票据才能提交
   * @default true
   */
  requireAttachment?: boolean
  /** 今天的日期，费用日期不能晚于这一天。默认取设备的本地日期 */
  today?: string
  /** 提交或重新提交。完成后把新的 `claim` 传回来；抛出的 `Error.message` 会显示出来，已填内容保留 */
  onSubmit: (submission: ExpenseSubmission) => Promise<void>
  /** 审批、催办和撤销。重新提交走 `onSubmit`。完成后把新的 `claim` 传回来；抛错时同上 */
  onAction: (action: ApprovalAction) => Promise<void>
  /** 流程结束后新建一张。被拒绝或撤销时带上原来的内容。不传时不显示按钮 */
  onCreate?: (draft?: ExpenseDraft) => void
  /** 覆盖默认文案 */
  labels?: Partial<ExpenseLabels>
}

export type {
  Expense01Props,
  ExpenseAttachment,
  ExpenseCategory,
  ExpenseClaim,
  ExpenseDraft,
  ExpenseItem,
  ExpenseSubmission,
}
