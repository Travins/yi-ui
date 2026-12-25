import type { AddressRegion } from "./types"

/** 0 省，1 市（含省直辖的县市），2 区县 */
type Level = 0 | 1 | 2
type Entry = {
  path: AddressRegion[]
  level: Level
  /** 省略了「省」「市」「区」等后缀的写法 */
  short: boolean
}
type RegionIndex = Map<string, Entry[]>

type RegionMatch = {
  start: number
  end: number
  /** 同名时有多条 */
  paths: AddressRegion[][]
}

const ETHNIC =
  "蒙古族|蒙古|回族|藏族|维吾尔|苗族|彝族|壮族|布依族|朝鲜族|朝鲜|满族|侗族|瑶族|白族|土家族|哈尼族|哈萨克族|哈萨克|傣族|黎族|傈僳族|佤族|畲族|拉祜族|水族|东乡族|纳西族|景颇族|柯尔克孜|土族|达斡尔族|仫佬族|羌族|布朗族|撒拉族|毛南族|仡佬族|锡伯|普米族|塔吉克|怒族|鄂温克族|保安族|独龙族|鄂伦春|裕固族|各族"
const AUTONOMOUS = new RegExp(`(?:${ETHNIC})*自治[州县旗]$`)

/** 省略后缀的写法：浙江、杭州、西湖、恩施州 */
function shortNames(name: string, level: Level): string[] {
  if (level === 0)
    return [
      name.replace(/(?:省|市|(?:壮族|回族|维吾尔)?自治区|特别行政区)$/, ""),
    ]
  if (/自治[州县旗]$/.test(name)) {
    const base = name.replace(AUTONOMOUS, "")
    // 单字的县名不能省略后缀
    if (base.length < 2) return []
    return name.endsWith("州") ? [`${base}州`, base] : [base]
  }
  // 两种都收：浦东新区是「浦东」，万柏林区是「万柏林」
  return [/(?:地区|林区|新区)$/, /[市盟区县旗]$/]
    .map((suffix) => name.replace(suffix, ""))
    .filter((base) => base !== name && base.length >= 2)
}

function build(regions: AddressRegion[]): RegionIndex {
  const index: RegionIndex = new Map()
  const add = (name: string, entry: Entry) => {
    const list = index.get(name)
    if (list) list.push(entry)
    else index.set(name, [entry])
  }
  const visit = (nodes: AddressRegion[], parents: AddressRegion[]) => {
    for (const node of nodes) {
      const path = [...parents, node]
      const parent = parents.at(-1)
      const level =
        parents.length === 0
          ? 0
          : parents.length > 1 || parent!.name.endsWith("市")
            ? 2
            : 1
      add(node.name, { path, level, short: false })
      for (const name of shortNames(node.name, level))
        add(name, { path, level, short: true })
      if (node.children) visit(node.children, path)
    }
  }
  visit(regions, [])
  return index
}

const cache = new WeakMap<AddressRegion[], RegionIndex>()

/** 索引按数据的引用缓存，同一份数据只建一次。 */
function regionIndex(regions: AddressRegion[]) {
  let index = cache.get(regions)
  if (!index) cache.set(regions, (index = build(regions)))
  return index
}

const LONGEST_NAME = 15
/** 省略后缀的地名后面跟着这些字，多半是路名、楼名或单位，如「北京路」「浙江大学」 */
const NOT_REGION =
  /^(?:[东南西北中一二三四五六七八九十]*(?:路|街|大道|大街|巷|弄)|道|胡同|村|镇|乡|桥|站|大厦|大楼|广场|花园|小区|公寓|机场|大学|学院|医院|中学|小学|银行|饭店|酒店|宾馆|商场|中心|公园|新村)/
/** 各级之间可以有分隔符，以及旧数据里的占位名称 */
const BETWEEN =
  /^[\s,/·\-_>]*(?:(?:市辖区|省直辖县级行政(?:区划|单位)|自治区直辖县级行政(?:区划|单位))[\s,/·\-_>]*)?/

const startsWith = (path: AddressRegion[], parent: AddressRegion[]) =>
  parent.every((node, i) => path[i] === node)

