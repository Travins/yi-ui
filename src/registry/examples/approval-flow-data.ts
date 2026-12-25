import type { ApprovalNode } from "@/registry/ui/approval-flow/approval-flow"

/** 一笔差旅报销，正在等方圆处理。人员来自部门人员选择的示例通讯录。 */
const expenseFlow: ApprovalNode[] = [
  {
    id: "start",
    title: "发起申请",
    kind: "start",
    people: [
      { id: "u1002", name: "林晓", title: "产品负责人", time: "12-23 10:12" },
    ],
  },
  {
    id: "manager",
    title: "直属上级",
    people: [
      {
        id: "u1001",
        name: "周明远",
        title: "总经理",
        status: "approved",
        time: "12-23 11:40",
        comment: "行程已核对，同意。",
      },
    ],
  },
  {
    id: "finance",
    title: "财务审核",
    mode: "all",
    people: [
      {
        id: "u1029",
        name: "傅晴",
        title: "会计",
        status: "approved",
        time: "12-24 09:26",
      },
      {
        id: "u1028",
        name: "方圆",
        title: "财务负责人",
        status: "pending",
      },
    ],
  },
  {
    id: "hr",
    title: "人事备案",
    mode: "any",
    people: [
      { id: "u1026", name: "苏敏", title: "人事负责人" },
      { id: "u1027", name: "程诺", title: "招聘专员" },
    ],
  },
  {
    id: "copy",
    title: "抄送",
    kind: "copy",
    people: [{ id: "u1008", name: "陈默", title: "研发负责人" }],
  },
]

export { expenseFlow }
