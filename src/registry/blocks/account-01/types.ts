import type * as React from "react"

import type { FileUploadSlotProps } from "@/registry/ui/file-upload/file-upload"
import type { PhoneInputProps } from "@/registry/ui/phone-input/phone-input"
import type { RegionPickerProps } from "@/registry/ui/region-picker/region-picker"

import type { Account01Labels } from "./config"

type Account01Section = "profile" | "bindings" | "security" | "danger"
type Account01Contact = "phone" | "email"
type Account01SensitiveAction =
  | "change-phone"
  | "change-email"
  | "disable-authenticator"
  | "delete-passkey"
  | "regenerate-recovery-codes"
  | "revoke-other-sessions"
  | "delete-account"

type Account01Profile = {
  avatarUrl: string | null
  nickname: string
  username: string
  bio: string
  regionCode: string | null
  regionName?: string
  website: string
}

type Account01Data = {
  id: string
  createdAt: number
  profile: Account01Profile
  phone: string | null
  email: { address: string; verified: boolean } | null
  identity: { maskedName: string; number: string } | null
  password: { updatedAt: number; strength: 1 | 2 | 3 | 4 } | null
  authenticatorEnabled: boolean
  recoveryCodesRemaining: number
  deletionScheduledAt: number | null
}

type Account01Connection = {
  id: string
  name: string
  initials?: string
  connected: boolean
}

type Account01Passkey = {
  id: string
  name: string
  addedAt: number
  lastUsedAt: number | null
}

type Account01Session = {
  id: string
  device: string
  /** 设备类型，决定行首图标；不传按桌面设备显示 */
  deviceType?: "desktop" | "mobile" | "tablet"
  browser: string
  region: string
  ip: string
  lastActiveAt: number
  current?: boolean
}

type Account01Login = {
  id: string
  at: number
  device: string
  region: string
  unusual?: boolean
}

type Account01Callbacks = {
  onSaveProfile?: (profile: Account01Profile) => Promise<void>
  /** 上传完成后返回可保存到资料中的头像地址。 */
  onUploadAvatar?: (input: { file: File }) => Promise<string>
  onCheckUsername?: (input: {
    username: string
    signal: AbortSignal
  }) => Promise<boolean>
  onReauthenticate?: (action: Account01SensitiveAction) => Promise<boolean>
  onSendContactCode?: (input: {
    kind: Account01Contact
    value: string
  }) => Promise<void>
  onChangeContact?: (input: {
    kind: Account01Contact
    value: string
    code: string
  }) => Promise<void>
  onResendEmailVerification?: (input: { address: string }) => Promise<void>
  onConnect?: (input: { id: string }) => Promise<void>
  onDisconnect?: (input: { id: string }) => Promise<void>
  onStartVerification?: () => Promise<void>
  onChangePassword?: (input: {
    currentPassword: string
    newPassword: string
  }) => Promise<void>
  onStartAuthenticator?: () => Promise<{ secret: string }>
  onEnableAuthenticator?: (input: { code: string }) => Promise<void>
  onDisableAuthenticator?: () => Promise<void>
  onAddPasskey?: () => Promise<Account01Passkey>
  onRenamePasskey?: (input: { id: string; name: string }) => Promise<void>
  onDeletePasskey?: (input: { id: string }) => Promise<void>
  onRegenerateRecoveryCodes?: () => Promise<{ codes: string[] }>
  onRevokeSession?: (input: { id: string }) => Promise<void>
  onRevokeOtherSessions?: () => Promise<void>
  onPrepareExport?: () => Promise<{ id: string }>
  onDownloadExport?: (input: { id: string }) => Promise<void>
  /** 返回注销生效时间，单位为 Unix 毫秒。 */
  onScheduleDeletion?: (input: {
    username: string
    coolingOffDays: number
  }) => Promise<{ scheduledAt: number }>
  onCancelDeletion?: () => Promise<void>
}

type Account01Props = Omit<React.ComponentProps<"div">, "children"> &
  Account01Callbacks & {
    /** 受控账号数据。传入时由调用方在写入成功后更新。 */
    account?: Account01Data
    /** 非受控账号的初始值。省略时使用示例数据。 */
    defaultAccount?: Account01Data
    /** 受控登录设备。未传时使用示例数据并在区块内更新。 */
    sessions?: readonly Account01Session[]
    loginHistory?: readonly Account01Login[]
    passkeys?: readonly Account01Passkey[]
    connections?: readonly Account01Connection[]
    regions?: RegionPickerProps["regions"]
    section?: Account01Section
    defaultSection?: Account01Section
    onSectionChange?: (section: Account01Section) => void
    /** 界面时区固定为中国标准时间，可通过 locale 更改格式。 */
    locale?: string
    /** 注销确认时展示的天数，服务端回调返回实际生效时间。@default 15 */
    coolingOffDays?: number
    /** 验证码重发间隔，单位秒。@default 60 */
    resendSeconds?: number
    labels?: Partial<Account01Labels>
    controlLabels?: {
      avatar?: FileUploadSlotProps["labels"]
      phone?: PhoneInputProps["labels"]
      region?: RegionPickerProps["labels"]
    }
  }

export type {
  Account01Callbacks,
  Account01Connection,
  Account01Contact,
  Account01Data,
  Account01Login,
  Account01Passkey,
  Account01Profile,
  Account01Props,
  Account01Section,
  Account01SensitiveAction,
  Account01Session,
}
