import {
  ApprovalFlow,
  type ApprovalNode,
} from "@/registry/ui/approval-flow/approval-flow"

const applicant = { id: "a", name: "许静宜", title: "产品经理" }
const manager = { id: "b", name: "林晓", title: "产品负责人" }
const legal = { id: "c", name: "杜若", title: "法务" }

const nodes: ApprovalNode[] = [
  {
    id: "start",
    title: "发起申请",
    kind: "start",
    people: [{ ...applicant, time: "12-21 16:08" }],
  },
  {
    id: "manager",
    title: "直属上级",
    people: [{ ...manager, status: "approved", time: "12-21 17:30" }],
  },
  {
    id: "legal",
    title: "法务审核",
    people: [
      {
        ...legal,
        status: "returned",
        target: "发起申请",
        time: "12-22 10:15",
        comment: "合同第 6 条缺少验收标准，请补充后重新提交。",
      },
    ],
  },
  {
    id: "start#2",
    title: "发起申请",
    kind: "start",
    people: [
      {
        ...applicant,
        time: "12-22 14:42",
        comment: "已补充验收标准和交付物。",
      },
    ],
  },
  {
    id: "manager#2",
    title: "直属上级",
    people: [
      {
        ...manager,
        status: "transferred",
        target: "周明远",
        time: "12-22 15:03",
        comment: "这几天出差，请周总代为审批。",
      },
      { id: "d", name: "周明远", title: "总经理", status: "pending" },
    ],
  },
  {
    id: "legal#2",
    title: "法务审核",
    people: [{ ...legal, status: "waiting" }],
  },
]

export default function ApprovalFlowReturnDemo() {
  return (
    <section
      data-slot="approval-flow-return-demo"
      className="w-full max-w-xl overflow-hidden rounded-xl border border-edge bg-background shadow-xs"
    >
      <h3 className="border-b border-edge px-4 py-3 text-sm font-medium">
        采购合同
      </h3>
      <ApprovalFlow nodes={nodes} currentUserId="a" />
    </section>
  )
}
