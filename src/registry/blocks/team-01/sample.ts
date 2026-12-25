import type { TeamData, TeamMember, TeamRole } from "./types"

type Row = [
  name: string,
  pinyin: string,
  title: string,
  departments: string,
  role?: TeamRole,
  suspended?: boolean,
]
const rows: Row[] = [
  ["周明远", "zhou ming yuan", "总经理", "company", "owner"],
  ["林晓", "lin xiao", "产品负责人", "product", "admin"],
  ["陈默", "chen mo", "研发负责人", "rd", "admin"],
  ["苏敏", "su min", "人事负责人", "hr", "admin"],
  ["许静宜", "xu jing yi", "产品经理", "product"],
  ["沈一诺", "shen yi nuo", "设计负责人", "design,product"],
  ["叶知秋", "ye zhi qiu", "交互设计师", "design"],
  ["顾南", "gu nan", "视觉设计师", "design", "member", true],
  ["赵一鸣", "zhao yi ming", "前端组长", "frontend"],
  ["王思远", "wang si yuan", "前端工程师", "frontend"],
  ["李可", "li ke", "前端工程师", "frontend"],
  ["宋佳", "song jia", "前端工程师", "frontend"],
  ["孙浩然", "sun hao ran", "后端组长", "backend"],
  ["吴桐", "wu tong", "后端工程师", "backend"],
  ["郑凯", "zheng kai", "后端工程师", "backend"],
  ["罗小满", "luo xiao man", "测试组长", "qa"],
  ["梁爽", "liang shuang", "测试工程师", "qa", "member", true],
  ["韩雪", "han xue", "市场负责人", "marketing"],
  ["唐果", "tang guo", "内容运营", "marketing"],
  ["曹颖", "cao ying", "华东销售", "east"],
  ["潘悦", "pan yue", "华南销售", "south"],
  ["程诺", "cheng nuo", "招聘专员", "hr"],
  ["方圆", "fang yuan", "财务负责人", "finance"],
  ["杜若", "du ruo", "外部审计", "finance", "guest"],
  ["秦川", "qin chuan", "外包设计", "design", "guest"],
]

const pad = (value: number) => String(value).padStart(2, "0")

const members: TeamMember[] = rows.map(
  ([name, pinyin, title, departments, role = "member", suspended], i) => ({
    id: `u${1001 + i}`,
    name,
    pinyin,
    title,
    email: `${pinyin.replaceAll(" ", "")}@example.com`,
    departmentIds: departments.split(","),
    role,
    status: suspended ? "suspended" : "active",
    joinedAt: `${2021 + Math.floor(i / 6)}-${pad(1 + ((i * 5) % 12))}-${pad(1 + ((i * 7) % 28))}`,
    // 程诺还没登录过
    lastActiveAt:
      name === "程诺"
        ? undefined
        : `2026-${suspended ? "08" : "12"}-${pad(24 - (i % 9))} ${pad(9 + (i % 10))}:${pad((i * 13) % 60)}`,
  }),
)

/** 示例团队，人名和公司都是虚构的 */
const SAMPLE_TEAM: TeamData = {
  departments: [
    {
      id: "company",
      name: "云岭科技",
      pinyin: "yun ling ke ji",
      children: [
        {
          id: "product",
          name: "产品部",
          pinyin: "chan pin bu",
          children: [{ id: "design", name: "设计组", pinyin: "she ji zu" }],
        },
        {
          id: "rd",
          name: "研发中心",
          pinyin: "yan fa zhong xin",
          children: [
            { id: "frontend", name: "前端组", pinyin: "qian duan zu" },
            { id: "backend", name: "后端组", pinyin: "hou duan zu" },
            { id: "qa", name: "测试组", pinyin: "ce shi zu" },
          ],
        },
        { id: "marketing", name: "市场部", pinyin: "shi chang bu" },
        {
          id: "sales",
          name: "销售部",
          pinyin: "xiao shou bu",
          children: [
            { id: "east", name: "华东区", pinyin: "hua dong qu" },
            { id: "south", name: "华南区", pinyin: "hua nan qu" },
          ],
        },
        { id: "hr", name: "人力资源部", pinyin: "ren li zi yuan bu" },
        { id: "finance", name: "财务部", pinyin: "cai wu bu" },
      ],
    },
  ],
  members,
  invites: [
    {
      id: "i1",
      contact: "jiangwenbo@example.com",
      role: "member",
      departmentIds: ["south"],
      invitedBy: "苏敏",
      expiresAt: "2026-12-30",
    },
    {
      id: "i2",
      contact: "13800138021",
      role: "member",
      departmentIds: ["backend"],
      invitedBy: "陈默",
      expiresAt: "2026-12-28",
    },
    {
      id: "i3",
      contact: "legal@partner.example.com",
      role: "guest",
      departmentIds: [],
      invitedBy: "周明远",
      expiresAt: "2026-12-12",
      expired: true,
    },
  ],
}

export { SAMPLE_TEAM }
