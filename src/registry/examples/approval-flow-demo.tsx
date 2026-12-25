"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import {
  ApprovalActions,
  ApprovalFlow,
  applyApprovalAction,
  availableActions,
  returnTargets,
} from "@/registry/ui/approval-flow/approval-flow"
import { expenseFlow } from "./approval-flow-data"
import { organization } from "./member-picker-data"

const ME = "u1028"

export default function ApprovalFlowDemo() {
  const [nodes, setNodes] = React.useState(expenseFlow)
  return (
    <section
      data-slot="approval-flow-demo"
      className="w-full max-w-md overflow-hidden rounded-xl border border-edge bg-background shadow-xs"
    >
      <header className="flex items-start justify-between gap-4 border-b border-edge px-4 py-3">
        <div className="min-w-0">
          <h3 className="text-sm font-medium">差旅报销</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            上海客户拜访，两人三天
          </p>
        </div>
        <p className="shrink-0 font-mono text-lg font-semibold tabular-nums">
          ¥4,826.00
        </p>
      </header>
      <ApprovalFlow nodes={nodes} currentUserId={ME} className="p-4" />
      <footer className="border-t border-edge bg-muted/30 px-4 py-3">
        <ApprovalActions
          actions={availableActions(nodes, ME)}
          members={organization}
          returnTargets={returnTargets(nodes)}
          onAction={async (action) => {
            await new Promise((resolve) => setTimeout(resolve, 400))
            setNodes((current) =>
              applyApprovalAction(current, action, {
                userId: ME,
                time: "12-24 14:05",
                person: (id) =>
                  organization.members?.find((member) => member.id === id),
              }),
            )
          }}
        />
        {nodes !== expenseFlow && (
          <Button
            type="button"
            variant="outline"
            className="mt-2"
            onClick={() => setNodes(expenseFlow)}
          >
            重新演示
          </Button>
        )}
      </footer>
    </section>
  )
}
