"use client"

import { useEffect, useId, useRef, useState } from "react"

import { AlertDialogCancel } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useControllableState } from "@/registry/hooks/use-controllable-state"
import {
  GridContainer,
  GridSection,
  GridSeparator,
} from "@/registry/ui/grid-layout/grid-layout"

import { Account01Bindings } from "./bindings"
import {
  DEFAULT_LABELS,
  SAMPLE_ACCOUNT,
  SAMPLE_CONNECTIONS,
  SAMPLE_HISTORY,
  SAMPLE_PASSKEYS,
  SAMPLE_SESSIONS,
} from "./config"
import { Account01Context } from "./context"
import { Account01Danger } from "./danger"
import { Account01Confirm, footerClass } from "./parts"
import { Account01ProfileForm } from "./profile"
import { SAMPLE_ACTIONS } from "./sample-actions"
import { Account01Security } from "./security"
import { Account01Nav, Account01Panel, Account01Summary } from "./sheet"
import type {
  Account01Contact,
  Account01Props,
  Account01Section,
} from "./types"

// 未传 regions 时只放示例账号所在地区，保证默认渲染能显示
const SAMPLE_REGIONS = [{ code: "330106", name: "浙江省 / 杭州市 / 西湖区" }]

/** 管理账号资料、绑定、安全凭据和注销。传入数据时由调用方更新写入结果。 */
function Account01({
  account: accountProp,
  defaultAccount = SAMPLE_ACCOUNT,
  sessions: sessionsProp,
  passkeys: passkeysProp,
  connections: connectionsProp,
  loginHistory = SAMPLE_HISTORY,
  regions = SAMPLE_REGIONS,
  section: sectionProp,
  defaultSection = "profile",
  onSectionChange,
  locale = "zh-CN",
  coolingOffDays = 15,
  resendSeconds = 60,
  labels: overrides,
  controlLabels,
  onSaveProfile = SAMPLE_ACTIONS.onSaveProfile,
  onUploadAvatar = SAMPLE_ACTIONS.onUploadAvatar,
  onCheckUsername = SAMPLE_ACTIONS.onCheckUsername,
  onReauthenticate = SAMPLE_ACTIONS.onReauthenticate,
  onSendContactCode = SAMPLE_ACTIONS.onSendContactCode,
  onChangeContact = SAMPLE_ACTIONS.onChangeContact,
  onResendEmailVerification = SAMPLE_ACTIONS.onResendEmailVerification,
  onConnect = SAMPLE_ACTIONS.onConnect,
  onDisconnect = SAMPLE_ACTIONS.onDisconnect,
  onStartVerification = SAMPLE_ACTIONS.onStartVerification,
  onChangePassword = SAMPLE_ACTIONS.onChangePassword,
  onStartAuthenticator = SAMPLE_ACTIONS.onStartAuthenticator,
  onEnableAuthenticator = SAMPLE_ACTIONS.onEnableAuthenticator,
  onDisableAuthenticator = SAMPLE_ACTIONS.onDisableAuthenticator,
  onAddPasskey = SAMPLE_ACTIONS.onAddPasskey,
  onRenamePasskey = SAMPLE_ACTIONS.onRenamePasskey,
  onDeletePasskey = SAMPLE_ACTIONS.onDeletePasskey,
  onRegenerateRecoveryCodes = SAMPLE_ACTIONS.onRegenerateRecoveryCodes,
  onRevokeSession = SAMPLE_ACTIONS.onRevokeSession,
  onRevokeOtherSessions = SAMPLE_ACTIONS.onRevokeOtherSessions,
  onPrepareExport = SAMPLE_ACTIONS.onPrepareExport,
  onDownloadExport = SAMPLE_ACTIONS.onDownloadExport,
  onScheduleDeletion = SAMPLE_ACTIONS.onScheduleDeletion,
  onCancelDeletion = SAMPLE_ACTIONS.onCancelDeletion,
  className,
  ...props
}: Account01Props) {
  const labels = { ...DEFAULT_LABELS, ...overrides }
  const [account, updateAccount] = useControllableState({
    prop: accountProp,
    defaultProp: defaultAccount,
  })
  const [sessions, updateSessions] = useControllableState({
    prop: sessionsProp,
    defaultProp: SAMPLE_SESSIONS,
  })
  const [passkeys, updatePasskeys] = useControllableState({
    prop: passkeysProp,
    defaultProp: SAMPLE_PASSKEYS,
  })
  const [connections, updateConnections] = useControllableState({
    prop: connectionsProp,
    defaultProp: SAMPLE_CONNECTIONS,
  })
  const [section, setSection] = useControllableState({
    prop: sectionProp,
    defaultProp: defaultSection,
    onChange: onSectionChange,
  })
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [contactDeadlines, setContactDeadlines] = useState({
    phone: 0,
    email: 0,
  })
  const [exportId, setExportId] = useState<string | null>(null)
  const [leaving, setLeaving] = useState<{
    section: Account01Section
    target?: string
  } | null>(null)
  const [focus, setFocus] = useState<{
    section: Account01Section
    target: string
  } | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  const headingId = useId()
  const hasUnsaved = section === "profile" && dirty

  useEffect(() => {
    if (!hasUnsaved) return
    function beforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener("beforeunload", beforeUnload)
    return () => window.removeEventListener("beforeunload", beforeUnload)
  }, [hasUnsaved])

  useEffect(() => {
    if (focus?.section !== section) return
    const frame = requestAnimationFrame(() => {
      const field = panel.current?.querySelector<HTMLElement>(
        `[data-account-focus="${focus.target}"]`,
      )
      const control = field?.querySelector<HTMLElement>("button:not(:disabled)")
      const destination = control ?? field
      destination?.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [focus, section])

  function go(next: Account01Section, target = "heading") {
    setSection(next)
    setFocus({ section: next, target })
  }

  function navigate(next: Account01Section, target?: string) {
    if (section === next && !target) return
    if (section !== next && section === "profile" && saving) return
    if (section !== next && hasUnsaved) {
      setLeaving({ section: next, target })
      return
    }
    go(next, target)
  }

  return (
    <Account01Context.Provider
      value={{
        account,
        labels,
        locale,
        controlLabels,
        contactDeadlines,
        setContactDeadline: (kind: Account01Contact, deadline: number) => {
          setContactDeadlines((previous) => ({ ...previous, [kind]: deadline }))
        },
        connections,
        sessions,
        passkeys,
        navigate,
        updateAccount,
        updateConnections,
        updateSessions,
        updatePasskeys,
        callbacks: {
          onSaveProfile,
          onUploadAvatar,
          onCheckUsername,
          onReauthenticate,
          onSendContactCode,
          onChangeContact,
          onResendEmailVerification,
          onConnect,
          onDisconnect,
          onStartVerification,
          onChangePassword,
          onStartAuthenticator,
          onEnableAuthenticator,
          onDisableAuthenticator,
          onAddPasskey,
          onRenamePasskey,
          onDeletePasskey,
          onRegenerateRecoveryCodes,
          onRevokeSession,
          onRevokeOtherSessions,
          onPrepareExport,
          onDownloadExport,
          onScheduleDeletion,
          onCancelDeletion,
        },
      }}
    >
      <div
        data-slot="account-01"
        data-section={section}
        className={cn(
          "relative min-h-svh overflow-x-clip bg-background text-foreground",
          className,
        )}
        {...props}
      >
        <a
          href={`#${headingId}`}
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-md focus:bg-background focus:p-2 focus:ring-3 focus:ring-ring/50"
        >
          {labels.skip}
        </a>
        <GridContainer className="@container flex min-h-svh flex-col [--grid-gutter:1rem] [--grid-width:68rem] sm:[--grid-gutter:3rem]">
          <Account01Summary
            account={account}
            labels={labels}
            locale={locale}
            navigate={navigate}
          />
          <GridSeparator crosshair />
          <GridSection className="flex flex-1 flex-col @min-[48rem]:flex-row @min-[48rem]:divide-x @min-[48rem]:divide-dashed @min-[48rem]:divide-edge">
            <Account01Nav
              section={section}
              labels={labels}
              navigate={navigate}
            />
            <div
              ref={panel}
              className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6"
            >
              <Account01Panel
                section={section}
                labels={labels}
                headingId={headingId}
              >
                {section === "profile" ? (
                  <Account01ProfileForm
                    key={account.id}
                    regions={regions}
                    onDirtyChange={setDirty}
                    onSavingChange={setSaving}
                  />
                ) : null}
                {section === "bindings" ? (
                  <Account01Bindings resendSeconds={resendSeconds} />
                ) : null}
                {section === "security" ? (
                  <Account01Security history={loginHistory} />
                ) : null}
                {section === "danger" ? (
                  <Account01Danger
                    coolingOffDays={coolingOffDays}
                    exportId={exportId}
                    setExportId={setExportId}
                  />
                ) : null}
              </Account01Panel>
            </div>
          </GridSection>
        </GridContainer>
        <Account01Confirm
          open={Boolean(leaving)}
          onOpenChange={(open) => {
            if (!open) setLeaving(null)
          }}
          labels={labels}
          title={labels.unsavedTitle}
          description={labels.unsavedDescription}
        >
          <div className={footerClass}>
            <AlertDialogCancel>{labels.stay}</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (!leaving) return
                setDirty(false)
                setLeaving(null)
                go(leaving.section, leaving.target)
              }}
            >
              {labels.discardAndLeave}
            </Button>
          </div>
        </Account01Confirm>
      </div>
    </Account01Context.Provider>
  )
}

export { Account01 }
export type { Account01Labels } from "./config"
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
} from "./types"
