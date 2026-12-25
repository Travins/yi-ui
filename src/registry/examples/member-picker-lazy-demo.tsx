"use client"

import * as React from "react"

import { MemberPicker } from "@/registry/ui/member-picker/member-picker"
import { organization } from "./member-picker-data"

/** 换成你的接口。u1088 已离职，通讯录里查不到，用 fallbackNames 显示原名。 */
async function loadOrganization() {
  await new Promise((resolve) => setTimeout(resolve, 900))
  return {
    ...organization,
    members: organization.members?.map((member) =>
      member.id === "u1008" ? { ...member, disabled: true } : member,
    ),
  }
}

export default function MemberPickerLazyDemo() {
  const [followers, setFollowers] = React.useState(["u1008", "u1014", "u1088"])
  return (
    <section
      data-slot="member-picker-lazy-demo"
      className="w-full max-w-sm rounded-xl border border-edge bg-background p-4 shadow-xs"
    >
      <h3 className="mb-3 text-sm font-medium">故障复盘</h3>
      <MemberPicker
        data={loadOrganization}
        label="参与人"
        multiple
        value={followers}
        onValueChange={setFollowers}
        fallbackNames={{
          u1008: "陈默",
          u1014: "吴桐",
          u1088: "魏然（已离职）",
        }}
        description="陈默是负责人，不能移除"
      />
    </section>
  )
}
