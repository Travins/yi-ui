"use client"

import * as React from "react"

import { MemberPickerPanel } from "@/registry/ui/member-picker/member-picker"
import { organization } from "./member-picker-data"

export default function MemberPickerDemo() {
  const [members, setMembers] = React.useState(["u1002", "u1010", "u1005"])
  return (
    <section
      data-slot="member-picker-demo"
      className="w-full max-w-2xl overflow-hidden rounded-xl border border-edge bg-background shadow-xs"
    >
      <h3 className="border-b border-edge px-3 py-2.5 text-sm font-medium">
        项目成员
      </h3>
      <MemberPickerPanel
        data={organization}
        multiple
        value={members}
        onValueChange={setMembers}
        className="h-84"
      />
    </section>
  )
}
