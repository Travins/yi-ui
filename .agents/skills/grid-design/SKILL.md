---
name: grid-design
description: 在 yiui.dev 创建或调整页面骨架、区块布局、网格分栏和分隔带时使用。涵盖线条对齐、响应式布局与主题。
metadata:
  internal: true
---

# 线条网格设计规范

## 结构模型

先检查外层布局是否已经提供容器和分隔线。嵌入现有页面的区块复用外层容器。整页只有**一个** `GridContainer`（固定宽度 + 左右竖线），所有内容按"行"自上而下堆叠：

```tsx
import {
  GridColumns,
  GridContainer,
  GridSection,
  GridSeparator,
} from "@/registry/ui/grid-layout/grid-layout"

<GridContainer>
  <GridSection className="px-4 py-6">…</GridSection>   {/* 底部全屏横线 */}
  <GridSeparator />                                     {/* 点阵分隔带 */}
  <GridSection>
    <GridColumns>                                       {/* 虚线分栏 */}
      <div className="p-4">…</div>
      <div className="p-4">…</div>
    </GridColumns>
  </GridSection>
</GridContainer>
```

底层工具类在 `src/styles/grid.css`，像素约定见其中注释：

- `screen-line-top` / `screen-line-bottom`：横跨屏幕的 1px 线，分别占用 `::before` / `::after`，同一元素不要再用这两个伪元素。
- `pattern-*`：分隔带纹路，只通过 `<GridSeparator pattern="…">` 使用。
- `bg-dots` / `bg-grid` / `bg-hatch`：面积底纹，可铺在任意元素上，里面可放文字。
- `border-edge` / `bg-edge` / `divide-edge`：线条颜色，自动适配颜色主题。

## 规则

1. **只画底线**：相邻两行只由上一行的底线分隔，上下都画会变成 2px。页面第一行用 Header 自带的底线。
2. **分隔带**：换主题用 `GridSeparator`，同一主题内用 `GridSection`。默认 `dots`，其他纹路只作局部强调，一页最多再用一种；`label="02 / PROJECTS"` 用于大段落切换，不每条都加。
3. **十字**：`crosshair` 默认关闭；卡片四角可单独用 `GridCrosshair`，父级要有 `relative`。
4. **内边距**：行统一 `px-4`（可选 `sm:px-6`），内容不贴竖线。
5. **页面宽度**：全站 80rem，由 `SiteShell` 设置一次 `--grid-width`，页面不覆盖；正文限制在约 42rem。章节可用「左侧窄编号栏 + 右侧内容」（`md:grid-cols-[9rem_1fr]`），窄屏编号移到标题上方。
6. **容器外空白**保持干净；确需装饰时用 `hidden lg:block`、`aria-hidden`、`pointer-events-none`。
7. **颜色**：线条一律用 `edge`，不用 `border-border`（太重）；默认黑白灰，强调色只来自 `primary`。
8. **字体**：`font-mono` 用于时间、邮箱、坐标、标签等元信息，正文和标题用 `font-sans`。正文 `leading-7`，标题 `tracking-tight`，中英文之间留空格。
9. **图标容器**：`size-8 rounded-md border border-edge bg-muted/50`。

## 自查

- 切换颜色主题和亮暗后，线条都可见且不刺眼。
- 375px 下无横向滚动，分栏正确堆叠。
- 没有双线、断线，十字落在竖线与横线正中。
