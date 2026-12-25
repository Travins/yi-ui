import type {
  ApprovalActionType,
  ApprovalMode,
  ApprovalNodeStatus,
  ApprovalPersonStatus,
} from "./types"

const NODE_STATUS: Record<ApprovalNodeStatus, string> = {
  waiting: "未开始",
  pending: "审批中",
  approved: "已通过",
  rejected: "已拒绝",
  returned: "已退回",
  withdrawn: "已撤销",
}
const PERSON_STATUS: Record<ApprovalPersonStatus, string> = {
  waiting: "未轮到",
  pending: "待处理",
  approved: "已同意",
  rejected: "已拒绝",
  returned: "已退回",
  transferred: "已转交",
  skipped: "无需处理",
}
const MODES: Record<ApprovalMode, string> = {
  all: "会签",
  any: "或签",
  sequence: "依次审批",
}
const ACTIONS: Record<ApprovalActionType, string> = {
  approve: "同意",
  reject: "拒绝",
  transfer: "转交",
  addSign: "加签",
  return: "退回",
  resubmit: "重新提交",
  withdraw: "撤销申请",
  remind: "催办",
}
const DONE: Record<ApprovalActionType, string> = {
  approve: "已同意",
  reject: "已拒绝",
  transfer: "已转交",
  addSign: "已加签",
  return: "已退回",
  resubmit: "已重新提交",
  withdraw: "已撤销申请",
  remind: "已提醒审批人",
}

const DEFAULT_LABELS = {
  flow: "审批流程",
  nodeStatus: NODE_STATUS,
  personStatus: PERSON_STATUS,
  modes: MODES,
  /** 会签和依次审批的进度 */
  progress: (approved: number, total: number) => `${approved}/${total} 已同意`,
  /** 或签的说明 */
  anyOne: "一人同意即可",
  /** 退回后重新开始的分隔 */
  round: (count: number) => `第 ${count} 轮`,
  submitted: "已提交",
  resubmit: "待重新提交",
  copied: "已抄送",
  copyLater: "通过后抄送",
  you: "你",
  transferredTo: (name: string) => `转交给${name}`,
  returnedTo: (title: string) => `退回到「${title}」`,
  addedBy: (name: string) => `${name}加签`,
  showMore: (count: number) => `展开其余 ${count} 人`,
  showLess: "收起",
  // 操作
  actionGroup: "审批操作",
  actions: ACTIONS,
  done: DONE,
  comment: "审批意见",
  commentOptional: "可以不填",
  commentRequired: "请填写审批意见",
  to: "转交给",
  addSignTo: "加签给",
  peopleRequired: "请选择成员",
  position: "顺序",
  before: "在我之前",
  after: "在我之后",
  positionNotes: {
    before: "对方处理后再轮到你",
    after: "你同意后，再由对方审批",
  },
  returnTo: "退回到",
  returnRequired: "请选择退回到哪个节点",
  confirm: (action: string) => `确认${action}`,
  cancel: "取消",
  busy: "正在提交…",
  error: "提交失败，请重试",
}
type ApprovalLabels = typeof DEFAULT_LABELS

export { DEFAULT_LABELS }
export type { ApprovalLabels }
