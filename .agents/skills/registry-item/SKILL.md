---
name: registry-item
description: 在 yiui.dev 新增或修改 shadcn registry 条目（组件、区块、页面、主题）的步骤：源码位置、registry.json、演示、MDX 文档、构建与安装验证。
metadata:
  internal: true
---

# 新增 registry 条目

代码写法见 `component-conventions`，验收标准见 `component-acceptance`。颜色主题只改 `src/lib/themes.ts`，再跑 `pnpm registry:build`。

## 步骤

1. **源码**：`src/registry/{ui,blocks,pages}/<name>/`，入口 `<name>.tsx`，可多文件；页面含 `page.tsx`。
2. **登记 `registry.json`**
   - `name`、`type`、`title`、`description`（中文）。
   - `dependencies` 写 npm 包；`registryDependencies` 写 shadcn 组件名，或本站条目的完整 URL。
   - `files` 列出全部文件；页面文件必须写 `target`（如 `app/page.tsx`）。两个条目有意写同一个路由文件时，按 `orders-console-01` 的 `meta.overrides` 登记。
   - 新的工具类、CSS 变量写进 `css` / `cssVars`。grid-layout 条目的 `css` 由 `src/styles/grid.css` 生成，不手改。
3. **演示**：`src/registry/examples/<name>-demo.tsx`，默认导出一个组件；其他示例用 `<name>-<variant>-demo.tsx`。新增后跑 `pnpm registry:index`，预览才能找到。
4. **文档**：`content/docs/<components|blocks|pages>/<name>.mdx`
   - frontmatter：`title`、`description`；新条目加 `status: new`，稳定一两个版本后删掉。
   - `group` 决定侧栏和列表页分组，id 要先在 `src/components/docs/docs-groups.ts` 登记，否则构建报错。
   - 正文可直接用的组件见 `src/components/docs/mdx-components.tsx`，常用 `ComponentPreview`、`BlockViewer`、`InstallCommand`、`PropsTable`（解析首个源码文件的导出）、`ComponentSource`。结构照同类条目的文档写。
5. **使用者技能**：有新的易错点时更新 `skills/yi-ui/SKILL.md`；`catalog.md` 自动生成。
6. **验证**
   ```bash
   pnpm registry:build && pnpm lint && pnpm build
   pnpm qa:install <name>    # 在干净项目里实际安装、检查类型、构建并打开页面
   ```
   `qa:install` 可选参数：`--monorepo`、`--namespace`（用 `@yiui` 安装）、`--fresh`（跳过初始化缓存）、`--keep`（保留项目排查）。报告在 `.qa/`。
