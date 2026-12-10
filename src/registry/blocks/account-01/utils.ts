import { useRef, useState } from "react"

import type { Account01Data, Account01Connection } from "./types"

function message(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  )
}

function formatDate(value: number, locale: string, withTime = false) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: withTime ? "short" : undefined,
    timeZone: "Asia/Shanghai",
  }).format(value)
}

function formatNumber(value: number, locale: string) {
  return new Intl.NumberFormat(locale).format(value)
}

function countLoginMethods(
  account: Account01Data,
  connections: readonly Account01Connection[],
) {
  return (
    Number(Boolean(account.phone)) +
    Number(Boolean(account.email?.verified)) +
    connections.filter(({ connected }) => connected).length
  )
}

function maskEmail(value: string) {
  const [name = "", domain] = value.split("@")
  return domain ? `${name.slice(0, 1)}•••@${domain}` : "•••"
}

function maskIp(value: string) {
  const groups = value.split(".")
  if (groups.length === 4 && groups.every((part) => /^\d{1,3}$/.test(part))) {
    return `${groups[0]}.${groups[1]}.•••.•••`
  }
  return /^[a-f\d]{1,4}:/i.test(value) ? `${value.split(":")[0]}:•••` : "•••"
}

function passwordStrength(password: string): 1 | 2 | 3 | 4 {
  const score =
    Number(password.length >= 8) +
    Number(password.length >= 12) +
    Number(/[a-z]/.test(password) && /[A-Z]/.test(password)) +
    Number(/\d/.test(password)) +
    Number(/[^a-z\d]/i.test(password))
  if (score >= 4) return 4
  if (score >= 3) return 3
  if (score >= 2) return 2
  return 1
}

function useAccountAction(fallback: string) {
  const locked = useRef(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)

  async function run(operation: () => Promise<void | boolean>) {
    if (locked.current) return false
    locked.current = true
    setPending(true)
    setError("")
    setDone(false)
    try {
      const performed = (await operation()) !== false
      setDone(performed)
      return performed
    } catch (caught) {
      setError(
        caught instanceof Error && caught.message ? caught.message : fallback,
      )
      return false
    } finally {
      locked.current = false
      setPending(false)
    }
  }

  function reset() {
    setError("")
    setDone(false)
  }

  return { pending, error, done, run, reset }
}

export {
  countLoginMethods,
  formatDate,
  formatNumber,
  maskEmail,
  maskIp,
  message,
  passwordStrength,
  useAccountAction,
}
