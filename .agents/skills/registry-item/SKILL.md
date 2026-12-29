---
name: registry-item
description: 在 Yi UI 仓库新增 registry 条目，修改依赖、安装目标、预览入口或条目 MDX 时使用。涵盖组件、区块、页面和主题。
metadata:
  internal: true
---

# 维护 registry 条目

代码写法见 `component-conventions`，验收标准见 `component-acceptance`。颜色主题只改 `src/lib/themes.ts`，再跑 `pnpm registry:build`。

先选同类型的现有条目，核对源码、清单、预览和安装目标。修改已有条目只处理受影响的步骤。

## 步骤

1. **源码**：`src/registry/{ui,blocks,pages}/<name>/`，组件入口通常为 `<name>.tsx`，区块和页面按实际文件结构登记，页面含 `page.tsx`。
2. **登记 `registry.json`**
   - `title` 写「中文名 · 英文名」，英文名和 MDX 的 `titleEn` 一致。`description` 先写中文，以「。」结束，再加一句英文，带上别人常搜的叫法（如 date picker、calendar）。shadcn CLI 和 MCP 只搜 `name`、`title`、`description`，没有英文就搜不到；站内界面仍只显示中文。新条目在 `scripts/registry-search.test.ts` 补一个搜索词。
   - `dependencies` 写 npm 包；`registryDependencies` 写 shadcn 组件名，或本站条目的完整 URL。
   - `files` 列出全部文件；页面文件必须写 `target`（如 `app/page.tsx`）。两个条目有意写同一个路由文件时，按 `orders-console-01` 的 `meta.overrides` 登记。
   - 新的工具类、CSS 变量写进 `css` / `cssVars`。grid-layout 条目的 `css` 由 `src/styles/grid.css` 生成，不手改。
3. **演示**：组件默认示例放 `src/registry/examples/<name>-demo.tsx`，附加示例用 `<name>-<variant>-demo.tsx`。区块、页面各自目录必须有 `demo.tsx`，供 `/view/<name>/` 使用。演示入口默认导出，不加入发布清单的 `files`。开发时用 `pnpm registry:index` 刷新索引。
4. **文档**：`content/docs/<components|blocks|pages>/<name>.mdx`
   - frontmatter：`title`、`description`；新条目加 `status: new`，稳定一两个版本后删掉。
   - `group` 决定侧栏和列表页分组，id 要先在 `src/components/docs/docs-groups.ts` 登记，否则构建报错。
   - 正文可直接用的组件见 `src/components/docs/mdx-components.tsx`，常用 `ComponentPreview`、`BlockViewer`、`InstallCommand`、`PropsTable`（解析首个源码文件的导出）、`ComponentSource`。结构照同类条目的文档写。
5. **使用者技能**：有新的易错点时更新 `skills/yi-ui/SKILL.md`；`catalog.md` 自动生成。
6. **验证**
   ```bash
   pnpm lint && pnpm build  # prebuild 会生成 registry
   pnpm qa:install <name>    # 在干净项目里实际安装、检查类型、构建并打开页面
   ```
   新增条目或改安装方式时执行安装检查。涉及共享 hook、lib 或跨包导入时另跑 `pnpm qa:install <name> --monorepo`，核对实际落盘位置和导入路径。只改文档按根指令第 2 节验证。

   `qa:install` 可选参数：`--monorepo`、`--namespace`（用 `@yiui` 安装）、`--fresh`（跳过初始化缓存）、`--keep`（保留项目排查）。报告在 `.qa/`。
