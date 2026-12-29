import {
  createSearchAPI,
  type AdvancedIndex,
} from "fumadocs-core/search/server"
import { blogSource, source } from "@/lib/source"
import { searchGroup } from "@/lib/search"
import {
  getRegistryItem,
  hasRegistryItem,
} from "@/components/docs/registry-items"

/** 条目的英文说明也进索引，站内可以用 date picker、login 这类常用叫法搜到 */
function withKeywords(
  slugs: string[],
  data: AdvancedIndex["structuredData"],
): AdvancedIndex["structuredData"] {
  const name = slugs.length === 2 ? slugs[1] : undefined
  if (!name || !hasRegistryItem(name)) return data
  return {
    ...data,
    contents: [
      { heading: undefined, content: getRegistryItem(name).descriptionEn },
      ...data.contents,
    ],
  }
}

export function createSiteSearch() {
  return createSearchAPI("advanced", {
    // 当前 Fumadocs 推荐方案：Intl.Segmenter 按词切分中文和拉丁文字。
    language: "multilingual",
    search: { threshold: 0 },
    indexes: async () => {
      const pages = [...source.getPages(), ...blogSource.getPages()]
      const indexes: AdvancedIndex[] = await Promise.all(
        pages.map(async (page) => ({
          id: `${page.url.replace(/\/$/, "")}/`,
          url: `${page.url.replace(/\/$/, "")}/`,
          // 中英对照条目把英文名拼进标题：既能用英文搜到，结果里也能看到
          title:
            "titleEn" in page.data && page.data.titleEn
              ? `${page.data.title} · ${page.data.titleEn}`
              : page.data.title,
          description: page.data.description,
          breadcrumbs: [searchGroup(page.url)],
          structuredData: withKeywords(page.slugs, page.data.structuredData),
        })),
      )
      indexes.push({
        id: "/themes/",
        url: "/themes/",
        title: "颜色主题",
        breadcrumbs: [searchGroup("/themes/")],
        description: "预览和安装颜色主题，搭配亮色与暗色模式构建界面。",
        structuredData: { headings: [], contents: [] },
      })
      return indexes
    },
  })
}
