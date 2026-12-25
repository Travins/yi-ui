import type {
  MemberPickerData,
  MemberPickerMember,
} from "@/registry/ui/member-picker/member-picker"

// [姓名, 拼音, 岗位, 部门]，工号按顺序生成
const people: [string, string, string, ...string[]][] = [
  ["周明远", "zhou ming yuan", "总经理", "company"],
  ["林晓", "lin xiao", "产品负责人", "product"],
  ["许静宜", "xu jing yi", "产品经理", "product"],
  ["高远", "gao yuan", "产品经理", "product"],
  ["沈一诺", "shen yi nuo", "设计负责人", "design", "product"],
  ["叶知秋", "ye zhi qiu", "交互设计师", "design"],
  ["顾南", "gu nan", "视觉设计师", "design"],
  ["陈默", "chen mo", "研发负责人", "rd"],
  ["赵一鸣", "zhao yi ming", "前端组长", "frontend"],
  ["王思远", "wang si yuan", "前端工程师", "frontend"],
  ["李可", "li ke", "前端工程师", "frontend"],
  ["宋佳", "song jia", "前端工程师", "frontend"],
  ["孙浩然", "sun hao ran", "后端组长", "backend"],
  ["吴桐", "wu tong", "后端工程师", "backend"],
  ["郑凯", "zheng kai", "后端工程师", "backend"],
  ["何川", "he chuan", "后端工程师", "backend"],
  ["罗小满", "luo xiao man", "测试组长", "qa"],
  ["梁爽", "liang shuang", "测试工程师", "qa"],
  ["韩雪", "han xue", "市场负责人", "marketing"],
  ["唐果", "tang guo", "内容运营", "marketing"],
  ["邓超群", "deng chao qun", "活动运营", "marketing"],
  ["曹颖", "cao ying", "华东销售", "east"],
  ["彭磊", "peng lei", "华东销售", "east"],
  ["潘悦", "pan yue", "华南销售", "south"],
  ["蒋文博", "jiang wen bo", "华南销售", "south"],
  ["苏敏", "su min", "人事负责人", "hr"],
  ["程诺", "cheng nuo", "招聘专员", "hr"],
  ["方圆", "fang yuan", "财务负责人", "finance"],
  ["傅晴", "fu qing", "会计", "finance"],
]

const members: MemberPickerMember[] = people.map(
  ([name, pinyin, title, ...departmentIds], i) => {
    const id = `u${1001 + i}`
    return { id, name, pinyin, title, departmentIds, keywords: [id] }
  },
)

const organization: MemberPickerData = {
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
}

export { organization }
