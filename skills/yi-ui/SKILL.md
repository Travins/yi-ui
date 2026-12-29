---
name: yi-ui
description: 在使用者项目中选择、安装、升级或组合 Yi UI（yiui.dev、@yiui）的组件、区块和页面。用户明确指定 Yi UI，或项目已有 Yi UI 导入或安装记录时使用。仅涉及通用 shadcn 且无 Yi UI 上下文，或维护 Yi UI 仓库自身时跳过。
license: MIT
metadata:
  author: Travins
---

# Yi UI

中文优先的 shadcn registry 组件库，面向 React 19、Tailwind CSS v4 和 Base UI 底座的 shadcn 项目。组件以源码形式装进项目，装完就是项目自己的代码，可以直接改。

不确定的 API 不要猜，先读文档。每个条目都有给 Agent 读的 Markdown，含示例代码和属性表：

```
https://yiui.dev/md/components/<条目>.md
https://yiui.dev/md/blocks/<条目>.md
https://yiui.dev/md/pages/<条目>.md
```

全部条目、导入路径和说明见 [references/catalog.md](references/catalog.md)。

## 工作流程

按请求选择步骤。只咨询选型时查目录和文档。已有组件优先读本地源码和调用方，线上文档可能对应更新版本。需要安装或升级时先确认项目目录、包管理器和已有定制。monorepo 先读 [references/monorepo.md](references/monorepo.md)，再决定从哪里预览和安装。

1. **看底座。** 读 `components.json`，`style` 以 `base-` 开头才算匹配。用户要求新建项目时运行 `pnpm dlx shadcn@latest init -t next -b base -p nova -n my-app`。是 Radix 底座时先告诉用户：大部分条目能用，但不推荐，`app-shell-01` 需要手改；不要自行迁移底座。
2. **选条目。** 查 catalog。基础原语（按钮、对话框、下拉菜单等）用 shadcn 官方组件，不要用 Yi UI 硬凑，也不要重新实现 catalog 里已有的东西。
3. **读文档。** 读该条目的 `/md/` 文档，特别是「注意事项」。
4. **预览再装。** 先用 `--dry-run` 看会写哪些文件，有 `overwrite` 时用 `--diff` 看具体改动。
   - `--diff` 一次只显示前 5 个文件，提示 `Showing 5 of N files` 时，其余的逐个用 `--diff <路径>` 看。
   - 依赖项也可能被标 `overwrite`，比如项目改过的 `button`。内容不同的文件不要覆盖，先把差异告诉用户；只提示 `Formatting-only changes` 的可以忽略。
   - `-y` 不会跳过覆盖确认；`--overwrite` 会覆盖全部，只在用户同意后使用。
   - 拒绝覆盖后 CLI 仍可能写入 npm 依赖和全局样式，装完看一眼 `package.json` 和全局样式。首次安装会往 `components.json` 写入 `registries.@yiui`，属正常。

   ```bash
   pnpm dlx shadcn@latest add @yiui/<条目> --dry-run
   pnpm dlx shadcn@latest add @yiui/<条目> --dry-run --diff  # 有 overwrite 时
   pnpm dlx shadcn@latest add @yiui/<条目>
   ```

   按项目实际的包管理器换命令。CLI 不认识 `@yiui` 时改用 `https://yiui.dev/r/<条目>.json`。依赖的条目和 npm 包会一起装上。
5. **写代码并验证。** 跑项目的类型检查和构建，然后在真实浏览器里操作一遍，构建通过不代表运行没问题。桌面和手机都要看，包括亮暗模式。手机上的控件加高由 `pointer: coarse` 触发，只缩窄视口看不到，要用触屏模拟；底部面板在触屏下出现，方条下拉、日期范围、省市区在视口窄于 640px 时也会出现。

## 容易写错的地方

- **导入路径带子目录。** 是 `@/components/ui/number-stepper/number-stepper`，不是 `@/components/ui/number-stepper`。catalog 写的是单应用项目的默认路径，实际前缀由 `components.json` 的 `aliases` 决定，以装好的文件为准。
- **Base UI 用 `render`。** shadcn 原语的自定义触发器用 `render` 属性，不是 Radix 的 `asChild`。
- **颜色只用主题变量。** 用 `bg-background`、`text-muted-foreground`、`border-edge` 这类 token，不写十六进制或 `bg-blue-500`，否则亮暗模式和颜色主题会失效。`border-edge` 的变量由安装的 Yi UI 条目写入全局样式；项目里还没有 Yi UI 条目时先用 `border-border`。
- **按钮高度只有三档。** 通过 `Button` 的 `size` 取得：`sm` 28px、`default` 32px、`lg` 36px，图标按钮对应 `icon-sm`、`icon`、`icon-lg`；触屏上自动加高到 36、40、44px。不要写 `h-*`。同一行的按钮用同一档，表单提交按钮至少和同表单控件同档。
- **不要穿透内部结构改样式。** 优先用组件的属性和 `className`；确实要定位内部元素时用文档列出的 `data-slot`。
- **文案走 `labels`。** 组件内置中文文案，要改就传 `labels`，不要改 JSX。
- **受控和非受控二选一。** `value` 搭 `onValueChange`，或者只用 `defaultValue`。
- **焦点画廊只识别直接子级。** 把 `FocusGalleryItem` 和 `FocusGalleryControls` 并列放进 `FocusGallery`，圆角类写在项上，倒影只传静态封面。`loop` 至少需要 5 项，`autoplay` 单独开启时播到末项就停。受控自动播放要在 `onValueChange` 中更新 `value`。
- **不要写死错误。** 把 `error` 按当前值计算，值改对后错误要消失。
- **持久化和时间相关的内容防 hydration 不匹配。** 渲染期间不读 `Date.now()`、`Math.random()`、`window`。主题类条目要求在 `<html>` 上加 `suppressHydrationWarning`，以该条目文档为准。

