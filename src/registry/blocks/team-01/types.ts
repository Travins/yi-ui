import type * as React from "react"
import type { DataTableLabels } from "@/registry/blocks/data-table-01/types"
import type { BarSelectLabels } from "@/registry/ui/bar-select/types"
import type {
  MemberPickerDepartment,
  MemberPickerLabels,
} from "@/registry/ui/member-picker/member-picker"
import type { DEFAULT_LABELS } from "./config"

type TeamRole = "owner" | "admin" | "member" | "guest"
type TeamStatus = "active" | "suspended"
type TeamDepartment = MemberPickerDepartment
type TeamMember = {
  id: string
  name: string
  /** 音节用空格隔开的全拼，用于拼音搜索 */
  pinyin?: string
  avatar?: string
  title?: string
  email?: string
  phone?: string
  departmentIds: string[]
  role: TeamRole
  status: TeamStatus
  /** 本地日期 YYYY-MM-DD */
  joinedAt: string
  /** 本地时间 YYYY-MM-DD HH:mm；从未登录时省略 */
  lastActiveAt?: string
}
type TeamInvite = {
  id: string
  /** 邮箱或手机号 */
  contact: string
  role: TeamRole
  departmentIds: string[]
  /** 邀请人姓名 */
  invitedBy: string
  /** 失效日期 YYYY-MM-DD */
  expiresAt: string
  /** 已失效的邀请不占席位，可以重新发送 */
  expired?: boolean
}
type TeamData = {
  departments: TeamDepartment[]
  members: TeamMember[]
  invites: TeamInvite[]
}
type TeamAction =
  | {
      type: "invite"
      contacts: string[]
      role: TeamRole
      departmentIds: string[]
    }
  | { type: "resend"; id: string }
  | { type: "revoke"; id: string }
  | {
      type: "update"
      ids: string[]
      role?: TeamRole
      departmentIds?: string[]
      /** `add` 保留原部门，`replace` 改为所选部门 */
      departmentMode?: "add" | "replace"
    }
  | { type: "suspend"; ids: string[] }
  | { type: "restore"; ids: string[] }
  | {
      type: "remove"
      ids: string[]
      /** 接手工作内容的成员 ID */
      handoverTo?: string
    }
type TeamLabels = typeof DEFAULT_LABELS
type Team01Props = Omit<React.ComponentProps<"div">, "onChange"> & {
  /** 受控的团队数据 */
  data?: TeamData
  /** 初始数据，省略时使用示例团队 */
  defaultData?: TeamData
  /** 操作成功后的最新数据 */
  onDataChange?: (data: TeamData) => void
  /** 当前登录成员的 ID，决定能操作谁、能授予什么角色 */
  currentUserId?: string
  /** 席位总数，省略时不限制 */
  seats?: number
  /**
   * 移除成员时要求选择交接人
   * @default true
   */
  handover?: boolean
  /** 提交操作。返回最新数据时直接采用，不返回时按操作在本地更新；抛出的 `Error.message` 会显示在当前表单 */
  onAction?: (action: TeamAction) => Promise<TeamData | void>
  labels?: Partial<TeamLabels> & {
    table?: Partial<DataTableLabels>
    select?: Partial<BarSelectLabels>
    picker?: Partial<MemberPickerLabels>
  }
}

export type {
  Team01Props,
  TeamAction,
  TeamData,
  TeamDepartment,
  TeamInvite,
  TeamLabels,
  TeamMember,
  TeamRole,
  TeamStatus,
}
