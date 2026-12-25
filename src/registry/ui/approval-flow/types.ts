import type * as React from "react"

import type { ApprovalLabels } from "./config"

/** `start` 发起，`approval` 审批，`copy` 抄送，`withdraw` 发起人撤销 */
type ApprovalNodeKind = "start" | "approval" | "copy" | "withdraw"

/** `all` 会签，所有人同意才通过；`any` 或签，一人同意即可；`sequence` 按顺序逐个审批 */
type ApprovalMode = "all" | "any" | "sequence"

type ApprovalPersonStatus =
  /** 还没轮到 */
  | "waiting"
  /** 等待处理 */
  | "pending"
  | "approved"
  | "rejected"
  | "returned"
  | "transferred"
  /** 或签时别人已经处理，或流程提前结束 */
  | "skipped"

type ApprovalPerson = {
  id: string
  name: string
  avatar?: string
  /** 岗位等说明 */
  title?: string
  /** 发起、抄送和撤销节点可以省略 @default "waiting" */
  status?: ApprovalPersonStatus
  /** 处理时间，原样显示 */
  time?: string
  /** 审批意见 */
  comment?: string
  /** 转交给谁，或退回到哪个节点 */
  target?: string
  /** 由谁加签进来 */
  addedBy?: string
  /** 前加签：处理完后轮到这位成员 */
  resumes?: string
}

type ApprovalNode = {
  id: string
  title: string
  /** @default "approval" */
  kind?: ApprovalNodeKind
  /** 多人审批的方式 @default "all" */
  mode?: ApprovalMode
  people: ApprovalPerson[]
  /** 补充说明，如「金额超过 5000 元」 */
  note?: string
}

type ApprovalNodeStatus =
  "waiting" | "pending" | "approved" | "rejected" | "returned" | "withdrawn"

type ApprovalActionType =
  | "approve"
  | "reject"
  | "transfer"
  | "addSign"
  | "return"
  | "resubmit"
  | "withdraw"
  | "remind"

type ApprovalAction =
  | { type: "approve"; comment: string }
  | { type: "reject"; comment: string }
  /** `to` 是接手人的 ID */
  | { type: "transfer"; to: string; comment: string }
  /** `before` 等加签的人处理完再轮到自己，`after` 自己同意后再交给加签的人 */
  | {
      type: "addSign"
      to: string[]
      position: "before" | "after"
      comment: string
    }
  /** `nodeId` 是退回到的节点 */
  | { type: "return"; nodeId: string; comment: string }
  /** 退回给发起人后重新提交 */
  | { type: "resubmit"; comment: string }
  | { type: "withdraw"; comment: string }
  | { type: "remind"; comment: string }

type ApprovalFlowProps = Omit<React.ComponentProps<"ol">, "children"> & {
  /** 从发起开始，按顺序排列的节点 */
  nodes: ApprovalNode[]
  /** 当前用户的 ID，对应的人会标上「你」 */
  currentUserId?: string
  /**
   * 一个节点最多直接显示几人，其余收起
   * @default 5
   */
  maxPeople?: number
  /** 覆盖默认文案 */
  labels?: Partial<ApprovalLabels>
}

export type {
  ApprovalAction,
  ApprovalActionType,
  ApprovalFlowProps,
  ApprovalMode,
  ApprovalNode,
  ApprovalNodeKind,
  ApprovalNodeStatus,
  ApprovalPerson,
  ApprovalPersonStatus,
}
