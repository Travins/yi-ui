import type { TeamRole, TeamStatus } from "./types"

/** 数字越大权限越高 */
const ROLE_RANK: Record<TeamRole, number> = {
  guest: 0,
  member: 1,
  admin: 2,
  owner: 3,
}
const ROLES: TeamRole[] = ["owner", "admin", "member", "guest"]
const STATUSES: TeamStatus[] = ["active", "suspended"]
const ROLE_NAMES: Record<TeamRole, string> = {
  owner: "所有者",
  admin: "管理员",
  member: "成员",
  guest: "访客",
}
const ROLE_NOTES: Record<TeamRole, string> = {
  owner: "拥有全部权限，可以管理其他所有者和管理员",
  admin: "可以邀请、停用和移除成员与访客",
  member: "可以使用团队的全部内容",
  guest: "只能查看分享给自己的内容",
}
const STATUS_NAMES: Record<TeamStatus, string> = {
  active: "正常",
  suspended: "已停用",
}

const DEFAULT_LABELS = {
  title: "团队成员",
  description: "管理谁能进入团队、属于哪个部门、能做什么。",
  roleNames: ROLE_NAMES,
  roleNotes: ROLE_NOTES,
  statusNames: STATUS_NAMES,
  you: "你",
  seats: "席位",
  seatsLeft: (left: number) => (left > 0 ? `还可加入 ${left} 人` : "已用完"),
  seatsUnlimited: "不限席位",
  managers: "所有者与管理员",
  suspendedCount: "已停用",
  suspendedNote: "不占席位",
  managersNote: "可以管理成员",
  views: "查看范围",
  members: "成员",
  invites: "待加入",
  // 列表
  list: "成员列表",
  search: "姓名、拼音、邮箱或手机号",
  searchField: "搜索成员",
  name: "姓名",
  status: "状态",
  allStatuses: "全部状态",
  role: "角色",
  allRoles: "全部角色",
  department: "部门",
  allDepartments: "全部部门",
  noDepartment: "未分配部门",
  joinedAt: "加入日期",
  lastActiveAt: "最近活跃",
  neverActive: "从未登录",
  contact: "联系方式",
  position: "岗位",
  rowActions: "{name} 的操作",
  open: "查看与编辑",
  openMember: (name: string) => `查看${name}`,
  copyContact: "复制联系方式",
  copied: (count: number) => `已复制 ${count} 个联系方式`,
  copyFailed: "复制失败，请手动复制",
  // 详情
  detailDescription: "成员资料与权限",
  profile: "资料",
  access: "部门与角色",
  account: "账号",
  save: "保存修改",
  saved: "已保存",
  self: "这是你自己的账号，不能修改自己的角色，也不能停用或移除自己。",
  noPermission: "你的角色不能管理这位成员。",
  // 邀请
  invite: "邀请成员",
  inviteDescription: "填写邮箱或手机号，对方接受邀请后加入团队。",
  contacts: "邮箱或手机号",
  contactsPlaceholder: "每行一个，也可以用逗号隔开，支持从表格粘贴",
  contactsRequired: "请填写至少一个可以邀请的邮箱或手机号",
  contactsInvalid: (items: string[]) => `无法识别：${items.join("、")}`,
  contactsReady: (count: number) => `将邀请 ${count} 人`,
  contactsSkipped: (members: number, invites: number) =>
    [members && `${members} 人已在团队中`, invites && `${invites} 人已邀请过`]
      .filter(Boolean)
      .join("，") + "，将跳过",
  seatsExceeded: (left: number) =>
    left > 0
      ? `席位不够，最多还能邀请 ${left} 人`
      : "席位已用完，请先停用或移除成员",
  sendInvites: "发送邀请",
  invited: (count: number) => `已邀请 ${count} 人`,
  invitedBy: (name: string) => `${name}邀请`,
  expiresAt: (date: string) => `${date} 失效`,
  expired: "已失效",
  resend: "重新发送",
  resendTo: (contact: string) => `重新发送给 ${contact}`,
  resent: "已重新发送",
  revoke: "撤回",
  revokeOf: (contact: string) => `撤回发给 ${contact} 的邀请`,
  revoked: "已撤回邀请",
  noInvites: "没有等待加入的邀请",
  // 批量
  editDepartment: "调整部门",
  editRole: "修改角色",
  editPeople: (count: number) => `将修改 ${count} 人`,
  departmentMode: "方式",
  replaceDepartment: "改为所选部门",
  addDepartment: "追加所选部门",
  departmentRequired: "请选择部门",
  skipped: (count: number) => `另有 ${count} 人不能操作，将跳过`,
  updated: (count: number) => `已修改 ${count} 人`,
  // 停用、恢复、移除
  suspend: "停用",
  suspendTitle: (names: string) => `停用${names}？`,
  suspendDescription:
    "停用后立即退出登录，不再占用席位。资料和内容会保留，可以随时恢复。",
  suspended: (count: number) => `已停用 ${count} 人`,
  restore: "恢复",
  restoreTitle: (names: string) => `恢复${names}？`,
  restoreDescription:
    "恢复后可以重新登录，部门和角色与停用前一致，并占用席位。",
  restoreExceeded: "席位不够，请先增加席位或停用其他成员",
  restored: (count: number) => `已恢复 ${count} 人`,
  remove: "移除",
  removeTitle: (names: string) => `从团队移除${names}？`,
  removeDescription: "移除后无法恢复，再次加入需要重新邀请。",
  handover: "交接给",
  handoverDescription: "名下的文档、待办和审批会转给 TA",
  handoverRequired: "请选择交接人",
  removed: (count: number) => `已移除 ${count} 人`,
  names: (name: string, count: number) =>
    count > 1 ? `「${name}」等 ${count} 人` : `「${name}」`,
  cancel: "取消",
  busy: "正在提交…",
  error: "操作失败，请重试",
}

export { DEFAULT_LABELS, ROLE_RANK, ROLES, STATUSES }
