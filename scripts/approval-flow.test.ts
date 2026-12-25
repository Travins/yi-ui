import assert from "node:assert/strict"
import test from "node:test"
import {
  applyApprovalAction,
  availableActions,
  currentNode,
  nodeStatus,
  returnTargets,
} from "../src/registry/ui/approval-flow/flow"
import type {
  ApprovalAction,
  ApprovalMode,
  ApprovalNode,
} from "../src/registry/ui/approval-flow/types"

const person = (id: string) => ({ id, name: id.toUpperCase() })
const act = (nodes: ApprovalNode[], userId: string, action: ApprovalAction) =>
  applyApprovalAction(nodes, action, { userId, time: "10:00", person })
const approve = (nodes: ApprovalNode[], userId: string) =>
  act(nodes, userId, { type: "approve", comment: "" })
const status = (nodes: ApprovalNode[]) =>
  nodes.map((node) => `${node.id}:${nodeStatus(node)}`).join(" ")
const people = (node: ApprovalNode | undefined) =>
  node?.people.map((item) => `${item.id}:${item.status}`).join(" ")

/** 发起人 s，第一个节点 a、b 按给定方式审批，第二个节点 c，最后抄送 d */
const flow = (mode: ApprovalMode): ApprovalNode[] => [
  { id: "start", title: "发起", kind: "start", people: [person("s")] },
  {
    id: "one",
    title: "一审",
    mode,
    people: [
      { ...person("a"), status: "pending" },
      { ...person("b"), status: mode === "sequence" ? "waiting" : "pending" },
    ],
  },
  { id: "two", title: "二审", people: [person("c")] },
  { id: "copy", title: "抄送", kind: "copy", people: [person("d")] },
]

test("会签要所有人同意，最后一个节点通过后抄送完成", () => {
  let nodes = approve(flow("all"), "a")
  assert.equal(currentNode(nodes)?.id, "one")
  nodes = approve(nodes, "b")
  assert.equal(currentNode(nodes)?.id, "two")
  nodes = approve(nodes, "c")
  assert.equal(
    status(nodes),
    "start:approved one:approved two:approved copy:approved",
  )
  assert.equal(currentNode(nodes), undefined)
})

test("或签一人同意即可，其他人无需处理", () => {
  const nodes = approve(flow("any"), "b")
  assert.equal(people(nodes[1]), "a:skipped b:approved")
  assert.equal(nodeStatus(nodes[1]!), "approved")
  assert.equal(currentNode(nodes)?.id, "two")
})

test("依次审批按顺序轮到下一个，没轮到的人不能处理", () => {
  const nodes = flow("sequence")
  assert.equal(approve(nodes, "b"), nodes)
  assert.equal(people(approve(nodes, "a")[1]), "a:approved b:pending")
})

test("拒绝后流程结束，后面的节点不保留", () => {
  const nodes = act(flow("all"), "a", { type: "reject", comment: " 不合规 " })
  assert.equal(status(nodes), "start:approved one:rejected")
  assert.equal(people(nodes[1]), "a:rejected b:skipped")
  assert.equal(nodes[1]!.people[0]!.comment, "不合规")
})

test("转交后由接手的人处理，转出的人不计入进度", () => {
  let nodes = act(flow("all"), "a", { type: "transfer", to: "x", comment: "" })
  assert.equal(people(nodes[1]), "a:transferred x:pending b:pending")
  nodes = approve(approve(nodes, "x"), "b")
  assert.equal(nodeStatus(nodes[1]!), "approved")
})

