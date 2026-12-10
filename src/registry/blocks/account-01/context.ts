import { createContext, useContext } from "react"

import type { Account01Labels } from "./config"
import type {
  Account01Callbacks,
  Account01Connection,
  Account01Contact,
  Account01Data,
  Account01Passkey,
  Account01Props,
  Account01Section,
  Account01Session,
} from "./types"

type Account01ContextValue = {
  account: Account01Data
  labels: Account01Labels
  controlLabels: Account01Props["controlLabels"]
  contactDeadlines: Record<Account01Contact, number>
  setContactDeadline: (kind: Account01Contact, deadline: number) => void
  locale: string
  callbacks: Required<Account01Callbacks>
  connections: readonly Account01Connection[]
  passkeys: readonly Account01Passkey[]
  sessions: readonly Account01Session[]
  updateAccount: (update: (previous: Account01Data) => Account01Data) => void
  updateConnections: (
    update: (
      previous: readonly Account01Connection[],
    ) => readonly Account01Connection[],
  ) => void
  updatePasskeys: (
    update: (
      previous: readonly Account01Passkey[],
    ) => readonly Account01Passkey[],
  ) => void
  updateSessions: (
    update: (
      previous: readonly Account01Session[],
    ) => readonly Account01Session[],
  ) => void
  navigate: (section: Account01Section, target?: string) => void
}

const Account01Context = createContext<Account01ContextValue | null>(null)

function useAccount01() {
  const context = useContext(Account01Context)
  if (!context) throw new Error("Account01Context is missing")
  return context
}

export { Account01Context, useAccount01 }
