import type { MemberPickerSelect } from "./types"

/** 触屏或窄视口用底部面板，与其他方条选择一致 */
const SHEET_QUERY = "(max-width: 639px), (pointer: coarse)"
/** 一次最多列出的搜索结果 */
const SEARCH_LIMIT = 50

/** 选人与选部门的措辞不同，用函数区分 */
const DEFAULT_LABELS = {
  title: (select: MemberPickerSelect) =>
    select === "member" ? "选择成员" : "选择部门",
  placeholder: (select: MemberPickerSelect) =>
    select === "member" ? "请选择成员" : "请选择部门",
  search: (select: MemberPickerSelect) =>
    select === "member" ? "搜索姓名、拼音或部门" : "搜索部门名称或拼音",
  /** 有多个顶级部门时，面包屑的第一级 */
  root: "全部",
  path: "当前位置",
  results: (count: number) => `找到 ${count} 个结果`,
  more: (limit: number) => `只显示前 ${limit} 个，请输入更完整的关键词`,
  noResults: "没有匹配的结果",
  emptyDepartment: "这里还没有成员",
  selectAll: "全选本部门",
  includesChildren: "含下级",
  people: (count: number) => `${count} 人`,
  enter: (name: string) => `进入${name}`,
  selected: (count: number, max: number | undefined) =>
    max === undefined ? `已选 ${count}` : `已选 ${count} / ${max}`,
  emptySelection: "勾选后显示在这里",
  remove: (name: string) => `移除${name}`,
  clear: "清空",
  clearSearch: "清空关键词",
  done: "完成",
  close: "关闭",
  /** 触发条上放不下的数量 */
  summary: (count: number, select: MemberPickerSelect) =>
    select === "member" ? `等 ${count} 人` : `等 ${count} 个部门`,
  separator: "、",
  unknown: (id: string) => `未知（${id}）`,
  loading: "正在加载通讯录…",
  failed: "通讯录加载失败",
  retry: "重试",
}

type MemberPickerLabels = typeof DEFAULT_LABELS

export { DEFAULT_LABELS, SEARCH_LIMIT, SHEET_QUERY }
export type { MemberPickerLabels }
