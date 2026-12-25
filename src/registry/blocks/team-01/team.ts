import { createOrgIndex, matchName } from "@/registry/ui/member-picker/org"
import { ROLE_RANK, ROLES } from "./config"
import type {
  TeamAction,
  TeamData,
  TeamInvite,
  TeamMember,
  TeamRole,
  TeamStatus,
} from "./types"

type Operation = "department" | "role" | "status" | "remove"

/** 不能操作时返回原因。自己动不了自己、同级动不了同级，团队里就总会留下一位所有者。 */
function blockReason(
  viewer: TeamMember | undefined,
  target: TeamMember,
  operation: Operation,
): "self" | "noPermission" | null {
  if (!viewer || viewer.status !== "active") return "noPermission"
  if (ROLE_RANK[viewer.role] < ROLE_RANK.admin) return "noPermission"
  if (viewer.id === target.id) return operation === "department" ? null : "self"
  if (viewer.role !== "owner" && ROLE_RANK[target.role] >= ROLE_RANK.admin)
    return "noPermission"
  return null
}

function canInvite(viewer: TeamMember | undefined) {
  return assignableRoles(viewer).length > 0
}

/** 只能授予比自己低的角色，所有者可以再指定所有者。 */
function assignableRoles(viewer: TeamMember | undefined): TeamRole[] {
  if (!viewer || viewer.status !== "active") return []
  if (viewer.role === "owner") return ROLES
  if (viewer.role === "admin") return ["member", "guest"]
  return []
}

/** 停用的成员和失效的邀请不占席位。 */
function usedSeats({ members, invites }: TeamData) {
  return (
    members.filter((member) => member.status === "active").length +
    invites.filter((invite) => !invite.expired).length
  )
}

const EMAIL = /^[^\s@<>]+@[^\s@.<>]+(?:\.[^\s@.<>]+)+$/
const PHONE = /^(?:\+?86)?(1[3-9]\d{9})$/

/** 统一成可以比较的形式：邮箱小写，手机号去掉 +86 和分隔符。认不出时返回 null。 */
function normalizeContact(value: string) {
  const text = value.trim()
  if (EMAIL.test(text)) return text.toLowerCase()
  return PHONE.exec(text.replace(/[\s-]/g, ""))?.[1] ?? null
}

type ParsedContacts = {
  /** 可以邀请的，已去重 */
  ready: string[]
  /** 已经在团队里的 */
  members: string[]
  /** 已经邀请过、还没失效的 */
  invites: string[]
  invalid: string[]
}

/** 解析粘贴进来的名单。支持换行、逗号、分号、制表符，以及「姓名 <邮箱>」。 */
function parseContacts(
  text: string,
  data: Pick<TeamData, "members" | "invites">,
): ParsedContacts {
  const joined = new Set(
    data.members.flatMap((member) =>
      [member.email, member.phone].map(
        (item) => item && normalizeContact(item),
      ),
    ),
  )
  const invited = new Set(
    data.invites
      .filter((invite) => !invite.expired)
      .map((invite) => normalizeContact(invite.contact)),
  )
  const result: ParsedContacts = {
    ready: [],
    members: [],
    invites: [],
    invalid: [],
  }
  const tokens = text
    // 「林晓 <lin@example.com>」只留邮箱
    .replace(/[^,，;；\n\t<>]*<([^<>\n]+)>/g, " $1 ")
    // 手机号里的空格和短横不是分隔符
    .replace(/(\+86)[ -]?(?=1)/g, "$1")
    .replace(/(1\d{2})[ -](\d{4})[ -](\d{4})(?!\d)/g, "$1$2$3")
    .split(/[\s,，;；、]+/)
    .filter(Boolean)
  const seen = new Set<string>()
  for (const token of tokens) {
    const contact = normalizeContact(token)
    const key = contact ?? token
    if (seen.has(key)) continue
    seen.add(key)
    if (!contact) result.invalid.push(token)
    else if (joined.has(contact)) result.members.push(contact)
    else if (invited.has(contact)) result.invites.push(contact)
    else result.ready.push(contact)
  }
  return result
}

