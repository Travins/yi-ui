import { DAY_MS } from "./config"
import type { Account01Callbacks } from "./types"

async function simulate(action: string) {
  console.info(`[account-01] ${action}`)
  await new Promise<void>((resolve) => setTimeout(resolve, 420))
}

const SAMPLE_ACTIONS = {
  onSaveProfile: () => simulate("onSaveProfile"),
  onUploadAvatar: async ({ file }) => {
    await simulate("onUploadAvatar")
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.addEventListener("load", () => resolve(String(reader.result)))
      reader.addEventListener("error", () => reject(reader.error))
      reader.readAsDataURL(file)
    })
  },
  onCheckUsername: async () => {
    await simulate("onCheckUsername")
    return true
  },
  onReauthenticate: async () => true,
  onSendContactCode: () => simulate("onSendContactCode"),
  onChangeContact: () => simulate("onChangeContact"),
  onResendEmailVerification: () => simulate("onResendEmailVerification"),
  onConnect: () => simulate("onConnect"),
  onDisconnect: () => simulate("onDisconnect"),
  onStartVerification: () => simulate("onStartVerification"),
  onChangePassword: () => simulate("onChangePassword"),
  onStartAuthenticator: async () => {
    await simulate("onStartAuthenticator")
    return { secret: "JBSWY3DPEHPK3PXP" }
  },
  onEnableAuthenticator: () => simulate("onEnableAuthenticator"),
  onDisableAuthenticator: () => simulate("onDisableAuthenticator"),
  onAddPasskey: async () => {
    await simulate("onAddPasskey")
    return {
      id: crypto.randomUUID(),
      name: "新通行密钥",
      addedAt: Date.now(),
      lastUsedAt: null,
    }
  },
  onRenamePasskey: () => simulate("onRenamePasskey"),
  onDeletePasskey: () => simulate("onDeletePasskey"),
  onRegenerateRecoveryCodes: async () => {
    await simulate("onRegenerateRecoveryCodes")
    return {
      codes: Array.from({ length: 8 }, (_, index) => `DEMO-000${index + 1}`),
    }
  },
  onRevokeSession: () => simulate("onRevokeSession"),
  onRevokeOtherSessions: () => simulate("onRevokeOtherSessions"),
  onPrepareExport: async () => {
    await simulate("onPrepareExport")
    return { id: "account-sample" }
  },
  onDownloadExport: () => simulate("onDownloadExport"),
  onScheduleDeletion: async ({ coolingOffDays }) => {
    await simulate("onScheduleDeletion")
    return { scheduledAt: Date.now() + coolingOffDays * DAY_MS }
  },
  onCancelDeletion: () => simulate("onCancelDeletion"),
} satisfies Required<Account01Callbacks>

export { SAMPLE_ACTIONS }
