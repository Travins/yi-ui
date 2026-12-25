"use client"

import * as React from "react"

import { createOrgIndex, type OrgIndex } from "./org"
import type { MemberPickerData, MemberPickerSource } from "./types"

type OrgState = {
  /** 数据没准备好时为 null */
  org: OrgIndex | null
  failed: boolean
  retry: () => void
}

/** 传入加载函数时，等 `wanted` 为真才调用，成功后不再重复请求。 */
function useOrgIndex(source: MemberPickerSource, wanted: boolean): OrgState {
  const lazy = typeof source === "function"
  const [loaded, setLoaded] = React.useState<MemberPickerData | null>(null)
  const [failed, setFailed] = React.useState(false)
  // 放进 ref，调用方每次渲染都传新的箭头函数也不会重复请求
  const loader = React.useRef(source)
  React.useEffect(() => {
    loader.current = source
  })
  const pending = lazy && wanted && !loaded && !failed
  React.useEffect(() => {
    if (!pending || typeof loader.current !== "function") return
    let stale = false
    loader.current().then(
      (data) => {
        if (!stale) setLoaded(data)
      },
      () => {
        if (!stale) setFailed(true)
      },
    )
    return () => {
      stale = true
    }
  }, [pending])

  const data = lazy ? loaded : source
  const org = React.useMemo(() => (data ? createOrgIndex(data) : null), [data])
  return { org, failed, retry: () => setFailed(false) }
}

export { useOrgIndex }
export type { OrgState }
