"use client"

import * as React from "react"
import { DemoBar, DemoBarChoice } from "@/components/demo/demo-bar"
import { Team01 } from "./team-01"

const VIEWERS = [
  { value: "u1001", label: "所有者" },
  { value: "u1002", label: "管理员" },
  { value: "u1010", label: "成员" },
]

export default function TeamDemo() {
  const [viewer, setViewer] = React.useState("u1001")
  return (
    <div data-slot="team-01-demo">
      <DemoBar hint="邀请 error@example.com 会失败。席位共 30 个，已停用的成员和失效的邀请不占。">
        <DemoBarChoice
          label="当前身份"
          options={VIEWERS}
          value={viewer}
          onValueChange={setViewer}
        />
      </DemoBar>
      <Team01
        key={viewer}
        currentUserId={viewer}
        seats={30}
        onAction={async (action) => {
          await new Promise((resolve) => setTimeout(resolve, 400))
          if (
            action.type === "invite" &&
            action.contacts.includes("error@example.com")
          )
            throw new Error("邮件服务暂时不可用，请稍后重试")
        }}
      />
    </div>
  )
}
