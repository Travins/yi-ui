"use client"

import * as React from "react"

import { MemberPicker } from "@/registry/ui/member-picker/member-picker"
import { organization } from "./member-picker-data"

export default function MemberPickerDepartmentDemo() {
  const [scope, setScope] = React.useState(["rd", "design"])
  const [owner, setOwner] = React.useState<string | null>("hr")
  return (
    <section
      data-slot="member-picker-department-demo"
      className="flex w-full max-w-sm flex-col gap-3 rounded-xl border border-edge bg-background p-4 shadow-xs"
    >
      <h3 className="text-sm font-medium">发布公告</h3>
      <MemberPicker
        data={organization}
        select="department"
        label="发布部门"
        value={owner}
        onValueChange={setOwner}
      />
      <MemberPicker
        data={organization}
        select="department"
        multiple
        label="可见范围"
        placeholder="全公司可见"
        value={scope}
        onValueChange={setScope}
      />
    </section>
  )
}
