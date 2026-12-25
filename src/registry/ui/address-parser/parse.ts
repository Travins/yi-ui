import { findRegion } from "./regions"
import type { AddressMatch, AddressRegion, ParsedAddress } from "./types"

/** 字段标签换成私用区的字符，当作分隔符，同时记住后面是什么 */
const NAME = "\uE001"
const PHONE = "\uE002"
const ADDRESS = "\uE003"
const POSTAL = "\uE004"
const LABELS: [string, string][] = [
  [NAME, "收货人姓名|收件人姓名|收货人|收件人|联系人|姓名|名字"],
  [PHONE, "手机号码|联系电话|联系方式|电话号码|联系手机|手机号|手机|电话"],
  [
    ADDRESS,
    "所在地区|详细地址|收货地址|收件地址|家庭地址|公司地址|省市区|所在地|地区|地址",
  ],
  [POSTAL, "邮政编码|邮编"],
]
const LABEL_PATTERNS = LABELS.map(
  ([mark, words]) =>
    // 标签后面有冒号或空格才算，「地址」两个字也可能出现在正文里
    [
      mark,
      new RegExp(
        `(^|[\\s,;\\uE000-\\uE00F]|\\d)(?:${words})(?:\\s*:|(?=\\s))`,
        "g",
      ),
    ] as const,
)

