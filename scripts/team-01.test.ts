import assert from "node:assert/strict"
import test from "node:test"
import { SAMPLE_TEAM } from "../src/registry/blocks/team-01/sample"
import {
  applyTeamAction,
  assignableRoles,
  blockReason,
  filterMembers,
  parseContacts,
  usedSeats,
  type TeamFilter,
} from "../src/registry/blocks/team-01/team"
import type { TeamMember, TeamRole } from "../src/registry/blocks/team-01/types"

const person = (id: string, role: TeamRole, status = "active") =>
  ({ id, role, status, departmentIds: [] }) as unknown as TeamMember
const meta = { invitedBy: "周明远", expiresAt: "2027-01-01" }

test("权限：动不了自己和同级，所有者除外", () => {
  const owner = person("1", "owner")
  const admin = person("2", "admin")
  const member = person("3", "member")
  assert.equal(blockReason(owner, person("9", "owner"), "remove"), null)
  assert.equal(blockReason(owner, owner, "role"), "self")
  assert.equal(blockReason(owner, owner, "remove"), "self")
  assert.equal(blockReason(owner, owner, "department"), null)
  assert.equal(blockReason(admin, member, "remove"), null)
  assert.equal(
    blockReason(admin, person("9", "admin"), "status"),
    "noPermission",
  )
  assert.equal(blockReason(admin, owner, "department"), "noPermission")
  assert.equal(blockReason(member, member, "department"), "noPermission")
  assert.equal(blockReason(undefined, member, "role"), "noPermission")
  assert.equal(
    blockReason(person("2", "admin", "suspended"), member, "role"),
    "noPermission",
  )
  assert.deepEqual(assignableRoles(admin), ["member", "guest"])
  assert.equal(assignableRoles(owner).length, 4)
  assert.deepEqual(assignableRoles(member), [])
})

test("解析粘贴的名单：分隔符、姓名、+86、去重、已加入和已邀请", () => {
  const parsed = parseContacts(
    `林晓 <LinXiao@example.com>\nnew@a.com, NEW@a.com；+86 138 0013 8022
138-0013-8021\tabc、legal@partner.example.com 12345678901`,
    SAMPLE_TEAM,
  )
  assert.deepEqual(parsed, {
    // 已失效的邀请可以重新邀请
    ready: ["new@a.com", "13800138022", "legal@partner.example.com"],
    members: ["linxiao@example.com"],
    invites: ["13800138021"],
    invalid: ["abc", "12345678901"],
  })
  assert.deepEqual(parseContacts("  \n ", SAMPLE_TEAM).ready, [])
  assert.deepEqual(
    parseContacts("13800138001 13800138002", SAMPLE_TEAM).ready.length,
    2,
  )
})

test("席位不计停用成员和失效邀请", () => {
  assert.equal(usedSeats(SAMPLE_TEAM), 25)
  const invited = applyTeamAction(
    SAMPLE_TEAM,
    {
      type: "invite",
      contacts: ["legal@partner.example.com", "a@b.cc"],
      role: "guest",
      departmentIds: [],
    },
    meta,
  )
  assert.equal(invited.invites.length, 4)
  assert.equal(usedSeats(invited), 27)
  const suspended = applyTeamAction(
    SAMPLE_TEAM,
    { type: "suspend", ids: ["u1005"] },
    meta,
  )
  assert.equal(usedSeats(suspended), 24)
  assert.equal(
    usedSeats(applyTeamAction(SAMPLE_TEAM, { type: "resend", id: "i3" }, meta)),
    26,
  )
})

test("调整部门可以追加或替换，不影响其他人和角色", () => {
  const update = (departmentMode: "add" | "replace") =>
    applyTeamAction(
      SAMPLE_TEAM,
      {
        type: "update",
        ids: ["u1006"],
        departmentIds: ["hr", "design"],
        departmentMode,
      },
      meta,
    )
  const find = (data: typeof SAMPLE_TEAM, id: string) =>
    data.members.find((member) => member.id === id)!
  assert.deepEqual(find(update("add"), "u1006").departmentIds, [
    "design",
    "product",
    "hr",
  ])
  assert.deepEqual(find(update("replace"), "u1006").departmentIds, [
    "hr",
    "design",
  ])
  assert.equal(find(update("add"), "u1006").role, "member")
  assert.equal(find(update("add"), "u1007"), find(SAMPLE_TEAM, "u1007"))
})

test("筛选：拼音、部门含下级、条件取交集、从未登录排最早", () => {
  const base: TeamFilter = {
    keyword: "",
    status: null,
    roles: [],
    departmentIds: [],
    sort: null,
  }
  const names = (patch: Partial<TeamFilter>) =>
    filterMembers(SAMPLE_TEAM, { ...base, ...patch }).map((item) => item.name)
  assert.deepEqual(names({ keyword: "zym" }), ["赵一鸣"])
  assert.deepEqual(names({ keyword: "LINXIAO@" }), ["林晓"])
  assert.equal(names({ departmentIds: ["rd"] }).length, 10)
  assert.deepEqual(names({ departmentIds: ["product"], status: "suspended" }), [
    "顾南",
  ])
  assert.deepEqual(names({ departmentIds: ["product"], roles: ["guest"] }), [
    "秦川",
  ])
  assert.equal(
    names({ sort: { field: "lastActiveAt", desc: false } })[0],
    "程诺",
  )
  assert.equal(
    names({ sort: { field: "lastActiveAt", desc: true } })[0],
    "王思远",
  )
})
