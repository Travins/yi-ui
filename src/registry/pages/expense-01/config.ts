import type { ExpenseCategory } from "./types"

const DEFAULT_CATEGORIES: ExpenseCategory[] = [
  { value: "transport", label: "交通" },
  { value: "lodging", label: "住宿" },
  { value: "meals", label: "餐饮" },
  { value: "entertainment", label: "招待" },
  { value: "office", label: "办公用品" },
  { value: "other", label: "其他" },
]

const DEFAULT_LABELS = {
  newTitle: "费用报销单",
  /** 单据状态 */
  status: {
    draft: "填写中",
    revising: "待重新提交",
    pending: "审批中",
    approved: "已通过",
    rejected: "已拒绝",
    withdrawn: "已撤销",
  },
  applicant: "报销人",
  number: "单号",
  createdAt: "提交时间",
  basics: "基本信息",
  reason: "报销事由",
  reasonPlaceholder: "如：上海客户拜访",
  department: "费用归属",
  copyTo: "抄送",
  copyToPlaceholder: "审批通过后通知，可不选",
  items: "费用明细",
  itemCount: (count: number) => `${count} 笔`,
  noItems: "还没有费用，先记一笔",
  addItem: "记一笔",
  newItem: "新的一笔",
  editItem: (index: number) => `修改第 ${index} 笔`,
  removeItem: (index: number) => `删除第 ${index} 笔`,
  date: "日期",
  category: "类型",
  categoryPlaceholder: "请选择",
  description: "说明",
  descriptionPlaceholder: "如：虹桥往返高铁",
  amount: "金额",
  saveItem: "保存这笔",
  saveAndAdd: "保存并再记一笔",
  cancel: "取消",
  total: "合计",
  uppercase: "大写",
  attachments: "票据附件",
  attachmentCount: (count: number) => `${count} 个`,
  removeAttachment: (name: string) => `移除${name}`,
  flow: "审批流程",
  flowHint: "按归属部门和金额生成，提交后开始",
  submit: "提交审批",
  submitting: "提交中…",
  returnedBy: (name: string) => `${name}退回了这张报销单`,
  create: "再填一张",
  copy: "复制后重新填写",
  reasonRequired: "请填写报销事由",
  departmentRequired: "请选择费用归属的部门",
  itemsRequired: "至少记一笔费用",
  itemUnsaved: "这笔费用还没保存",
  attachmentsRequired: "请上传票据",
  dateRequired: "请选择日期",
  categoryRequired: "请选择类型",
  descriptionRequired: "请填写说明",
  amountRequired: "请填写金额",
  incomplete: "请先补全标红的内容",
  failed: "提交失败，请重试",
}

type ExpenseLabels = typeof DEFAULT_LABELS

const amount = new Intl.NumberFormat("zh-CN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** 整数分转成「1,286.00」 */
const formatCents = (cents: number) => amount.format(cents / 100)

/** 「1286.5」转成整数分，按字符处理，避免小数误差 */
function toCents(text: string) {
  const [yuan = "", fraction = ""] = text.split(".")
  return Number(yuan || 0) * 100 + Number(fraction.padEnd(2, "0").slice(0, 2))
}

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`

export { DEFAULT_CATEGORIES, DEFAULT_LABELS, formatCents, formatSize, toCents }
export type { ExpenseLabels }
