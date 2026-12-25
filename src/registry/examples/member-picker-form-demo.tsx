"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { MemberPicker } from "@/registry/ui/member-picker/member-picker"
import { organization } from "./member-picker-data"

export default function MemberPickerFormDemo() {
  const [approver, setApprover] = React.useState<string | null>(null)
  const [tried, setTried] = React.useState(false)
  const [sent, setSent] = React.useState<string | null>(null)
  return (
    <form
      data-slot="member-picker-form-demo"
      className="flex w-full max-w-sm flex-col gap-3 rounded-xl border border-edge bg-background p-4 shadow-xs"
      onSubmit={(event) => {
        event.preventDefault()
        setTried(true)
        if (!approver) return setSent(null)
        const form = new FormData(event.currentTarget)
        setSent(
          `审批人 ${form.get("approver")}，抄送 ${form.getAll("cc").join("、") || "无"}`,
        )
      }}
    >
      <h3 className="text-sm font-medium">出差申请</h3>
      <MemberPicker
        data={organization}
        label="审批人"
        name="approver"
        value={approver}
        onValueChange={(next) => {
          setApprover(next)
          setSent(null)
        }}
        error={tried && !approver ? "请选择审批人" : undefined}
      />
      <MemberPicker
        data={organization}
        label="抄送"
        name="cc"
        multiple
        max={5}
        defaultValue={["u1026", "u1028"]}
        onValueChange={() => setSent(null)}
        description="最多 5 人，审批通过后通知"
      />
      <Button type="submit">提交</Button>
      {sent && (
        <p role="status" className="text-xs text-muted-foreground">
          已提交：{sent}
        </p>
      )}
    </form>
  )
}
