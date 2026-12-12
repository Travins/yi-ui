<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Yi UI（yiui.dev）— 项目 Agent 指南

中文优先的 shadcn 风格组件库（Registry），兼作者作品集。本文件每次都会加载，只写全局规则；写组件、排页面、验收的细则在 `.agents/skills/`，用到时再读。

## 1. 技术栈

- Next.js 16（App Router、Turbopack）、React 19、Node 24（`.nvmrc`）、pnpm 10
- Tailwind CSS v4 + shadcn/ui `base-nova`，底座是 **Base UI**（`@base-ui/react`），不是 Radix
- 内容用 `fumadocs-core` + `fumadocs-mdx`，**不用 `fumadocs-ui`**，页面 UI 自己写
- 动画 `motion`，高亮 `shiki`，亮暗 `next-themes`，部署 Vercel

## 2. 常用命令

Node 版本不对时先 `source ~/.nvm/nvm.sh && nvm use`。git 钩子由 `pnpm install` 启用：提交前查禁提词和 `public/r` 同步，推送前跑 `registry:lint` 和 `pnpm test`。其余按改动手动跑：

| 改动 | 运行 |
|---|---|
| 组件、区块、页面的源码或 `registry.json` | `pnpm registry:build`（产物一起提交）、`pnpm lint`、`pnpm build`，再加下面对应的行 |
| 可交互的组件或示例 | `pnpm qa:interaction <name> --build` |
| 外观或示例 | `pnpm qa:shots <name>`，截图逐张看过 |
| 依赖、`files` 或 `registryDependencies` | `pnpm qa:install <name>`；改了 hook、lib 的安装方式再加 `--monorepo` |
| 文档预览、路由或加载方式 | `pnpm build`、`pnpm qa:loading` |
| 可能引起 hydration 不匹配的改动 | 在 `next dev` 下验证，生产构建不报这类错误 |
| 只改 MDX | `pnpm build` |
| `scripts/` 或颜色、数字等纯函数 | `pnpm test` |
| 分享卡片（`/og/*.png`）出现方块字 | `python3 scripts/build-og-font.py`，提交新的字体子集 |

- `--build` 和 `qa:shots` 用的是构建产物，先跑 `pnpm build`。
- shadcn CLI 报 `other side closed` 是 SOCKS 代理导致的，命令前加 `env -u ALL_PROXY -u all_proxy`。

## 3. 目录约定

```
content/docs/{docs,components,blocks,pages}/   文档 MDX；content/blog/ 博客
src/app/                 路由
src/components/ui/       shadcn 官方原语，CLI 安装，尽量不手改
src/components/site/     站点外壳；站内链接用这里的 intent-link，不直接用 next/link
src/components/docs/     文档渲染组件
src/registry/            ★ 对外发布的源码，唯一真源：ui、blocks、pages、hooks、lib、examples（演示）
src/lib/themes.ts        颜色主题，唯一来源
skills/yi-ui/            给组件使用者的技能；改了组件用法或易错点要同步，评测题在 scripts/skill-evals/
```

生成物不手改，由 `pnpm registry:build` 更新：`public/r/`、`src/registry/__index__.tsx`、`src/styles/themes.css`、`skills/yi-ui/references/catalog.md`。

## 4. 硬性规则

### 禁止提及参考站点
- 任何文件和提交信息都不得出现设计参考站点的名字，也不写“参考/借鉴某网站”。设计来源只描述做法（如“线条网格”“等轴测挤出”）。
- 禁提词清单是仓库根目录的 `.forbidden-terms`，只在维护者本机，由 git 钩子检查；没有该文件时跳过。

### 页面全部预渲染
`pnpm build` 输出里页面只能是 ○ 或 ●，访问只走 CDN。
- 页面和布局禁止 `cookies()`/`headers()`/`searchParams` 等请求期 API、`cache: "no-store"`、Server Actions、`proxy`/middleware。
- 动态路由必须有 `generateStaticParams()` 且 `dynamicParams = false`；生成文本的 Route Handler 必须 `dynamic = "force-static"`。
- 实时数据单独写带 `revalidate` 的 Route Handler（样板 `src/app/api/github-stars/route.ts`），客户端挂载后请求；首屏用构建时的值，请求失败要有兜底，不能让构建失败。

### 界面
- 颜色只用主题变量（`bg-background`、`text-muted-foreground`、`border-edge`……），禁止硬编码。亮暗（`.dark`）和颜色主题（`data-theme`）是两个独立维度，都要看。
- 布局用线条网格原语 `@/registry/ui/grid-layout`，不手写边框；做页面布局前读 `grid-design` 技能。
- 按钮高度只有 `sm` / `default` / `lg` 三档，只通过 `Button` 或 `buttonVariants` 的 `size` 取得；同一行的按钮同一档（尺寸表见 `component-conventions` 第 6 节）。
- 中文用系统字体栈，不打包中文 webfont。

### 语言
- 界面文案、文档、注释、提交信息默认简体中文，代码标识符用英文。不做英文站，英文读者只有 `README.en.md`。
- 组件文案通过 `labels` 可覆盖。

### Registry
- 对外代码只放 `src/registry/`，文档预览、代码展示、`public/r` 都读同一份源码，禁止复制副本。

## 5. 项目级技能（`.agents/skills/`）

`.claude/skills` 和 `.pi/skills` 是软链接。按任务读，不必全读：

| 任务 | 先读 |
|---|---|
| 写或改 `src/registry/` 下的代码 | `component-conventions`（强制） |
| 新增条目，改 `registry.json`、文档 | `registry-item` |
| 新增组件、重做示例、发布前验收 | `component-acceptance` |
| 页面布局 | `grid-design`；与 `frontend-design` 冲突时以它为准 |
| 博客成稿 | `humanizer-zh`（必须过一遍） |

其余是第三方技能，需要时再查：`shadcn`、`vercel-react-best-practices`、`web-design-guidelines`、`next-dev-loop`、`frontend-design`。它们由 `skills-lock.json` 锁定来源，不手改，项目约定写进自己的技能。

## 6. AI 协作约定

`AGENTS.local.md` 是维护者本机的模型分工与环境说明（不入库），存在时一并读取。

- **分支**：在 `dev` 上开发、提交、推送，不触发部署。`master` 推送即上线 yiui.dev，只有维护者确认发布时才把 `dev` 快进过去，不直接在上面提交。
- **发布前**：核对 `README.md` 与 `README.en.md` 的条目列表、特点、命令表；跑 `pnpm qa:install` 和 `pnpm qa:install --monorepo` 验收全部条目。
- **派发任务**：说明要自包含，写清目标、要读的文件和技能、允许改的范围、验收标准。并行任务的文件范围不能重叠，有重叠就串行或用独立 worktree。
- **子 Agent**：不 commit；改完按第 2 节验证；汇报改了哪些文件、做了哪些取舍、没验证到什么。由主控审查后统一提交。
