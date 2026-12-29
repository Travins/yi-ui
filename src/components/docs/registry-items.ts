import { siteConfig } from "@/config/site"
import registry from "../../../registry.json"

export type RegistryFile = { path: string; type: string; target?: string }
/** registry-item 的 css 字段：选择器 / at-rule 为键，声明或嵌套规则为值。 */
export type CssTree = { [key: string]: string | CssTree }
export type RegistryItem = {
  name: string
  type: string
  /** 中文名和中文说明 */
  title: string
  description: string
  /** 英文名和带常用搜索词的英文说明，只给搜索用 */
  titleEn: string
  descriptionEn: string
  dependencies?: string[]
  registryDependencies?: string[]
  files: RegistryFile[]
  cssVars?: {
    theme?: Record<string, string>
    light?: Record<string, string>
    dark?: Record<string, string>
  }
  css?: CssTree
  meta?: { iframeHeight?: string }
}

export const entrySections = {
  blocks: { type: "registry:block", title: "区块", label: "BLOCKS" },
  pages: { type: "registry:page", title: "页面", label: "PAGES" },
} as const
export type EntrySection = keyof typeof entrySections

/**
 * registry.json 里的标题和说明是中英对照：「中文名 · English Name」「中文说明。 English sentence.」，
 * 让 shadcn CLI 和 MCP 用英文也能搜到。站内界面只显示中文，在这里拆开。
 */
export function splitBilingual(title: string, description: string) {
  const [zh = title, en = ""] = title.split(" · ")
  const end = description.lastIndexOf("。") + 1
  return {
    title: zh,
    titleEn: en,
    description: description.slice(0, end),
    descriptionEn: description.slice(end).trim(),
  }
}

const items = registry.items.map((item) => ({
  ...item,
  ...splitBilingual(item.title, item.description),
})) as RegistryItem[]

export function getRegistryItem(name: string) {
  const item = items.find((entry) => entry.name === name)
  if (!item) throw new Error(`未登记的 Registry 条目：${name}`)
  return item
}

/** 某个分区下的 registry 条目（按 registry.json 中的顺序）。 */
export function sectionItems(section: EntrySection) {
  return items.filter((item) => item.type === entrySections[section].type)
}

/** 可以在 /view/<name>/ 整页预览的条目：区块与页面。 */
export function viewItems() {
  return [...sectionItems("blocks"), ...sectionItems("pages")]
}

/** 「在 v0 中打开」：v0 读取 registry JSON 并生成可编辑的项目。 */
export function v0Url(name: string) {
  return `https://v0.dev/chat/api/open?url=${siteConfig.url}/r/${name}.json`
}

export function hasRegistryItem(name: string) {
  return items.some((entry) => entry.name === name)
}
