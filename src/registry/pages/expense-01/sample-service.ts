import {
  applyApprovalAction,
  type ApprovalAction,
  type ApprovalNode,
} from "@/registry/ui/approval-flow/approval-flow"
import type { MemberPickerData } from "@/registry/ui/member-picker/member-picker"

import { mergePlan } from "./claim"
import type { ExpenseClaim, ExpenseDraft, ExpenseSubmission } from "./types"

/** 满这个金额要多一级审批，整数分 */
const EXTRA_APPROVAL_CENTS = 500_000

const members: MemberPickerData = {
  departments: [
    {
      id: "company",
      name: "云岭科技",
      pinyin: "yun ling ke ji",
      children: [
        { id: "product", name: "产品部", pinyin: "chan pin bu" },
        { id: "rd", name: "研发中心", pinyin: "yan fa zhong xin" },
        { id: "marketing", name: "市场部", pinyin: "shi chang bu" },
        { id: "finance", name: "财务部", pinyin: "cai wu bu" },
      ],
    },
  ],
  members: [
    {
      id: "u1001",
      name: "周明远",
      pinyin: "zhou ming yuan",
      title: "总经理",
      departmentIds: ["company"],
    },
    {
      id: "u1002",
      name: "林晓",
      pinyin: "lin xiao",
      title: "产品负责人",
      departmentIds: ["product"],
    },
    {
      id: "u1003",
      name: "许静宜",
      pinyin: "xu jing yi",
      title: "产品经理",
      departmentIds: ["product"],
    },
    {
      id: "u1008",
      name: "陈默",
      pinyin: "chen mo",
      title: "研发负责人",
      departmentIds: ["rd"],
    },
    {
      id: "u1019",
      name: "韩雪",
      pinyin: "han xue",
      title: "市场负责人",
      departmentIds: ["marketing"],
    },
    {
      id: "u1028",
      name: "方圆",
      pinyin: "fang yuan",
      title: "财务负责人",
      departmentIds: ["finance"],
    },
    {
      id: "u1029",
      name: "傅晴",
      pinyin: "fu qing",
      title: "会计",
      departmentIds: ["finance"],
    },
  ],
}

const APPLICANT = "u1003"
/** 各部门的审批人，没写的部门由总经理审批 */
const MANAGERS: Record<string, string> = {
  product: "u1002",
  rd: "u1008",
  marketing: "u1019",
  finance: "u1028",
}

const sampleDraft: ExpenseDraft = {
  reason: "上海客户拜访",
  departmentId: "product",
  copyTo: ["u1008"],
  items: [
    {
      id: "1",
      date: "2026-12-22",
      category: "transport",
      description: "深圳往返上海，高铁二等座",
      amountCents: 158_600,
    },
    {
      id: "2",
      date: "2026-12-22",
      category: "lodging",
      description: "静安区酒店，两晚",
      amountCents: 118_000,
    },
    {
      id: "3",
      date: "2026-12-23",
      category: "meals",
      description: "客户午餐，4 人",
      amountCents: 46_850,
    },
  ],
  attachments: [
    { id: "a1", name: "高铁行程单.pdf", size: 218_000 },
    { id: "a2", name: "酒店发票.pdf", size: 164_000 },
  ],
}

function person(id: string) {
  const member = members.members?.find((item) => item.id === id)
  return member && { id, name: member.name, title: member.title }
}
const people = (...ids: string[]) => ids.flatMap((id) => person(id) ?? [])

/** 审批规则：部门负责人 → 满 5,000 元加总经理 → 财务依次审核 → 抄送。 */
function planFlow(draft: ExpenseDraft, totalCents: number): ApprovalNode[] {
  const manager = MANAGERS[draft.departmentId ?? ""] ?? "u1001"
  return [
    { id: "manager", title: "部门审批", people: people(manager) },
    ...(totalCents >= EXTRA_APPROVAL_CENTS && manager !== "u1001"
      ? [
          {
            id: "boss",
            title: "总经理审批",
            note: "满 5,000 元",
            people: people("u1001"),
          },
        ]
      : []),
    {
      id: "finance",
      title: "财务审核",
      mode: "sequence" as const,
      people: people("u1029", "u1028"),
    },
    ...(draft.copyTo.length
      ? [
          {
            id: "copy",
            title: "抄送",
            kind: "copy" as const,
            people: people(...draft.copyTo),
          },
        ]
      : []),
  ]
}

const pad = (value: number) => String(value).padStart(2, "0")
function stamp() {
  const now = new Date()
  const date = `${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  return {
    day: `${now.getFullYear()}${date.replace("-", "")}`,
    time: `${date} ${pad(now.getHours())}:${pad(now.getMinutes())}`,
  }
}
const wait = () => new Promise((resolve) => setTimeout(resolve, 400))

/**
 * 示例服务，数据只留在当前页面。接真实接口时换掉 `submit` 和 `act`，
 * 审批流程、权限和金额都由服务端计算和校验。
 */
function createExpenseService() {
  let count = 0
  return {
    async submit(
      userId: string,
      claim: ExpenseClaim | null,
      submission: ExpenseSubmission,
    ): Promise<ExpenseClaim> {
      await wait()
      if (submission.reason.includes("失败"))
        throw new Error("网络异常，请重试")
      const { totalCents, files, comment, ...draft } = submission
      const { day, time } = stamp()
      const applicant = person(claim?.applicant.id ?? userId)!
      const start: ApprovalNode = {
        id: "start",
        title: "发起申请",
        kind: "start",
        people: [{ ...applicant, status: "pending" }],
      }
      const plan = planFlow(draft, totalCents)
      return {
        ...draft,
        id: claim?.id ?? `expense-${++count}`,
        number: claim?.number ?? `BX${day}-${String(count).padStart(3, "0")}`,
        createdAt: claim?.createdAt ?? time,
        applicant,
        departmentName:
          members.departments[0]?.children?.find(
            (item) => item.id === draft.departmentId,
          )?.name ??
          members.departments[0]?.name ??
          "",
        attachments: [
          ...draft.attachments,
          ...files.map((file, i) => ({
            id: `${time}-${i}`,
            name: file.name,
            size: file.size,
          })),
        ],
        nodes: applyApprovalAction(
          claim ? mergePlan(claim.nodes, plan) : [start, ...plan],
          { type: "resubmit", comment },
          { userId, time, person },
        ),
      }
    },
    async act(
      userId: string,
      claim: ExpenseClaim,
      action: ApprovalAction,
    ): Promise<ExpenseClaim> {
      await wait()
      if (action.comment === "失败") throw new Error("网络异常，请重试")
      return {
        ...claim,
        nodes: applyApprovalAction(claim.nodes, action, {
          userId,
          time: stamp().time,
          person,
        }),
      }
    },
  }
}

export { APPLICANT, createExpenseService, members, planFlow, sampleDraft }
