"use client"

import * as React from "react"

import {
  Expense01,
  type ExpenseClaim,
  type ExpenseDraft,
} from "@/registry/pages/expense-01/expense-01"
import {
  APPLICANT,
  createExpenseService,
  members,
  planFlow,
  sampleDraft,
} from "@/registry/pages/expense-01/sample-service"
import { BarSelect } from "@/registry/ui/bar-select/bar-select"

export default function ExpensePage() {
  const [service] = React.useState(createExpenseService)
  const [user, setUser] = React.useState(APPLICANT)
  const [claim, setClaim] = React.useState<ExpenseClaim | null>(null)
  const [draft, setDraft] = React.useState<ExpenseDraft | undefined>(
    sampleDraft,
  )
  return (
    <main className="flex min-h-dvh flex-col bg-background">
      {claim && (
        <IdentitySwitch claim={claim} value={user} onValueChange={setUser} />
      )}
      <Expense01
        className="grow"
        currentUserId={user}
        claim={claim}
        defaultDraft={draft}
        members={members}
        planFlow={planFlow}
        onSubmit={async (submission) =>
          setClaim(await service.submit(user, claim, submission))
        }
        onAction={async (action) => {
          if (claim) setClaim(await service.act(user, claim, action))
        }}
        onCreate={(next) => {
          setDraft(next)
          setClaim(null)
        }}
      />
    </main>
  )
}

/** 示例专用：切换身份走完整个流程。接入登录后删掉，把 `currentUserId` 换成当前用户。 */
function IdentitySwitch({
  claim,
  value,
  onValueChange,
}: {
  claim: ExpenseClaim
  value: string
  onValueChange: (value: string) => void
}) {
  const people = new Map(
    claim.nodes
      .filter((node) => node.kind !== "copy")
      .flatMap((node) => node.people)
      .map((person) => [person.id, person]),
  )
  return (
    <div className="border-b border-dashed border-edge bg-muted/30">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2 text-sm">
        <p className="text-muted-foreground">
          示例：切换身份，一个人走完整个流程
        </p>
        <BarSelect
          label="当前身份"
          clearable={false}
          className="max-w-72"
          options={[...people.values()].map((person) => ({
            value: person.id,
            label:
              person.id === claim.applicant.id
                ? `${person.name}（报销人）`
                : person.status === "pending"
                  ? `${person.name}（待处理）`
                  : person.name,
          }))}
          value={value}
          onValueChange={(next) => next && onValueChange(next)}
        />
      </div>
    </div>
  )
}
