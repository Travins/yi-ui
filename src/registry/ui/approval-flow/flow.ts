import type {
  ApprovalAction,
  ApprovalActionType,
  ApprovalNode,
  ApprovalNodeStatus,
  ApprovalPerson,
} from "./types"

const isApproval = (node: ApprovalNode) =>
  (node.kind ?? "approval") === "approval"

/** 已经转交出去的人不再计入进度。 */
function voters(node: ApprovalNode) {
  return node.people.filter((person) => person.status !== "transferred")
}

function nodeStatus(node: ApprovalNode): ApprovalNodeStatus {
  if (node.kind === "withdraw") return "withdrawn"
  const people = voters(node)
  const has = (status: ApprovalPerson["status"]) =>
    people.some((person) => person.status === status)
  if (node.kind === "start") return has("pending") ? "pending" : "approved"
  if (node.kind === "copy") return has("approved") ? "approved" : "waiting"
  if (has("rejected")) return "rejected"
  if (has("returned")) return "returned"
  // 加签的人没处理完，或签也不能提前通过
  if (people.some((person) => person.addedBy && person.status === "pending"))
    return "pending"
  // 加签的人只给意见，或签要原来的审批人同意才算
  if (
    node.mode === "any" &&
    people.some((person) => person.status === "approved" && !person.addedBy)
  )
    return "approved"
  if (has("pending")) return "pending"
  // 没人拒绝也没人退回，剩下的人却不用处理了，只能是发起人撤销
  if (has("skipped")) return "withdrawn"
  // 审批到一半、下一个人还没轮到，也算进行中
  if (has("approved")) return has("waiting") ? "pending" : "approved"
  return "waiting"
}

function currentNode(nodes: ApprovalNode[]) {
  return nodes.find((node) => nodeStatus(node) === "pending")
}

/** 当前用户现在能做什么。只看流程本身，额外的权限由调用方过滤。 */
function availableActions(
  nodes: ApprovalNode[],
  userId: string,
): ApprovalActionType[] {
  const node = currentNode(nodes)
  if (!node) return []
  const mine = node.people.some(
    (person) => person.id === userId && person.status === "pending",
  )
  const applicant = nodes[0]?.people.some((person) => person.id === userId)
  // 退回给了发起人
  if (node.kind === "start") return mine ? ["resubmit", "withdraw"] : []
  const actions: ApprovalActionType[] = mine
    ? ["approve", "reject", "transfer", "addSign", "return"]
    : []
  if (applicant) actions.push("remind", "withdraw")
  return actions
}

/** 可以退回到的节点：排在当前节点之前的发起和审批，同一节点只留最近一次。 */
function returnTargets(nodes: ApprovalNode[]) {
  const node = currentNode(nodes)
  if (!node) return []
  // 退回过的流程里，靠后的节点也会出现在前面的记录中，按第一次出现的顺序判断先后
  const latest = latestNodes(nodes)
  const order = [...latest.keys()]
  return order.slice(0, order.indexOf(baseId(node))).flatMap((id) => {
    const item = latest.get(id)!
    return item.kind === "start" || isApproval(item)
      ? [{ id: item.id, title: item.title }]
      : []
  })
}

