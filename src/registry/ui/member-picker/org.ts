import type {
  MemberPickerData,
  MemberPickerDepartment,
  MemberPickerMember,
  MemberPickerSelect,
} from "./types"

type Department = {
  node: MemberPickerDepartment
  /** 从顶级部门到自己 */
  path: MemberPickerDepartment[]
  children: MemberPickerDepartment[]
  /** 直属成员 */
  members: MemberPickerMember[]
}

type OrgIndex = {
  roots: MemberPickerDepartment[]
  /** 没有部门，或部门 ID 对不上的成员 */
  unassigned: MemberPickerMember[]
  departments: Map<string, Department>
  members: Map<string, MemberPickerMember>
  /** 部门及全部下级的成员，兼任的人只算一次 */
  reach: (departmentId: string) => MemberPickerMember[]
}

type CheckState = boolean | "mixed"

type Match = {
  /** 越小越靠前 */
  score: number
  /** 名称里要高亮的字，左闭右开 */
  range?: [number, number]
}

type SearchResult =
  | { type: "department"; node: MemberPickerDepartment; match: Match }
  | { type: "member"; node: MemberPickerMember; match: Match }

function createOrgIndex(data: MemberPickerData): OrgIndex {
  const departments = new Map<string, Department>()
  const members = new Map<string, MemberPickerMember>()
  const unassigned: MemberPickerMember[] = []

  function visit(
    nodes: MemberPickerDepartment[],
    parents: MemberPickerDepartment[],
  ) {
    for (const node of nodes) {
      const path = [...parents, node]
      const children = node.children ?? []
      departments.set(node.id, { node, path, children, members: [] })
      visit(children, path)
    }
  }
  visit(data.departments, [])

  for (const member of data.members ?? []) {
    members.set(member.id, member)
    const owners = new Set(
      member.departmentIds.filter((id) => departments.has(id)),
    )
    for (const id of owners) departments.get(id)!.members.push(member)
    if (!owners.size) unassigned.push(member)
  }
  // 只有一家公司时会直接进入它，散落的成员要跟着放进去才看得到
  const only = data.departments.length === 1 ? data.departments[0]! : null
  if (only) departments.get(only.id)!.members.push(...unassigned.splice(0))

  const cache = new Map<string, MemberPickerMember[]>()
  function reach(id: string): MemberPickerMember[] {
    const cached = cache.get(id)
    if (cached) return cached
    const department = departments.get(id)
    const all = new Set(department?.members)
    for (const child of department?.children ?? [])
      for (const member of reach(child.id)) all.add(member)
    const result = [...all]
    cache.set(id, result)
    return result
  }

  return { roots: data.departments, unassigned, departments, members, reach }
}

function memberState(ids: Set<string>, members: MemberPickerMember[]) {
  // 不能勾选的人不影响「全选」，否则有一个人停用就永远勾不满
  const open = members.filter((member) => !member.disabled)
  const count = open.filter((member) => ids.has(member.id)).length
  const state: CheckState =
    open.length > 0 && count === open.length
      ? true
      : count > 0
        ? "mixed"
        : false
  return { state, open }
}

/** 选部门时，上级已选中就等于包含了自己 */
function isCovered(org: OrgIndex, ids: Set<string>, departmentId: string) {
  const path = org.departments.get(departmentId)?.path ?? []
  return path.slice(0, -1).some((node) => ids.has(node.id))
}

function hasSelectedChild(
  org: OrgIndex,
  ids: Set<string>,
  departmentId: string,
): boolean {
  return (org.departments.get(departmentId)?.children ?? []).some(
    (child) => ids.has(child.id) || hasSelectedChild(org, ids, child.id),
  )
}

/** 勾选或取消一组成员：没选满就补齐，选满了就全部取消。 */
function toggleMembers(
  value: string[],
  members: MemberPickerMember[],
): string[] {
  const { state, open } = memberState(new Set(value), members)
  if (state === true) {
    const removed = new Set(open.map((member) => member.id))
    return value.filter((id) => !removed.has(id))
  }
  return [...new Set([...value, ...open.map((member) => member.id)])]
}

