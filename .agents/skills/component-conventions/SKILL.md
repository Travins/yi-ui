---
name: component-conventions
description: 在 yi-ui 仓库编写或修改 src/registry/ 下的组件、区块、页面、hooks、lib 和示例时必读。涉及表单控件时另读表单约定。
metadata:
  internal: true
---

# 组件书写规范

以 shadcn/ui 官方源码的写法为基准，样板见 `src/components/ui/button.tsx`（原语）和 `src/registry/ui/grid-layout/`（复合组件）。旧代码与本规范冲突时以规范为准。改已有条目先检查公开导出、默认值、调用方和已安装项目的用法，保持未涉及的行为兼容。

写表单控件（方条系列、输入、选择、滑块）另读 [references/form-controls.md](references/form-controls.md)。

`pnpm registry:lint` 会检查标了 ⚙ 的规则。单条例外在上一行写 `// registry-lint-disable-next-line <规则 id>`。

## 1. 分层与依赖 ⚙

| 层 | 目录 | 定位 | 可以依赖 |
| --- | --- | --- | --- |
| 组件 | `ui/<name>/` | 单一职责、可组合的原语 | `@/lib/utils`、`@/components/ui/*`、npm 包、hooks、lib、其他组件 |
| 区块 | `blocks/<name>/` | 一个完整的界面区域 | 以上 + 其他区块 |
| 页面 | `pages/<name>/` | 一整页或一套布局 | 以上全部 |
| hook / lib | `hooks/`、`lib/` | 跨条目复用的逻辑 | `@/lib/utils`、npm 包 |
| 演示 | `examples/` 或条目内 `demo.tsx` | 文档预览，不发布 | 任意 |

- 禁止依赖上层，禁止 import 站点私有代码（`src/config`、`src/components/{site,home,docs}`、`src/lib/{source,themes}`）。
- 跨条目依赖在 `registryDependencies` 里写完整 URL：`https://yiui.dev/r/<name>.json`。

## 2. 文件与命名

- 文件和目录 kebab-case，目录名 = registry `name`，入口 = `<name>.tsx`。区块、页面可用语义名，但要在文档「文件结构」里标明入口。
- 单文件超过约 300 行按职责拆分；类型放 `types.ts`，常量和默认文案放 `config.ts`。
- `demo.tsx` 只供 `/view/` 预览，不进 registry `files`；`page.tsx` 是装到用户项目的页面入口。
- 同类区块用 `-01`、`-02` 编号，API 尽量一致。
- 组件名以条目名为前缀（`AgentChatPanel`）；hook 文件 `use-<name>.ts`，导出 `use<Name>`。

## 3. 代码结构

1. ⚙ 组件用函数声明，不用箭头函数；不用 `forwardRef`（React 19 的 ref 就是 prop）。
2. ⚙ 导出统一放文件末尾 `export { A, B }`，禁止 `export default`；`page.tsx`、`layout.tsx`、`demo.tsx` 和 `examples/` 例外。
3. ⚙ 渲染 DOM 的组件根元素要有 `data-slot="<kebab-name>"`；状态用 `data-state` / `data-*` 暴露。
4. Props 类型为 `React.ComponentProps<"元素">`（或 Base UI 的 `Xxx.Props`）& 自有 props，其余 `...props` 透传到根元素；属性写 JSDoc 和 `@default`，文档的属性表由它生成。
5. 类名用 `cn(基础, 变体, className)`，`className` 永远最后。
6. 2 个及以上视觉变体用 `cva` 并导出 `xxxVariants`；变体名统一为 `variant`（外观）、`size`（尺寸）、`tone`（色调）。
7. 多态用 Base UI 的 `render`，不实现 `asChild`。
8. 优先复合组件（Root + Parts），不堆几十个 props；布局类用 ReactNode 插槽。
9. 图标用 `lucide-react`；品牌图标用内联 SVG + `currentColor`。

## 4. Props API 约定

