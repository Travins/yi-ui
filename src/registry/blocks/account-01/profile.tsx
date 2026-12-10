import { ImagePlus } from "lucide-react"
import { useEffect, useId, useRef, useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  FileUploadSlot,
  type FileUploadItem,
} from "@/registry/ui/file-upload/file-upload"
import { RegionPicker } from "@/registry/ui/region-picker/region-picker"

import { BIO_LIMIT, NICKNAME_LIMIT } from "./config"
import { useAccount01 } from "./context"
import { Account01Error, Account01Field, Account01Submit } from "./parts"
import type { Account01Profile, Account01Props } from "./types"
import { formatNumber, message, useAccountAction } from "./utils"

const USERNAME = /^[a-z][a-z0-9_]{2,23}$/

function Account01ProfileForm({
  regions,
  onDirtyChange,
  onSavingChange,
}: {
  regions: NonNullable<Account01Props["regions"]>
  onDirtyChange: (dirty: boolean) => void
  onSavingChange: (pending: boolean) => void
}) {
  const { account, callbacks, labels, controlLabels, locale, updateAccount } =
    useAccount01()
  const base = account.profile
  const [draft, setDraft] = useState<Partial<Account01Profile>>({})
  const [avatar, setAvatar] = useState<FileUploadItem | null>(null)
  const [errors, setErrors] = useState<
    Partial<Record<keyof Account01Profile, string>>
  >({})
  const [checked, setChecked] = useState<{
    username: string
    available?: boolean
    error?: string
  } | null>(null)
  const cache = useRef<{ file: File; url: string } | null>(null)
  const action = useAccountAction(labels.error)
  const form = useRef<HTMLFormElement>(null)
  const prefix = useId()
  const profile = { ...base, ...draft }
  const dirty =
    Boolean(avatar) ||
    Object.keys(draft).some(
      (key) =>
        profile[key as keyof Account01Profile] !==
        base[key as keyof Account01Profile],
    )
  const { username } = profile
  const check = callbacks.onCheckUsername
  const shouldCheck = username !== base.username && USERNAME.test(username)
  const availability =
    shouldCheck && checked?.username === username ? checked : null

  useEffect(() => {
    onDirtyChange(dirty)
    return () => onDirtyChange(false)
  }, [dirty, onDirtyChange])

  useEffect(() => {
    if (!shouldCheck) return
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const available = await check({ username, signal: controller.signal })
        if (!controller.signal.aborted) setChecked({ username, available })
      } catch (error) {
        if (!controller.signal.aborted)
          setChecked({
            username,
            error:
              error instanceof Error && error.message
                ? error.message
                : labels.error,
          })
      }
    }, 320)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [shouldCheck, username, check, labels.error])

  function change<Key extends keyof Account01Profile>(
    key: Key,
    value: Account01Profile[Key],
  ) {
    setDraft((previous) => ({ ...previous, [key]: value }))
    setErrors((previous) => ({ ...previous, [key]: undefined }))
    action.reset()
  }

  function reset() {
    setDraft({})
    setAvatar(null)
    setErrors({})
    setChecked(null)
    cache.current = null
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!dirty || action.pending) return
    const next = {
      ...profile,
      nickname: profile.nickname.trim(),
      website: profile.website.trim(),
    }
    const invalid: typeof errors = {}
    const nameLength = Array.from(next.nickname).length
    if (nameLength < 2 || nameLength > NICKNAME_LIMIT)
      invalid.nickname = labels.nicknameError
    if (!USERNAME.test(next.username)) invalid.username = labels.usernameError
    else if (availability?.available === false)
      invalid.username = labels.usernameTaken
    if (Array.from(next.bio).length > BIO_LIMIT) invalid.bio = labels.bioError
    if (next.website && !/^https?:\/\//i.test(next.website))
      invalid.website = labels.websiteError
    else if (next.website && !URL.canParse(next.website))
      invalid.website = labels.websiteError
    setErrors(invalid)
    const first = Object.keys(invalid)[0]
    if (first) {
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
      return
    }

    onSavingChange(true)
    try {
      if (
        await action.run(async () => {
          if (shouldCheck && !availability?.available) {
            const available = await check({
              username: next.username,
              signal: new AbortController().signal,
            })
            setChecked({ username: next.username, available })
            if (!available) {
              form.current
                ?.querySelector<HTMLElement>('[name="username"]')
                ?.focus()
              return false
            }
          }
          if (avatar) {
            if (cache.current?.file !== avatar.file) {
              const url = await callbacks.onUploadAvatar({ file: avatar.file })
              cache.current = { file: avatar.file, url }
            }
            next.avatarUrl = cache.current.url
          }
          await callbacks.onSaveProfile(next)
          updateAccount((previous) => ({ ...previous, profile: next }))
        })
      )
        reset()
    } finally {
      onSavingChange(false)
    }
  }

  const usernameError =
    errors.username ||
    (availability?.available === false
      ? labels.usernameTaken
      : availability?.error)
  const id = (key: string) => `${prefix}-${key}`

  return (
    <form
      ref={form}
      data-slot="account-01-profile"
      noValidate
      onSubmit={save}
      className="grid gap-5"
      data-state={dirty ? "dirty" : "saved"}
    >
      <div
        data-slot="account-01-avatar-editor"
        className="flex flex-wrap items-start gap-4 border-y border-edge py-4"
      >
        <FileUploadSlot
          className="w-32"
          labels={controlLabels?.avatar}
          label={labels.avatar}
          placeholder={
            <ImagePlus className="size-5 text-muted-foreground" aria-hidden />
          }
          accept="image/jpeg,image/png,image/webp"
          maxSize={2 * 1024 * 1024}
          value={avatar}
          onValueChange={(item) => {
            setAvatar(item)
            action.reset()
          }}
          viewfinder={false}
          capture={false}
          disabled={action.pending}
          data-account-focus="avatar"
          tabIndex={-1}
        />
        <div className="grid min-w-0 flex-1 basis-28 justify-items-start gap-2 pt-1 sm:pt-7">
          <p className="text-xs leading-5 text-muted-foreground">
            {labels.avatarHint}
          </p>
          {profile.avatarUrl ? (
            <Button
              type="button"
              variant="outline"
              disabled={action.pending}
              onClick={() => {
                setAvatar(null)
                change("avatarUrl", null)
              }}
            >
              {labels.removeAvatar}
            </Button>
          ) : null}
        </div>
      </div>
      <div className="grid items-start gap-4 @min-[48rem]:grid-cols-2">
        <Account01Field
          id={id("nickname")}
          label={labels.nickname}
          error={errors.nickname}
        >
          <Input
            id={id("nickname")}
            name="nickname"
            data-account-focus="nickname"
            autoComplete="nickname"
            value={profile.nickname}
            readOnly={action.pending}
            aria-invalid={Boolean(errors.nickname) || undefined}
            aria-describedby={
              errors.nickname ? id("nickname-error") : undefined
            }
            onChange={(event) => change("nickname", event.target.value)}
          />
        </Account01Field>
        <Account01Field
          id={id("username")}
          label={labels.username}
          error={usernameError}
          hint={labels.usernameHint}
        >
          <Input
            id={id("username")}
            name="username"
            data-account-focus="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            readOnly={action.pending}
            aria-invalid={Boolean(usernameError) || undefined}
            aria-describedby={
              usernameError ? id("username-error") : id("username-hint")
            }
            onChange={(event) => {
              setChecked(null)
              change("username", event.target.value)
            }}
          />
          {shouldCheck && !usernameError ? (
            <p role="status" className="text-xs text-muted-foreground">
              {availability?.available
                ? labels.usernameAvailable
                : labels.checkingUsername}
            </p>
          ) : null}
        </Account01Field>
        <div className="@min-[48rem]:col-span-2">
          <Account01Field
            id={id("bio")}
            label={labels.bio}
            error={errors.bio}
            hint={message(labels.bioCount, {
              count: formatNumber(Array.from(profile.bio).length, locale),
              limit: formatNumber(BIO_LIMIT, locale),
            })}
          >
            <Textarea
              id={id("bio")}
              name="bio"
              data-account-focus="bio"
              autoComplete="off"
              rows={3}
              value={profile.bio}
              readOnly={action.pending}
              aria-invalid={Boolean(errors.bio) || undefined}
              aria-describedby={errors.bio ? id("bio-error") : id("bio-hint")}
              onChange={(event) => change("bio", event.target.value)}
            />
          </Account01Field>
        </div>
        <Account01Field id={id("region")} label={labels.region}>
          <RegionPicker
            id={id("region")}
            aria-label={labels.region}
            data-account-focus="region"
            regions={regions}
            labels={controlLabels?.region}
            value={profile.regionCode}
            fallbackLabel={profile.regionName}
            disabled={action.pending}
            onValueChange={(regionCode, path) => {
              change("regionCode", regionCode)
              change(
                "regionName",
                path.map((region) => region.name).join(" / "),
              )
            }}
          />
        </Account01Field>
        <Account01Field
          id={id("website")}
          label={labels.website}
          error={errors.website}
        >
          <Input
            id={id("website")}
            name="website"
            type="url"
            data-account-focus="website"
            autoComplete="url"
            spellCheck={false}
            placeholder={labels.websiteHint}
            value={profile.website}
            readOnly={action.pending}
            aria-invalid={Boolean(errors.website) || undefined}
            aria-describedby={errors.website ? id("website-error") : undefined}
            onChange={(event) => change("website", event.target.value)}
          />
        </Account01Field>
      </div>
      <div
        data-slot="account-01-save"
        className="flex flex-wrap items-center justify-between gap-3 border-t border-edge pt-4"
      >
        <div className="min-w-0 basis-28">
          <p role="status" className="text-xs text-muted-foreground">
            {action.done ? labels.saved : dirty ? labels.modified : null}
          </p>
          <Account01Error>{action.error}</Account01Error>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={!dirty || action.pending}
            onClick={() => {
              reset()
              action.reset()
            }}
          >
            {labels.discard}
          </Button>
          <Account01Submit
            type="submit"
            pending={action.pending}
            disabled={!dirty}
            labels={labels}
          >
            {labels.save}
          </Account01Submit>
        </div>
      </div>
    </form>
  )
}

export { Account01ProfileForm }
