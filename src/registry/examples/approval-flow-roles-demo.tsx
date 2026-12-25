"use client"

import * as React from "react"

import {
  ApprovalActions,
  ApprovalFlow,
  applyApprovalAction,
  availableActions,
  currentNode,
  returnTargets,
} from "@/registry/ui/approval-flow/approval-flow"
import { BarSelect } from "@/registry/ui/bar-select/bar-select"
import { expenseFlow } from "./approval-flow-data"
import { organization } from "./member-picker-data"

/** 切换身份走完整个流程：发起人可以催办和撤销，审批人可以处理。 */
export default function ApprovalFlowRolesDemo() {
  const [nodes, setNodes] = React.useState(expenseFlow)
  const [user, setUser] = React.useState("u1002")
  const applicant = nodes[0]!.people[0]!
  const handlers = (currentNode(nodes)?.people ?? []).filter(
    (person) => person.status === "pending" && person.id !== applicant.id,
  )
  return (
    <section
      data-slot="approval-flow-roles-demo"
      className="w-full max-w-xl overflow-hidden rounded-xl border border-edge bg-background shadow-xs"
    >
      <div className="border-b border-edge p-4">
        <BarSelect
          label="当前身份"
          clearable={false}
          value={user}
          onValueChange={(next) => next && setUser(next)}
          options={[
            { value: applicant.id, label: `${applicant.name}（发起人）` },
            ...handlers.map((person) => ({
              value: person.id,
              label: `${person.name}（待处理）`,
            })),
          ]}
        />
      </div>
      <ApprovalFlow nodes={nodes} currentUserId={user} />
      <ApprovalActions
        className="border-t border-edge bg-muted/30 px-4 py-3"
        // 换一个人就是另一张表单
        key={user}
        actions={availableActions(nodes, user)}
        members={organization}
        returnTargets={returnTargets(nodes)}
        onAction={async (action) => {
          await new Promise((resolve) => setTimeout(resolve, 300))
          if (action.comment === "失败") throw new Error("网络异常，请重试")
          setNodes((current) =>
            applyApprovalAction(current, action, {
              userId: user,
              time: "12-24 15:20",
              person: (id) =>
                organization.members?.find((member) => member.id === id),
            }),
          )
        }}
      />
    </section>
  )
}