| 场景 | 约定 |
| --- | --- |
| 开关 | `open` / `defaultOpen` / `onOpenChange(open)` |
| 值 | `value` / `defaultValue` / `onValueChange(value)` |
| 受控与非受控 | 两种都支持，用 `src/registry/hooks/use-controllable-state.ts` |
| 枚举 | 字符串字面量联合类型，并导出类型 |
| 异步动作 | `onXxx(payload): Promise<void>`；组件管理 loading 和错误展示，抛出的 `Error.message` 显示给用户 |
| 数据 | 通过 props 传入；组件内只放默认示例数据（`config.ts`） |
| 布尔 | 肯定式命名（`allowSignUp`），不用 `disableXxx` |
| 回调 | 多个参数时传对象 |
| 金额与日期 | 金额用整数分；业务日期用本地 `YYYY-MM-DD`，区间含首尾 |

## 5. 文案

- ⚙ 区块、页面的文案集中为 `config.ts` 里的 `DEFAULT_LABELS`，组件接收 `labels?: Partial<Labels>`。小型组件的少量文案可直接作 props 默认值。
- 日期、数字用 `Intl` 格式化。
- 注释用中文，说明“为什么”，不复述代码。

## 6. 样式

- ⚙ 颜色只用主题 token（`bg-background`、`text-muted-foreground`、`bg-primary/10`、`chart-1..5`），禁止十六进制、`rgb()`、`bg-blue-500`、`text-white`。`dark:` 只在 token 表达不了时用。
- 线条用 `border-edge`；圆角用 `rounded-md/lg/xl`；尺寸优先 `size-*`。
- 入场或简单过渡用 CSS，复杂交互动效用 `motion/react`；常规过渡 150–300ms。分别用 `prefers-reduced-motion` 或 `useReducedMotion()` 处理减少动态效果。
- 内联 `style` 只用于运行时计算值。
- 按钮高度只有三档，通过 `Button` 或 `buttonVariants({ variant, size, className })` 取得，不写 `h-*` / `py-*`：

  | 文字 / 图标按钮 | 桌面 | 触屏 | 用途 |
  | --- | --- | --- | --- |
  | `sm` / `icon-sm` | 28px | 36px | 工具栏、表格行内、文档框内 |
  | `default` / `icon` | 32px | 40px | 表单、对话框、卡片内 |
  | `lg` / `icon-lg` | 36px | 44px | 页面级主操作、手机底部固定栏 |

  - 输入框和方条控件同一张表，触屏由 `pointer-coarse:` 加高。手写的方条字段也要两个高度都写（`h-9 pointer-coarse:h-11`）。
  - 同一行的按钮必须同一档，例外要注释原因；表单里的提交、保存、确认、重试按钮至少和控件同档。
  - `xs` / `icon-xs` 只用于徽标、标签内的微型操作。

## 7. 客户端与预渲染

- 默认服务端可渲染；需要 state、effect、事件时才加 `"use client"`（⚙ 必须是首条语句），并下沉到最小的子组件。
- 渲染期间不读 `Date.now()`、`new Date()`、`Math.random()`、`window`；当前时间用 `use-now` 或由 props 传入。
- ⚙ localStorage 的 key 以 `travinsy:` 开头。
- 演示数据用固定种子，不能每次构建不同。

## 8. 可访问性

- 用语义元素；纯图标按钮有 `aria-label`；切换按钮用 `aria-pressed` / `aria-expanded`；选择组用 radio 语义。
- 需要播报的状态变化用 `aria-live="polite"`，避免把整个交互区域设为实时区域或逐帧播报。
- Tab 顺序合理、Esc 关闭浮层、焦点可见（`focus-visible:ring-3 ring-ring/50`；在 `overflow-hidden` 容器里用 `ring-inset`）。
- 颜色不是唯一信息载体。

## 9. 文档

结构和校对标准见 `component-acceptance` 技能第 4 节。

## 10. 加载与占位

- 依赖尺寸测量、canvas、WebGL 或当前时间的内容，水合前要有同尺寸占位，不能引起布局跳动。样板 `src/registry/ui/globe/globe.tsx`。
- 占位用 `data-slot="<组件>-placeholder"` + `aria-hidden`，绝对定位、不占布局；容器用 `data-ready` 控制淡入，减少动态效果时关闭过渡。
- 加占位层不改变根元素的 `data-slot` 和 `className` 的作用对象。
- 文本类内容在服务端渲染时就必须可见，不能等挂载后才显示。