/** 没有接口、或接口不返回最新数据时，按操作更新本地数据。 */
function applyTeamAction(
  data: TeamData,
  action: TeamAction,
  { invitedBy, expiresAt }: { invitedBy: string; expiresAt: string },
): TeamData {
  switch (action.type) {
    case "invite": {
      const contacts = new Set(action.contacts)
      const added: TeamInvite[] = action.contacts.map((contact) => ({
        id: contact,
        contact,
        role: action.role,
        departmentIds: action.departmentIds,
        invitedBy,
        expiresAt,
      }))
      return {
        ...data,
        // 重新邀请已失效的人时，替换掉旧的那条
        invites: [
          ...added,
          ...data.invites.filter((invite) => !contacts.has(invite.contact)),
        ],
      }
    }
    case "resend":
      return {
        ...data,
        invites: data.invites.map((invite) =>
          invite.id === action.id
            ? { ...invite, expiresAt, expired: false }
            : invite,
        ),
      }
    case "revoke":
      return {
        ...data,
        invites: data.invites.filter((invite) => invite.id !== action.id),
      }
    case "remove": {
      const removed = new Set(action.ids)
      return {
        ...data,
        members: data.members.filter((member) => !removed.has(member.id)),
      }
    }
    case "suspend":
    case "restore":
      return patchMembers(data, action.ids, () => ({
        status: action.type === "suspend" ? "suspended" : "active",
      }))
    case "update":
      return patchMembers(data, action.ids, (member) => ({
        role: action.role ?? member.role,
        departmentIds: !action.departmentIds
          ? member.departmentIds
          : action.departmentMode === "add"
            ? [...new Set([...member.departmentIds, ...action.departmentIds])]
            : action.departmentIds,
      }))
  }
}

function patchMembers(
  data: TeamData,
  ids: string[],
  patch: (member: TeamMember) => Partial<TeamMember>,
): TeamData {
  const targets = new Set(ids)
  return {
    ...data,
    members: data.members.map((member) =>
      targets.has(member.id) ? { ...member, ...patch(member) } : member,
    ),
  }
}

/** 邀请七天后失效，返回本地日期 YYYY-MM-DD。 */
function inviteExpiry() {
  const date = new Date()
  date.setDate(date.getDate() + 7)
  return new Intl.DateTimeFormat("en-CA").format(date)
}

type TeamFilter = {
  keyword: string
  status: TeamStatus | null
  roles: TeamRole[]
  /** 包含下级部门 */
  departmentIds: string[]
  sort: { field: "joinedAt" | "lastActiveAt"; desc: boolean } | null
}

function filterMembers(data: TeamData, filter: TeamFilter) {
  const org = createOrgIndex({ departments: data.departments })
  const query = filter.keyword.trim().toLocaleLowerCase()
  const departments = new Set(filter.departmentIds)
  const rows = data.members.filter(
    (member) =>
      (!filter.status || member.status === filter.status) &&
      (!filter.roles.length || filter.roles.includes(member.role)) &&
      (!departments.size ||
        member.departmentIds.some((id) =>
          org.departments
            .get(id)
            ?.path.some((node) => departments.has(node.id)),
        )) &&
      (!query ||
        matchName(query, member, [
          member.email ?? "",
          member.phone ?? "",
          member.title ?? "",
        ])),
  )
  const { sort } = filter
  if (!sort) return rows
  // 从未登录的排在最早
  return rows.sort((a, b) => {
    const x = a[sort.field] ?? ""
    const y = b[sort.field] ?? ""
    return (x < y ? -1 : x > y ? 1 : 0) * (sort.desc ? -1 : 1)
  })
}

export {
  applyTeamAction,
  assignableRoles,
  blockReason,
  canInvite,
  filterMembers,
  inviteExpiry,
  normalizeContact,
  parseContacts,
  usedSeats,
}
export type { Operation, ParsedContacts, TeamFilter }
