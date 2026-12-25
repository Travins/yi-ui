import assert from "node:assert/strict"
import test from "node:test"
import {
  createOrgIndex,
  formatPath,
  hasSelectedChild,
  initials,
  isCovered,
  matchName,
  memberPath,
  memberState,
  searchOrg,
  toggleDepartment,
  toggleMembers,
} from "../src/registry/ui/member-picker/org"

const data = {
  departments: [
    {
      id: "co",
      name: "公司",
      children: [
        {
          id: "rd",
          name: "研发中心",
          pinyin: "yan fa zhong xin",
          children: [
            { id: "fe", name: "前端组", pinyin: "qian duan zu" },
            { id: "be", name: "后端组", pinyin: "hou duan zu" },
          ],
        },
        { id: "hr", name: "人事部", pinyin: "ren shi bu" },
      ],
    },
  ],
  members: [
    { id: "1", name: "陈默", pinyin: "chen mo", departmentIds: ["rd"] },
    {
      id: "2",
      name: "王思远",
      pinyin: "wang si yuan",
      departmentIds: ["fe", "be"],
      keywords: ["YL0002"],
    },
    { id: "3", name: "李可", departmentIds: ["fe"], disabled: true },
    { id: "4", name: "苏敏", pinyin: "su min", departmentIds: ["已撤销"] },
  ],
}
const org = createOrgIndex(data)
const ids = (members: { id: string }[]) => members.map((item) => item.id)

test("部门人数含下级，兼任的人只算一次", () => {
  assert.deepEqual(ids(org.reach("rd")), ["1", "2", "3"])
  assert.deepEqual(ids(org.reach("be")), ["2"])
  assert.deepEqual(org.reach("不存在"), [])
})

test("部门对不上的成员不会消失", () => {
  assert.deepEqual(ids(org.departments.get("co")!.members), ["4"])
  assert.deepEqual(org.unassigned, [])
  const two = createOrgIndex({
    departments: [...data.departments, { id: "co2", name: "分公司" }],
    members: data.members,
  })
  assert.deepEqual(ids(two.unassigned), ["4"])
  assert.equal(memberPath(two, data.members[3]!), "")
})

test("勾选部门时跳过停用的人，再点一次只取消能取消的", () => {
  const fe = org.reach("fe")
  assert.equal(memberState(new Set(["2"]), fe).state, true)
  assert.equal(memberState(new Set(["1"]), org.reach("rd")).state, "mixed")
  assert.equal(memberState(new Set(["3"]), [data.members[2]!]).state, false)
  assert.deepEqual(toggleMembers(["4"], org.reach("rd")), ["4", "1", "2"])
  assert.deepEqual(toggleMembers(["3", "1", "2"], org.reach("rd")), ["3"])
})

test("选中上级部门后收起下级", () => {
  assert.deepEqual(toggleDepartment(org, ["fe", "hr"], "rd"), ["hr", "rd"])
  assert.deepEqual(toggleDepartment(org, ["hr", "rd"], "rd"), ["hr"])
  // 查不到的旧部门原样保留
  assert.deepEqual(toggleDepartment(org, ["旧部门"], "hr"), ["旧部门", "hr"])
  assert.equal(isCovered(org, new Set(["co"]), "fe"), true)
  assert.equal(isCovered(org, new Set(["fe"]), "fe"), false)
  assert.equal(hasSelectedChild(org, new Set(["fe"]), "co"), true)
  assert.equal(hasSelectedChild(org, new Set(["fe"]), "fe"), false)
})

test("按汉字、全拼、首字母和关键词匹配，并给出高亮范围", () => {
  const person = { name: "王思远", pinyin: "wang si yuan" }
  assert.deepEqual(matchName("思远", person), { score: 1, range: [1, 3] })
  assert.deepEqual(matchName("wsy", person), { score: 2, range: [0, 3] })
  assert.deepEqual(matchName("wangs", person), { score: 2, range: [0, 2] })
  assert.deepEqual(matchName("wang si", person), { score: 2, range: [0, 2] })
  assert.deepEqual(matchName("siyuan", person), { score: 3, range: [1, 3] })
  assert.equal(matchName("ang", person), null)
  assert.equal(matchName("wangsiyuanx", person), null)
  assert.equal(matchName("'", person), null)
  assert.deepEqual(matchName("0002", person, ["YL0002"]), { score: 4 })
  assert.equal(matchName("wsy", { name: "王思远" }), null)
  // 音节数和字数不同时仍能搜到，只是不高亮
  assert.deepEqual(matchName("mu", { name: "Mu 慕", pinyin: "mu" })?.score, 0)
  assert.equal(
    matchName("dan", { name: "单于", pinyin: "dan" })?.range,
    undefined,
  )
})

test("选人时人排在部门前面，选部门时不出现人", () => {
  const names = (query: string, select: "member" | "department") =>
    searchOrg(org, query, select).map((item) => item.node.name)
  assert.deepEqual(names("yl0002", "member"), ["王思远"])
  assert.deepEqual(names("端组", "member"), ["前端组", "后端组"])
  assert.deepEqual(names("s", "member"), ["苏敏", "王思远", "人事部"])
  assert.deepEqual(names("s", "department"), ["人事部"])
  assert.deepEqual(names("  ", "member"), [])
})

test("只有一家公司时路径省略公司名", () => {
  assert.equal(
    formatPath(org, org.departments.get("fe")!.path),
    "研发中心 / 前端组",
  )
  assert.equal(formatPath(org, org.departments.get("co")!.path), "公司")
  assert.equal(memberPath(org, data.members[1]!), "研发中心 / 前端组")
})

test("头像文字", () => {
  assert.equal(initials(" 王思远"), "王")
  assert.equal(initials("魏然（已离职）"), "魏")
  assert.equal(initials("Ada King Lovelace"), "AK")
  assert.equal(initials(""), "")
})
