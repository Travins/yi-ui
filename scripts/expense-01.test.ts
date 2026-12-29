import assert from "node:assert/strict"
import test from "node:test"

import {
  canEdit,
  claimStatus,
  lastReturn,
  mergePlan,
  totalOf,
} from "../src/registry/pages/expense-01/claim"
import { formatCents, toCents } from "../src/registry/pages/expense-01/config"
import {
  createExpenseService,
  planFlow,
  sampleDraft,
} from "../src/registry/pages/expense-01/sample-service"

const total = totalOf(sampleDraft.items)
const submission = { ...sampleDraft, totalCents: total, files: [], comment: "" }

test("金额按整数分换算，不出现小数误差", () => {
  assert.equal(toCents("1286.5"), 128_650)
  assert.equal(toCents("0.29"), 29)
  assert.equal(toCents("4.35"), 435)
  assert.equal(toCents("12"), 1200)
  assert.equal(toCents(""), 0)
  assert.equal(formatCents(128_650), "1,286.50")
  assert.equal(total, 323_450)
})

test("满 5000 元多一级审批，归属变化会换审批人", () => {
  const ids = (cents: number, departmentId = "product") =>
    planFlow({ ...sampleDraft, departmentId }, cents)
      .map((node) => `${node.id}:${node.people.map((item) => item.name)}`)
      .join(" ")
  assert.ok(!ids(499_999).includes("boss"))
  assert.ok(ids(500_000).includes("boss:周明远"))
  assert.ok(ids(1, "rd").startsWith("manager:陈默"))
})

test("退回后按新金额重排，经过和轮次都保留", async () => {
  const service = createExpenseService()
  let claim = await service.submit("u1003", null, submission)
  assert.equal(claimStatus(claim), "pending")
  assert.equal(canEdit(claim, "u1003"), false)
  claim = await service.act("u1002", claim, {
    type: "return",
    nodeId: "start",
    comment: "补发票",
  })
  assert.equal(claimStatus(claim), "revising")
  assert.equal(canEdit(claim, "u1003"), true)
  assert.equal(canEdit(claim, "u1002"), false)
  assert.equal(lastReturn(claim)?.comment, "补发票")
  const plan = planFlow(sampleDraft, 600_000)
  const ids = mergePlan(claim.nodes, plan).map((node) => node.id)
  assert.equal(new Set(ids).size, ids.length, `节点 ID 重复：${ids}`)

  claim = await service.submit("u1003", claim, {
    ...submission,
    totalCents: 600_000,
    comment: "已补",
  })
  assert.deepEqual(
    claim.nodes.map((node) => node.id),
    [
      "start",
      "manager",
      "start#2",
      "manager#2",
      "boss#2",
      "finance#2",
      "copy#2",
    ],
  )
  for (const user of ["u1002", "u1001", "u1029", "u1028"])
    claim = await service.act(user, claim, { type: "approve", comment: "" })
  assert.equal(claimStatus(claim), "approved")
})

test("拒绝和撤销的状态", async () => {
  const service = createExpenseService()
  const claim = await service.submit("u1003", null, submission)
  const rejected = await service.act("u1002", claim, {
    type: "reject",
    comment: "不符合规定",
  })
  const withdrawn = await service.act("u1003", claim, {
    type: "withdraw",
    comment: "",
  })
  assert.equal(claimStatus(rejected), "rejected")
  assert.equal(claimStatus(withdrawn), "withdrawn")
})