const MOBILE =
  /(?<!\d)(?:\+?(?:00)?86[-\s]?)?(1[3-9]\d)[-\s]?(\d{4})[-\s]?(\d{4})(?!\d)(?:\s*(?:转|ext\.?|#)\s*(\d{1,6})|-(\d{3,4})(?![\d号幢栋室楼]))?/i
const LANDLINE =
  /(?<!\d)(?:\((0\d{2,3})\)\s*|(0\d{2,3})[-\s]?)(\d{7,8})(?!\d)(?:\s*(?:转|ext\.?|#|-)\s*(\d{1,6}))?/i

const SURNAMES = new Set(
  "赵钱孙李周吴郑王冯陈褚卫蒋沈韩杨朱秦尤许何吕施张孔曹严华金魏陶姜戚谢邹喻柏水窦章云苏潘葛奚范彭郎鲁韦昌马苗凤花方俞任袁柳鲍史唐费廉岑薛雷贺倪汤滕殷罗毕郝邬安常乐于时傅皮卞齐康伍余元卜顾孟平黄和穆萧尹姚邵湛汪祁毛禹狄米贝明臧计伏成戴谈宋茅庞熊纪舒屈项祝董梁杜阮蓝闵席季麻强贾路娄危江童颜郭梅盛林刁钟徐邱骆高夏蔡田樊胡凌霍虞万支柯昝管卢莫经房裘缪干解应宗丁宣邓郁单杭洪包诸左石崔吉龚程邢裴陆荣翁荀羊惠甄曲封储靳段焦巴谷车侯全班仰秋仲伊宁仇栾甘厉祖武符刘景詹束龙叶司黎乔苍双闻莘党翟谭贡劳申冉雍桑桂牛寿通边燕冀尚农温庄晏柴瞿阎连习艾鱼容向古易慎戈廖终居衡步都耿满弘匡国文寇广东欧沃利蔚越隆师巩聂晁勾敖融冷辛阚那简饶曾关蒯相查荆红游权盖益桓公覃肖代付闫佟冼邝麦岳帅涂仝原苑",
)
const COMPOUND =
  /^(?:欧阳|司马|上官|诸葛|东方|皇甫|尉迟|公孙|慕容|司徒|令狐|长孙|宇文|夏侯|南宫|端木|百里|呼延)/
const TITLE = /(?:先生|女士|小姐|老师|同学|经理|师傅|阿姨|叔叔|老板)$/
/** 以这些字结尾的多半是地址，或放件的位置 */
const PLACE =
  /(?:[路街道巷弄号楼栋幢室层村镇乡区县市省苑园店厂门口旁座湾庄屯组队府城院部]|大厦|广场|小区|单元|公寓|中心|大学|学校|公司|驿站|快递柜|丰巢|前台|门卫|物业|保安)$/
const HAN = "[\\u4e00-\\u9fa5]"
const HAN_NAME = new RegExp(`^${HAN}{2,4}$`)
const DOTTED_NAME = new RegExp(`^${HAN}{1,8}(?:·${HAN}{1,8})+$`)
/** 门牌号后面直接跟着姓名：「2幢301室张三」 */
const TRAILING_NAME = new RegExp(
  `^(.*(?:[号楼层栋幢室户座]|单元|\\d))(${HAN}{2,3})$`,
)

const hasSurname = (text: string) =>
  COMPOUND.test(text) || SURNAMES.has(text[0]!)

/** 像不像姓名，0 表示不是，越大越像 */
function nameScore(text: string) {
  if (DOTTED_NAME.test(text)) return 3
  if (TITLE.test(text) && text.length <= 6) return 3
  if (PLACE.test(text)) return 0
  if (HAN_NAME.test(text)) {
    if (!hasSurname(text)) return 1
    // 四个字的姓名很少，除非是复姓
    return text.length < 4 || COMPOUND.test(text) ? 3 : 1
  }
  return /^[A-Za-z][A-Za-z.'-]{1,20}$/.test(text) ? 1 : 0
}

/** 「张三（收）」「张三 收」只留姓名 */
const cleanName = (text: string) =>
  text.replace(/[(（]?收[)）]?$/, "").replace(/^[(（"“]+|[)）"”]+$/g, "")

/** 换成等长的文字，这样识别到的位置能对应回原文 */
function normalize(text: string) {
  return text
    .replace(/[\uFF01-\uFF5E]/g, (char) =>
      String.fromCharCode(char.charCodeAt(0) - 0xfee0),
    )
    .replace(/[\u3000\u00A0]/g, " ")
    .replace(/[。；;|、]/g, ",")
    .replace(/[•・‧]/g, "·")
}

/** 看不见的字符先去掉，`offsets` 记下剩下的字在原文里的位置 */
function strip(source: string) {
  let text = ""
  const offsets: number[] = []
  for (let i = 0; i < source.length; i++) {
    if (/[\u200B-\u200F\u2060\uFEFF\uE000-\uE00F]/.test(source[i]!)) continue
    text += source[i]
    offsets.push(i)
  }
  return { text, offsets }
}

type Part = { text: string; start: number; end: number }

/** 按分隔符切开，去掉两端的横线、斜杠和冒号 */
function splitParts(text: string): Part[] {
  return [...text.matchAll(/[^\s,\uE002-\uE00F]+/g)].flatMap((match) => {
    const lead = /^[-:/]*/.exec(match[0])![0].length
    const body = match[0].slice(lead).replace(/[-:/]+$/, "")
    const start = match.index + lead
    return body ? [{ text: body, start, end: start + body.length }] : []
  })
}

/** 从一段文字里识别收件人、电话、地区和详细地址。 */
function parseAddress(source: string, regions: AddressRegion[]): ParsedAddress {
  const { text: visible, offsets } = strip(source)
  let text = normalize(visible)
  const matches: AddressMatch[] = []
  function mark(field: AddressMatch["field"], start: number, end: number) {
    if (end > start)
      matches.push({
        field,
        start: offsets[start]!,
        end: offsets[end - 1]! + 1,
      })
  }
  /** 取走一段，用标记和空格补足原来的长度 */
  function cut(start: number, end: number, symbol: string) {
    text = text.slice(0, start) + symbol.padEnd(end - start) + text.slice(end)
  }

  let phone = ""
  let extension = ""
  let postalCode = ""

  for (const [symbol, pattern] of LABEL_PATTERNS)
    text = text.replace(
      pattern,
      (all, before: string) =>
        before + symbol.padEnd(all.length - before.length),
    )

  // 有的平台把转接码写在姓名和地址后面：「张三[1234]」
  text = text.replace(/\[(\d{3,4})\]/g, (_, code: string) => {
    extension = code
    return " ".repeat(code.length + 2)
  })
  const mobile = MOBILE.exec(text)
  const call = mobile ?? LANDLINE.exec(text)
  if (call) {
    if (mobile) {
      phone = `${mobile[1]}${mobile[2]}${mobile[3]}`
      extension = mobile[4] ?? mobile[5] ?? extension
    } else {
      phone = `${call[1] ?? call[2]}-${call[3]}`
      extension = call[4] ?? extension
    }
    const end = call.index + call[0].length
    mark("phone", call.index, end)
    cut(call.index, end, PHONE)
  }
  const postal = /(?<=^|[\s,\uE000-\uE00F])\d{6}(?=$|[\s,\uE000-\uE00F])/.exec(
    text,
  )
  if (postal) {
    postalCode = postal[0]
    mark("postalCode", postal.index, postal.index + 6)
    cut(postal.index, postal.index + 6, POSTAL)
  }

  let region: AddressRegion[] = []
  let regionCandidates: AddressRegion[][] = []
  const match = findRegion(regions, text)
  if (match) {
    mark("region", match.start, match.end)
    cut(match.start, match.end, ADDRESS)
    if (match.paths.length === 1) region = match.paths[0]!
    else regionCandidates = match.paths
    // 「所在地区」和「详细地址」里各写了一遍
    const again = region.length ? findRegion(regions, text, region) : null
    if (again?.paths.length === 1) {
      if (again.paths[0]!.length > region.length) region = again.paths[0]!
      mark("region", again.start, again.end)
      cut(again.start, again.end, ADDRESS)
    }
  }

  let name = ""
  for (const labelled of text.matchAll(/\uE001\s*([^,\n\uE000-\uE00F]*)/g)) {
    const value = labelled[1]!.trim()
    const start = labelled.index + labelled[0].length - labelled[1]!.length
    if (!name && value) {
      name = cleanName(value)
      mark("name", start, start + value.length)
    }
    cut(labelled.index, labelled.index + labelled[0].length, ADDRESS)
  }
  const parts = splitParts(text)
  // 电话和地区都没有时，多半不是地址，不猜姓名
  if (!name && (phone || match)) {
    let best = 0
    let at = -1
    parts.forEach((part, i) => {
      const score = nameScore(cleanName(part.text))
      if (score > best) {
        best = score
        at = i
      }
    })
    if (at >= 0) {
      // 英文姓名中间有空格，「Tom Lee」是一个人
      const latin = /^[A-Za-z][A-Za-z.'-]*$/
      let count = 1
      while (
        latin.test(parts[at]!.text) &&
        latin.test(parts[at + count]?.text ?? "")
      )
        count++
      const taken = parts.splice(at, count)
      name = cleanName(taken.map((part) => part.text).join(" "))
      mark("name", taken[0]!.start, taken.at(-1)!.end)
    } else
      for (const part of parts) {
        const tail = TRAILING_NAME.exec(cleanName(part.text))
        if (!tail || !hasSurname(tail[2]!) || PLACE.test(tail[2]!)) continue
        const start = part.start + tail[1]!.length
        name = tail[2]!
        mark("name", start, start + name.length)
        part.text = tail[1]!
        part.end = start
        break
      }
  }
  const detail = parts.filter((part) => !/^[(（]?收[)）]?$/.test(part.text))
  for (const part of detail) mark("detail", part.start, part.end)

  return {
    name,
    phone,
    extension,
    postalCode,
    region,
    regionCandidates,
    detail: detail.map((part) => part.text).join(" "),
    matches: matches.sort((a, b) => a.start - b.start),
  }
}

export { parseAddress }