## 方条控件

方条文本框、方条下拉、颜色选择、数值滑块、分段选择、开关、金额、手机号、证件号、数量等共用一套高度和外观，可以放在同一张表单里，`size` 也是同一张表。

- **传 `label`。** 窄容器下由控件按各自断点把标签挪到条上方，不要自己写一份。
- **方条日期范围用本地日期。** `bar-date-range` 的 `from` 和 `to` 是 `YYYY-MM-DD`，包含首尾两天。未选传 `null`，提交字段为 `${name}_from` 和 `${name}_to`。将业务时区的日期直接传入，避免转成 UTC 时间戳后截取日期。
- **方条日期选择输入无效时值是 `null`。** `bar-date` 的值是 `YYYY-MM-DD` 字符串，不是 `Date`。生日用 `startView="year"` 和 `presets={[]}`；周末、节假日用 `disabledDate` 禁用，手输也会校验。
- **部门人员选择的值是 ID。** `member-picker` 选人时勾整个部门，存下的是当时每个人的 ID。要让新入职的人自动生效，用 `select="department"` 存部门 ID。拼音搜索需要在数据里提供 `pinyin`，音节用空格隔开。
- **审批流程不用传节点状态。** `approval-flow` 从人员的 `status` 算出节点状态。`availableActions` 只看流程，不代替权限校验；正式环境由服务端推进，提交后换上接口返回的 `nodes`。
- **报销审批页自己不存单据。** `expense-01` 的 `onSubmit` 和 `onAction` 完成后，要把服务端返回的单据传回 `claim`，界面才会进入下一步。金额是整数分。`sample-service.ts` 和页面里的身份切换只供演示，接入时换掉；合计、审批人和权限由服务端计算。
- **地址识别的结果要先判断再填。** `address-parser` 没识别到的项是空串或空数组，直接赋值会清掉已填内容。地区数据用 `regions` 传入，`region.at(-1).code` 可作为 `region-picker` 的值；只识别到市时要让用户补选区县。
- **随表单提交用 `name`。** 提交的是不带格式的原始值，支持 `form` 和表单重置。
- **排成工具栏用 `grid-toolbar`。** 方条文本框、方条下拉、分段选择、颜色选择、数量选择、金额、手机号、证件号放进 `GridToolbarItem` 后，会自动去掉外框铺满整格，不要手动改边框。格子默认按内容定宽，要占满剩余宽度时传 `grow`，并给 `min-w-*`。行高由 `GridToolbar` 的 `size` 决定，控件自己的 `size` 在格子里不起作用。其他控件放进去之前先实测。

## 订单后台

订单后台接入、已有导航合并和订单接口约定见 [references/orders-console.md](references/orders-console.md)，需要导航时选 `orders-console-01`，只需列表时选 `orders-01`，接入前先读。

## 布局和主题

- **线条网格：** 用 `grid-layout` 的原语搭页面骨架，不要每页手写边框。
- **左侧导航 + 右侧详情面板：** 右侧用 `context-panel`，不要再放一个官方 `Sidebar`（包括 `sidebar-04`）。官方 `SidebarProvider` 只有一份开合状态，两栏会被 ⌘B 一起收起。`ContextPanelProvider` 包住 `SidebarInset` 和 `ContextPanel`，页面用 `ContextPanelContent` 声明内容；没有内容的页面不会出现开合按钮。
- **颜色主题：** `pnpm dlx shadcn@latest add https://yiui.dev/r/theme-<id>.json`，详见 https://yiui.dev/docs/theming/ 。
- **区块和页面：** 其中的页面文件按 Next.js App Router 写，会写入 `app/` 下的固定路径，安装前务必 `--dry-run`。

## 环境问题

CLI 报 `other side closed` 时，通常是 SOCKS 代理导致的，去掉它再试：`env -u ALL_PROXY -u all_proxy pnpm dlx shadcn@latest add @yiui/<条目>`。

## 发现问题时

Yi UI 的问题不要只在本地绕过去。如果怀疑是组件本身的 bug 或文档有误：

1. 先在干净用法下复现，排除项目自己的改动。
2. 告诉用户，征得同意后提 issue：`gh issue create -R Travins/yi-ui`，或打开 https://github.com/Travins/yi-ui/issues/new 。
3. 写清条目名、复现步骤、期望和实际结果，以及浏览器、亮暗模式、视口宽度。不要附上用户项目的私有代码或数据。

本地需要先绕过时，在代码旁注释 issue 链接，修复后再去掉。