/** 选中上级后，已选的下级不再单独保留。 */
function toggleDepartment(
  org: OrgIndex,
  value: string[],
  departmentId: string,
): string[] {
  if (value.includes(departmentId))
    return value.filter((id) => id !== departmentId)
  return [
    ...value.filter(
      (id) =>
        !org.departments
          .get(id)
          ?.path.some((ancestor) => ancestor.id === departmentId),
    ),
    departmentId,
  ]
}

/** 依次匹配名称、拼音、首字母和额外的搜索词。拼音只从音节开头匹配。 */
function matchName(
  query: string,
  { name, pinyin }: { name: string; pinyin?: string },
  keywords: string[] = [],
): Match | null {
  const at = name.toLocaleLowerCase().indexOf(query)
  if (at >= 0)
    return { score: at === 0 ? 0 : 1, range: [at, at + query.length] }

  const compact = query.replace(/[\s']/g, "")
  if (!compact) return null
  const syllables = pinyin?.toLocaleLowerCase().split(/\s+/) ?? []
  // 音节数和字数对得上，才能把拼音的命中位置换算成字
  const aligned = syllables.length === [...name].length
  for (let start = 0; start < syllables.length; start++) {
    const rest = syllables.slice(start)
    let size = 0
    if (
      rest
        .map((syllable) => syllable[0])
        .join("")
        .startsWith(compact)
    )
      size = compact.length
    else if (rest.join("").startsWith(compact)) {
      let length = 0
      while (length < compact.length) length += rest[size++]!.length
    }
    if (size)
      return {
        score: start === 0 ? 2 : 3,
        range: aligned ? [start, start + size] : undefined,
      }
  }
  return keywords.some((word) => word.toLocaleLowerCase().includes(query))
    ? { score: 4 }
    : null
}

function searchOrg(
  org: OrgIndex,
  input: string,
  select: MemberPickerSelect,
): SearchResult[] {
  const query = input.trim().toLocaleLowerCase()
  if (!query) return []
  const departments: SearchResult[] = []
  const members: SearchResult[] = []
  for (const { node } of org.departments.values()) {
    const match = matchName(query, node)
    if (match) departments.push({ type: "department", node, match })
  }
  if (select === "member")
    for (const node of org.members.values()) {
      const match = matchName(query, node, node.keywords)
      if (match) members.push({ type: "member", node, match })
    }
  const byScore = (a: SearchResult, b: SearchResult) =>
    a.match.score - b.match.score
  // 选人时人排在前面，部门只是用来缩小范围
  return [...members.sort(byScore), ...departments.sort(byScore)]
}

/** 部门路径。只有一家公司时省略公司名，每一行都写就成了噪音。 */
function formatPath(org: OrgIndex, path: MemberPickerDepartment[]) {
  const visible =
    org.roots.length === 1 && path.length > 1 ? path.slice(1) : path
  return visible.map((node) => node.name).join(" / ")
}

function memberPath(org: OrgIndex, member: MemberPickerMember) {
  const id = member.departmentIds.find((item) => org.departments.has(item))
  return id ? formatPath(org, org.departments.get(id)!.path) : ""
}

/** 头像文字：中文名取姓，两个字在小头像里会挤满；其余取首字母。 */
function initials(name: string) {
  const trimmed = name.trim()
  if (/^\p{Script=Han}/u.test(trimmed)) return [...trimmed][0]!
  return trimmed
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? "")
    .join("")
    .toLocaleUpperCase()
}

export {
  createOrgIndex,
  formatPath,
  hasSelectedChild,
  initials,
  isCovered,
  matchName,
  memberPath,
  memberState,
  searchOrg,
  toggleDepartment,
  toggleMembers,
}
export type { CheckState, OrgIndex, SearchResult }
