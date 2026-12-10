"use client"

import { useId, useRef, useState, type FormEvent } from "react"

import { DemoBar, DemoBarChoice } from "@/components/demo/demo-bar"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

import { Account01, type Account01SensitiveAction } from "./account-01"
import { SAMPLE_ACCOUNT } from "./config"
import {
  Account01Error,
  Account01Field,
  cycleDialogFocus,
  footerClass,
} from "./parts"

const DEMO_PASSWORD = "Cloud-2026"
const CODE = "123456"
const AUTH_WINDOW = 5 * 60_000
const loadRegions = () =>
  import("@/registry/lib/china-regions").then(
    ({ chinaRegions }) => chinaRegions,
  )
const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 350))
const accountOptions = [
  { value: "standard", label: "常规账号" },
  { value: "single", label: "仅第三方登录" },
]

export default function Account01Demo() {
  const [mode, setMode] = useState("standard")
  const [authentication, setAuthentication] =
    useState<Account01SensitiveAction | null>(null)
  const [password, setPassword] = useState("")
  const [invalid, setInvalid] = useState(false)
  const resolver = useRef<((approved: boolean) => void) | null>(null)
  const authenticatedAt = useRef<number | null>(null)
  const passwordId = useId()

  async function reauthenticate(action: Account01SensitiveAction) {
    if (
      authenticatedAt.current !== null &&
      Date.now() - authenticatedAt.current < AUTH_WINDOW
    )
      return true
    if (resolver.current) return false
    setPassword("")
    setInvalid(false)
    setAuthentication(action)
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve
    })
  }

  function finish(approved: boolean) {
    if (approved) authenticatedAt.current = Date.now()
    setAuthentication(null)
    setPassword("")
    resolver.current?.(approved)
    resolver.current = null
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (password !== DEMO_PASSWORD) {
      setInvalid(true)
      return
    }
    finish(true)
  }

  return (
    <div data-slot="account-01-demo">
      <DemoBar>
        <DemoBarChoice
          label="账号场景"
          options={accountOptions}
          value={mode}
          onValueChange={(next) => {
            authenticatedAt.current = null
            setMode(next)
          }}
        />
      </DemoBar>
      <p className="mx-auto max-w-5xl px-4 py-2 text-xs leading-5 text-muted-foreground">
        演示：验证密码 <code>{DEMO_PASSWORD}</code>，5 分钟内免重复验证；验证码{" "}
        <code>{CODE}</code>，<code>000000</code> 会失败。 用户名{" "}
        <code>admin</code> 已占用，昵称填写「保存失败」会报错，Windows PC
        无法下线。
      </p>
      <Account01
        key={mode}
        defaultAccount={
          mode === "single"
            ? { ...SAMPLE_ACCOUNT, phone: null, email: null, password: null }
            : undefined
        }
        regions={loadRegions}
        resendSeconds={30}
        onReauthenticate={reauthenticate}
        onSaveProfile={async ({ nickname }) => {
          await wait()
          if (nickname === "保存失败")
            throw new Error("资料保存失败，请稍后重试。")
        }}
        onCheckUsername={async ({ username, signal }) => {
          await wait()
          signal.throwIfAborted()
          return username !== "admin"
        }}
        onChangeContact={async ({ code }) => {
          await wait()
          if (code !== CODE) throw new Error("验证码错误，请核对后重试。")
        }}
        onChangePassword={async ({ currentPassword }) => {
          await wait()
          if (currentPassword && currentPassword !== DEMO_PASSWORD)
            throw new Error("当前密码不正确。")
        }}
        onEnableAuthenticator={async ({ code }) => {
          await wait()
          if (code !== CODE) throw new Error("验证码错误，请核对后重试。")
        }}
        onRevokeSession={async ({ id }) => {
          await wait()
          if (id === "failed") throw new Error("设备下线失败，请稍后重试。")
        }}
        onDownloadExport={async () => {
          await wait()
          const url = URL.createObjectURL(
            new Blob(
              [
                JSON.stringify(
                  {
                    accountId: SAMPLE_ACCOUNT.id,
                    profile: SAMPLE_ACCOUNT.profile,
                  },
                  null,
                  2,
                ),
              ],
              { type: "application/json" },
            ),
          )
          const link = document.createElement("a")
          link.href = url
          link.download = "account-data.json"
          link.click()
          window.setTimeout(() => URL.revokeObjectURL(url), 1000)
        }}
      />
      <Dialog
        open={authentication !== null}
        onOpenChange={(open) => {
          if (!open) finish(false)
        }}
      >
        <DialogContent
          showCloseButton={false}
          data-slot="account-01-demo-reauth"
          onKeyDown={cycleDialogFocus}
        >
          <DialogTitle>再次验证身份</DialogTitle>
          <DialogDescription>
            请输入演示密码 {DEMO_PASSWORD}，继续这项操作。
          </DialogDescription>
          <form
            data-slot="account-01-demo-reauth-form"
            className="grid gap-4"
            noValidate
            onSubmit={submit}
          >
            <Account01Field id={passwordId} label="验证密码">
              <Input
                id={passwordId}
                name="reauth-password"
                type="password"
                autoComplete="current-password"
                value={password}
                aria-invalid={invalid || undefined}
                aria-describedby={invalid ? `${passwordId}-error` : undefined}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setInvalid(false)
                }}
              />
            </Account01Field>
            <Account01Error id={`${passwordId}-error`}>
              {invalid ? "演示密码不正确。" : null}
            </Account01Error>
            <div className={footerClass}>
              <DialogClose render={<Button type="button" variant="outline" />}>
                取消验证
              </DialogClose>
              <Button type="submit">验证</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