/** 从这个位置起，能不能接着写某个地区的下级 */
function continues(
  index: RegionIndex,
  text: string,
  at: number,
  parent: AddressRegion[],
) {
  for (let size = LONGEST_NAME; size >= 2; size--)
    if (
      index
        .get(text.slice(at, at + size))
        ?.some(
          ({ path }) => path.length > parent.length && startsWith(path, parent),
        )
    )
      return true
  return false
}

/** 从指定位置起逐级往下匹配，每一级取最长的名称。 */
function matchAt(index: RegionIndex, text: string, start: number) {
  let states: AddressRegion[][] = [[]]
  let last: Entry[] = []
  let end = start
  let levels = 0
  let full = 0
  for (;;) {
    let at = end
    if (levels) at += BETWEEN.exec(text.slice(end))![0].length
    let found: Entry[] = []
    let size = Math.min(LONGEST_NAME, text.length - at)
    for (; size >= 2; size--) {
      const list = index.get(text.slice(at, at + size))
      if (!list) continue
      const next = text.slice(at + size, at + size + 6)
      found = list.filter((entry) => {
        const parent = states.find(
          (state) =>
            entry.path.length > state.length && startsWith(entry.path, state),
        )
        if (!parent) return false
        if (entry.short) {
          // 「石家庄桥西」的「桥」是下一级的开头，不算
          if (
            NOT_REGION.test(next) &&
            !continues(index, text, at + size, entry.path)
          )
            return false
          // 没写市就写了区县时，只有县级市可以省略后缀，如「浙江义乌」
          const skipped = levels === 0 || parent.length < entry.path.length - 1
          if (entry.level === 2 && skipped)
            return levels > 0 && entry.path.at(-1)!.name.endsWith("市")
          return true
        }
        // 「青岛市北区」是青岛的市北区，不能从「青岛市」断开
        if (
          entry.path.at(-1)!.name.endsWith("市") &&
          !continues(index, text, at + size, entry.path) &&
          continues(index, text, at + size - 1, entry.path)
        )
          return false
        // 「城区」「郊区」这类名称必须跟在上级后面
        return levels > 0 || size > 2
      })
      if (found.length) break
    }
    if (!found.length) {
      // 直辖市常写两遍：「上海市上海市浦东新区」
      const node = states.length === 1 ? states[0]!.at(-1) : undefined
      if (
        node?.name.endsWith("市") &&
        states[0]!.length === 1 &&
        text.startsWith(node.name, at)
      ) {
        end = at + node.name.length
        continue
      }
      break
    }
    // 写了全称的优先，「吉林市」不会当成吉林省
    const exact = found.filter((entry) => !entry.short)
    last = exact.length ? exact : found
    states = last.map((entry) => entry.path)
    end = at + size
    levels++
    if (exact.length) full++
  }
  if (!levels) return null
  // 省市同名时取上级：「吉林」是吉林省，「海南」是海南省
  const top = Math.min(...last.map((entry) => entry.level))
  const paths = last
    .filter((entry) => entry.level === top)
    .map((entry) => entry.path)
  return { start, end, paths, levels, full, level: top }
}

/** 在整段文字里找地区。写得越完整越优先，一样完整时取靠前的。 */
function findRegion(
  regions: AddressRegion[],
  text: string,
  within?: AddressRegion[],
): RegionMatch | null {
  const index = regionIndex(regions)
  let best: ReturnType<typeof matchAt> = null
  for (let start = 0; start < text.length; start++) {
    const match = matchAt(index, text, start)
    if (!match) continue
    const leading =
      start === 0 || /[\s,;:()（）\uE000-\uE00F]/.test(text[start - 1]!)
    // 只有一个省略后缀的地名时容易误认，要求它在一段的开头
    if (!match.full && match.levels < 2 && !leading) continue
    if (within) {
      // 地区重复写了一遍，或后一遍更完整
      if (!leading) continue
      match.paths = match.paths.filter(
        (path) => startsWith(path, within) || startsWith(within, path),
      )
      if (!match.paths.length) continue
    }
    if (
      !best ||
      match.levels > best.levels ||
      (match.levels === best.levels && match.full > best.full)
    )
      best = match
  }
  return best
}

export { findRegion }
