"use client"

import * as React from "react"
import type { Operation } from "./team"
import type {
  Team01Props,
  TeamAction,
  TeamData,
  TeamLabels,
  TeamMember,
  TeamRole,
} from "./types"

type TeamContextValue = {
  data: TeamData
  viewer: TeamMember | undefined
  /** 当前成员能授予的角色 */
  roles: TeamRole[]
  /** 剩余席位，不限时为 Infinity */
  seatsLeft: number
  handover: boolean
  labels: TeamLabels
  overrides: Team01Props["labels"]
  /** 不能操作时返回原因 */
  blocked: (
    member: TeamMember,
    operation: Operation,
  ) => "self" | "noPermission" | null
  departmentNames: (ids: string[]) => string
  submit: (action: TeamAction) => Promise<void>
  notify: (message: string) => void
}

const TeamContext = React.createContext<TeamContextValue | null>(null)

function useTeam() {
  const context = React.useContext(TeamContext)
  if (!context) throw new Error("useTeam 只能在 Team01 内使用")
  return context
}

/** 提交中的状态和错误，防止重复提交。 */
function useAsyncAction() {
  const { labels } = useTeam()
  const locked = React.useRef(false)
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState("")
  async function run(operation: () => Promise<void>) {
    if (locked.current) return false
    locked.current = true
    setPending(true)
    setError("")
    try {
      await operation()
      return true
    } catch (reason) {
      setError(
        reason instanceof Error && reason.message
          ? reason.message
          : labels.error,
      )
      return false
    } finally {
      locked.current = false
      setPending(false)
    }
  }
  return { pending, error, setError, run }
}

export { TeamContext, useAsyncAction, useTeam }
export type { TeamContextValue }
