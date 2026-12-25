import {
  ApprovalFlow,
  type ApprovalNode,
} from "@/registry/ui/approval-flow/approval-flow"

const nodes: ApprovalNode[] = [
  {
    id: "leads",
    title: "各组确认",
    mode: "all",
    note: "涉及 8 个小组",
    people: [
      { id: "1", name: "赵一鸣", title: "前端组长", status: "approved" },
      { id: "2", name: "孙浩然", title: "后端组长", status: "approved" },
      { id: "3", name: "罗小满", title: "测试组长", status: "approved" },
      { id: "4", name: "沈一诺", title: "设计负责人", status: "approved" },
      { id: "5", name: "韩雪", title: "市场负责人", status: "approved" },
      { id: "6", name: "曹颖", title: "华东销售", status: "approved" },
      { id: "7", name: "潘悦", title: "华南销售", status: "approved" },
      { id: "8", name: "唐果", title: "内容运营", status: "approved" },
    ],
  },
  {
    id: "ops",
    title: "运维值班",
    mode: "any",
    people: [
      {
        id: "9",
        name: "吴桐",
        status: "approved",
        time: "12-24 10:02",
        comment: "已避开高峰，可以发布。",
      },
      { id: "10", name: "郑凯", status: "skipped" },
    ],
  },
  {
    id: "chain",
    title: "负责人审批",
    mode: "sequence",
    people: [
      { id: "11", name: "陈默", status: "approved", time: "12-24 10:31" },
      { id: "12", name: "林晓", status: "pending" },
      { id: "13", name: "周明远", status: "waiting" },
    ],
  },
]

export default function ApprovalFlowModesDemo() {
  return (
    <section
      data-slot="approval-flow-modes-demo"
      className="w-full max-w-xl overflow-hidden rounded-xl border border-edge bg-background shadow-xs"
    >
      <h3 className="border-b border-edge px-4 py-3 text-sm font-medium">
        版本发布申请
      </h3>
      <ApprovalFlow nodes={nodes} maxPeople={3} />
    </section>
  )
}
