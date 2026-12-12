# 表单控件约定

适用于方条系列、金额输入、省市区选择等表单控件，以及示例里手写的方条字段。新控件先照着 `src/registry/ui/bar-field/` 写。

| 场景 | 约定 |
| --- | --- |
| 随表单提交 | 支持 `name` / `form`，用 `<input type="hidden">` 提交不带格式的原始值；多个值时 `name` 可以是字符串（自动加后缀）或对象 |
| 表单重置 | 非受控时监听所属表单的 `reset` 事件，等一帧后回到 `defaultValue` |
| 错误态 | `aria-invalid` 时方条变红：`aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20`（暗色 `/50`、`/40`）。根元素是字段容器的组件再提供 `error`，文字放控件下方，用 `aria-describedby` 关联 |
| 错误播报 | 常驻一个 `sr-only` 的 `aria-live="polite" aria-atomic="true"` 播报节点（`data-slot="<name>-announcer"`）；可见错误加 `aria-hidden`，不用 `role="alert"` |
| 触屏高度 | `bar` 档在 `pointer-coarse:` 下各加高一档：28 / 32 / 36 → 36 / 40 / 44px；`compact` 不加高 |
| 聚焦样式 | 文字输入聚焦（含 Tab）和下拉打开时用边框加深 + 底色提亮：`focus-within:border-foreground/25 focus-within:bg-background`，下拉用 `data-popup-open:`。外圈 ring 只给非文字控件的键盘 `focus-visible` 和错误态 |
| 点按后的焦点环 | 指针操作后主动转移焦点的控件，用 `pointerFocus` + `data-pointer-focus` 压掉误触发的环，键盘捕获和失焦时复位（样板 `number-stepper`） |
| 窄容器 | 根元素设 `@container`，窄于 20rem 时条内标签 `sr-only`，另渲染一份 `aria-hidden` 的 `<label htmlFor>` 在条上方（`text-xs text-muted-foreground`），值左对齐。不能只把标签藏起来 |
| 弹层 | 触屏或视口窄于 640px 用底部面板，其余用浮层：`(max-width: 639px), (pointer: coarse)`（`bar-select`、`bar-date-range`、`region-picker` 已统一） |
| 触摸手势 | 横向占满的拖动控件用 `touch-action: pan-y`，先判断方向再接管；二维控件只在按住手柄时拖动，空白处留给页面滚动 |
| 工具栏 | 带上 `in-data-[slot=grid-toolbar]:` 适配，放进 `GridToolbarItem` 后无外框和圆角、铺满整格 |