for (const mode of ["all", "any", "sequence"] as const) {
  test(`在我之前加签（${mode}）：加签的人逐个处理，再轮到原来的人`, () => {
    let nodes = act(flow(mode), "a", {
      type: "addSign",
      to: ["x", "y"],
      position: "before",
      comment: "",
    })
    const b = mode === "sequence" ? "waiting" : "pending"
    assert.equal(people(nodes[1]), `x:pending y:waiting a:waiting b:${b}`)
    nodes = approve(nodes, "x")
    assert.equal(people(nodes[1]), `x:approved y:pending a:waiting b:${b}`)
    nodes = approve(nodes, "y")
    assert.equal(people(nodes[1]), `x:approved y:approved a:pending b:${b}`)
    // 或签时，加签的人同意不等于节点通过
    assert.equal(currentNode(nodes)?.id, "one")
    nodes = approve(nodes, "a")
    assert.equal(currentNode(nodes)?.id, mode === "any" ? "two" : "one")
  })

  test(`在我之后加签（${mode}）：自己算同意，等加签的人处理完`, () => {
    let nodes = act(flow(mode), "a", {
      type: "addSign",
      to: ["x"],
      position: "after",
      comment: "",
    })
    const b = mode === "sequence" ? "waiting" : "pending"
    assert.equal(people(nodes[1]), `a:approved x:pending b:${b}`)
    assert.equal(currentNode(nodes)?.id, "one")
    nodes = approve(nodes, "x")
    if (mode !== "any") nodes = approve(nodes, "b")
    assert.equal(currentNode(nodes)?.id, "two")
  })
}

test("加签的人转交后，接手的人处理完仍然交回原来的人", () => {
  let nodes = act(flow("all"), "a", {
    type: "addSign",
    to: ["x"],
    position: "before",
    comment: "",
  })
  nodes = act(nodes, "x", { type: "transfer", to: "y", comment: "" })
  nodes = approve(nodes, "y")
  assert.equal(people(nodes[1]), "x:transferred y:approved a:pending b:pending")
})

test("退回后保留经过，从目标节点重新排，转交和加签不带到下一轮", () => {
  let nodes = act(flow("all"), "a", { type: "transfer", to: "x", comment: "" })
  nodes = act(nodes, "x", {
    type: "addSign",
    to: ["y"],
    position: "before",
    comment: "",
  })
  nodes = approve(approve(approve(nodes, "y"), "x"), "b")
  assert.deepEqual(
    returnTargets(nodes).map((target) => target.id),
    ["start", "one"],
  )
  nodes = act(nodes, "c", { type: "return", nodeId: "one", comment: "补材料" })
  assert.equal(
    status(nodes),
    "start:approved one:approved two:returned one#2:pending two#2:waiting copy#2:waiting",
  )
  assert.equal(people(nodes[3]), "a:pending b:pending")
})

test("多次退回到不同节点，节点 ID 不重复", () => {
  let nodes = approve(approve(flow("all"), "a"), "b")
  nodes = act(nodes, "c", { type: "return", nodeId: "one", comment: "一" })
  nodes = act(nodes, "a", { type: "return", nodeId: "start", comment: "二" })
  assert.deepEqual(availableActions(nodes, "s"), ["resubmit", "withdraw"])
  nodes = act(nodes, "s", { type: "resubmit", comment: "已补充" })
  assert.equal(currentNode(nodes)?.id, "one#3")
  const ids = nodes.map((node) => node.id)
  assert.equal(new Set(ids).size, ids.length)
  // 每个节点只能退回到最近的一轮
  assert.deepEqual(
    returnTargets(nodes).map((target) => target.id),
    ["start#3"],
  )
})

test("只有发起人能撤销，撤销后没有可用操作", () => {
  const origin = approve(flow("all"), "a")
  assert.equal(act(origin, "b", { type: "withdraw", comment: "" }), origin)
  const nodes = act(origin, "s", { type: "withdraw", comment: "填错了" })
  assert.equal(status(nodes), "start:approved one:withdrawn withdraw:withdrawn")
  assert.deepEqual(availableActions(nodes, "s"), [])
  assert.deepEqual(availableActions(nodes, "b"), [])
})

test("退回给发起人后直接撤销，不留下等待提交的一步", () => {
  let nodes = act(flow("all"), "a", {
    type: "return",
    nodeId: "start",
    comment: "",
  })
  nodes = act(nodes, "s", { type: "withdraw", comment: "" })
  assert.equal(status(nodes), "start:approved one:returned withdraw:withdrawn")
})

test("可用操作按身份区分，催办不改变流程", () => {
  const nodes = flow("all")
  assert.deepEqual(availableActions(nodes, "s"), ["remind", "withdraw"])
  assert.deepEqual(availableActions(nodes, "a"), [
    "approve",
    "reject",
    "transfer",
    "addSign",
    "return",
  ])
  assert.deepEqual(availableActions(nodes, "c"), [])
  assert.equal(act(nodes, "s", { type: "remind", comment: "" }), nodes)
})