/** 退回后重新排的节点 ID 带轮次后缀，去掉后就是原来的节点 */
const baseId = (node: ApprovalNode) => node.id.replace(/#\d+$/, "")
const roundOf = (node: ApprovalNode) =>
  Number(/#(\d+)$/.exec(node.id)?.[1] ?? 1)

/** 每个节点最近的一轮，按第一次出现的顺序排列。 */
const latestNodes = (nodes: ApprovalNode[]) =>
  new Map(nodes.map((node) => [baseId(node), node]))

type ActionContext = {
  /** 操作人 */
  userId: string
  time: string
  /** 按 ID 查成员，转交和加签时用来取姓名 */
  person: (id: string) => ApprovalPerson | undefined
}

/**
 * 按一次操作推进流程，返回新的节点。操作人没有待处理的任务时原样返回。
 * 正式环境以服务端返回的流程为准，这里用于演示和提交后的即时更新。
 */
function applyApprovalAction(
  nodes: ApprovalNode[],
  action: ApprovalAction,
  { userId, time, person: find }: ActionContext,
): ApprovalNode[] {
  if (action.type === "remind") return nodes
  const index = nodes.findIndex((node) => nodeStatus(node) === "pending")
  const node = nodes[index]
  if (!node) return nodes
  const before = nodes.slice(0, index)
  const after = nodes.slice(index + 1)
  const comment = action.comment.trim() || undefined

  if (action.type === "withdraw") {
    const applicant = nodes[0]?.people[0]
    if (!applicant || applicant.id !== userId) return nodes
    return [
      ...before,
      // 还没重新提交就撤销，等待提交的这一步不用保留
      ...(node.kind === "start" ? [] : [closeNode(node)]),
      {
        id: "withdraw",
        title: "",
        kind: "withdraw",
        people: [{ ...pick(applicant), time, comment }],
      },
    ]
  }

  const at = node.people.findIndex(
    (person) => person.id === userId && person.status === "pending",
  )
  const me = node.people[at]
  if (!me) return nodes
  /** 替换操作人这一条，也可以在前后插入别人 */
  const replace = (...people: ApprovalPerson[]): ApprovalNode => ({
    ...node,
    people: [
      ...node.people.slice(0, at),
      ...people,
      ...node.people.slice(at + 1),
    ],
  })
  const acted = { ...me, time, comment }

  switch (action.type) {
    case "approve":
    case "resubmit": {
      const people = replace({ ...acted, status: "approved" }).people.map(
        (person) =>
          person.id === me.resumes && person.status === "waiting"
            ? { ...person, status: "pending" as const }
            : person,
      )
      return advance(before, { ...node, people }, after)
    }
    case "reject":
      // 后面的节点不会再发生，不保留
      return [...before, closeNode(replace({ ...acted, status: "rejected" }))]
    case "transfer": {
      const target = find(action.to)
      if (!target) return nodes
      return [
        ...before,
        replace(
          { ...acted, status: "transferred", target: target.name },
          {
            ...pick(target),
            status: "pending",
            addedBy: me.addedBy,
            resumes: me.resumes,
          },
        ),
        ...after,
      ]
    }
    case "addSign": {
      const added = action.to.flatMap((id) => {
        const target = find(id)
        return target ? [{ ...pick(target), addedBy: me.name }] : []
      })
      if (!added.length) return nodes
      if (action.position === "after") {
        const [first, ...rest] = added
        return [
          ...before,
          replace(
            { ...acted, status: "approved" },
            {
              ...first!,
              status: "pending",
              resumes: rest[0]?.id ?? me.resumes,
            },
            ...chain(rest, me.resumes),
          ),
          ...after,
        ]
      }
      const [first, ...rest] = added
      return [
        ...before,
        replace(
          { ...first!, status: "pending", resumes: rest[0]?.id ?? me.id },
          ...chain(rest, me.id),
          { ...me, status: "waiting", comment },
        ),
        ...after,
      ]
    }
    case "return": {
      const target = nodes.findIndex((item) => item.id === action.nodeId)
      if (target < 0 || target >= index) return nodes
      const base = nodes[target]!
      const round = Math.max(...nodes.map(roundOf)) + 1
      const rest = [...nodes.slice(target, index + 1), ...after]
      // 一个节点退回过多次时，只重排最近的一轮
      const latest = latestNodes(rest)
      const again = rest
        .filter((item) => latest.get(baseId(item)) === item)
        .map((item) => ({
          ...item,
          id: `${baseId(item)}#${round}`,
          people: item.people
            // 转交、加签只对上一轮有效
            .filter((person) => !person.addedBy)
            .filter((person, i, list) => {
              const previous = list[i - 1]
              return !(
                previous?.status === "transferred" &&
                previous.target === person.name
              )
            })
            .map((person) => ({ ...pick(person), status: "waiting" as const })),
        }))
      return [
        ...before,
        closeNode(
          replace({ ...acted, status: "returned", target: base.title }),
        ),
        ...activate(again),
      ]
    }
  }
}

/** 只留身份信息，去掉上一次的处理结果。 */
function pick({ id, name, avatar, title }: ApprovalPerson): ApprovalPerson {
  return { id, name, avatar, title }
}

/** 多人加签时逐个处理，最后一个处理完再交回 `last`。 */
function chain(people: ApprovalPerson[], last?: string): ApprovalPerson[] {
  return people.map((person, i) => ({
    ...person,
    status: "waiting",
    resumes: people[i + 1]?.id ?? last,
  }))
}

/** 节点提前结束，还没处理的人不用再处理。 */
function closeNode(node: ApprovalNode): ApprovalNode {
  return {
    ...node,
    people: node.people.map((person) =>
      person.status === "pending" || person.status === "waiting"
        ? { ...person, status: "skipped" }
        : person,
    ),
  }
}

function advance(
  before: ApprovalNode[],
  node: ApprovalNode,
  after: ApprovalNode[],
): ApprovalNode[] {
  if (nodeStatus(node) === "approved")
    return [...before, closeNode(node), ...activate(after)]
  // 依次审批：没有人在处理时，轮到下一个
  if (!node.people.some((person) => person.status === "pending")) {
    const next = node.people.findIndex((person) => person.status === "waiting")
    node = {
      ...node,
      people: node.people.map((person, i) =>
        i === next ? { ...person, status: "pending" } : person,
      ),
    }
  }
  return [...before, node, ...after]
}

/** 让第一个节点开始。抄送立即完成，继续往后找到下一个审批。 */
function activate(nodes: ApprovalNode[]): ApprovalNode[] {
  const [node, ...rest] = nodes
  if (!node) return []
  if (node.kind === "copy")
    return [
      {
        ...node,
        people: node.people.map((person) => ({
          ...person,
          status: "approved",
        })),
      },
      ...activate(rest),
    ]
  return [
    {
      ...node,
      people: node.people.map((person, i) => ({
        ...person,
        status: node.mode === "sequence" && i > 0 ? "waiting" : "pending",
      })),
    },
    ...rest,
  ]
}

export {
  applyApprovalAction,
  availableActions,
  currentNode,
  nodeStatus,
  returnTargets,
  voters,
}
