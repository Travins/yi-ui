import type { FocusGalleryVariant } from "./config"

// 视图时间轴从右向左推进。两端各留十项，超出可见范围的部分保持透明。
const range = 10

/** 每经过一个吸附点取一帧，帧间由浏览器线性插值，两条路径共用。 */
function frame(effect: FocusGalleryVariant, distance: number) {
  const n = Math.abs(distance)
  const sign = Math.sign(distance)
  const outer = Math.max(0, n - 1)
  const flow = effect === "flow"
  const stack = effect === "stack"
  const decay = flow ? 0.87 : 0.78
  const steps = ((1 - decay ** outer) / (1 - decay)).toFixed(5)
  const offset =
    n && effect !== "scale"
      ? `calc(100% * ${sign} * (var(--fg-first) + var(--fg-gap) * ${steps} - ${n}))`
      : "0%"
  const zoom = n
    ? `calc(var(--fg-scale) * ${(stack ? 0.87 ** outer : 1).toFixed(5)})`
    : "1"
  const rotation = flow
    ? `perspective(900px) translateZ(calc(var(--fg-depth) * ${n ? -1 - outer * 0.5 : 0})) rotateY(calc(var(--fg-angle) * ${-sign}))`
    : ""
  // 会互相重叠的外观不能用透明度淡化，否则会透出后面的项，改由背景色薄罩（fg-veil）完成。
  const side = effect === "scale" && n ? "var(--fg-opacity)" : "1"
  // 到第 --fg-cut 项完全透明。循环时项数少，需要收得更早。
  const alpha = `calc(${side} * clamp(0, var(--fg-cut, ${stack ? 5 : range}) - ${n}, 1))`
  return `${(range - distance) * 5}% {transform:translateX(${offset}) ${rotation} scale(${zoom}); opacity:${alpha}}`
}

function keyframes(effect: FocusGalleryVariant) {
  return `@keyframes fg-${effect} {
    ${Array.from({ length: range * 2 + 1 }, (_, i) => frame(effect, range - i)).join("\n")}
  }`
}

const galleryStyles = `
${keyframes("flow")}
${keyframes("scale")}
${keyframes("stack")}
@keyframes fg-veil { 0%, 45%, 55%, 100% {opacity:calc(1 - var(--fg-opacity))} 50% {opacity:0} }
@keyframes fg-order { from, to {z-index:0} 50% {z-index:1000} }
[data-slot="focus-gallery-viewport"]::before,
[data-slot="focus-gallery-viewport"]::after {
  /* Firefox 不把零高度的末端留白计入可滚动宽度。 */
  align-self:stretch;
  content:"";
  flex:0 0 calc((100% - var(--fg-width)) / 2);
}
[data-slot="focus-gallery"][data-loop] > [data-slot="focus-gallery-viewport"]::before,
[data-slot="focus-gallery"][data-loop] > [data-slot="focus-gallery-viewport"]::after { content:none }
/* 整项取整，避免重排前后滚动位置分别舍入导致半像素位移。 */
[data-slot="focus-gallery"][data-loop] > [data-slot="focus-gallery-viewport"] {
  --fg-width:var(--fg-base-width);
}
@supports (width:round(nearest, 1px, 1px)) {
  [data-slot="focus-gallery"][data-loop] > [data-slot="focus-gallery-viewport"] {
    --fg-width:round(nearest, var(--fg-base-width), 1px);
  }
}
/* 脚本堆叠时让变形层独立合成，避免轨道换位后阴影按不同的分块边界栅格化。 */
[data-slot="focus-gallery-viewport"][data-variant="stack"]:not([data-native]) > [data-slot="focus-gallery-track"][data-loop] > * > [data-slot="focus-gallery-face"] {
  will-change:transform;
}
/* 轨道只裁掉两个极限位置之外的溢出，防止缓冲项本身撑大可滚动范围。 */
[data-slot="focus-gallery-track"]:not([data-loop]) { display:contents }
[data-slot="focus-gallery-track"][data-loop] {
  display:flex;
  min-width:0;
  flex:0 0 calc(100% + var(--fg-steps) * var(--fg-width));
  overflow-x:clip;
  align-items:flex-start;
}
[data-slot="focus-gallery-track"][data-loop]::before {
  content:"";
  order:-1;
  margin-right:calc(50cqw - (var(--fg-buffer) + 0.5) * var(--fg-width));
}
[data-slot="focus-gallery-track"][data-loop] > [data-slot="focus-gallery-item"] { order:var(--fg-slot) }
[data-slot="focus-gallery-item"] {
  width:var(--fg-width);
  aspect-ratio:var(--focus-gallery-ratio, var(--fg-ratio));
  view-timeline: --fg-item x;
  view-timeline-inset:calc(50% - ${range - 0.5} * var(--fg-width));
  --fg-animation:fg-order;
}
[data-slot="focus-gallery-face"] { --fg-animation:var(--fg-effect) }
[data-slot="focus-gallery-face"], [data-slot="focus-gallery-content"] { border-radius:inherit }
[data-slot="focus-gallery-viewport"]:not([data-variant="scale"]) > [data-slot="focus-gallery-track"] > * > * > [data-slot="focus-gallery-content"]::after {
  --fg-animation:fg-veil;
  content:"";
  position:absolute;
  inset:0;
  border-radius:inherit;
  background:var(--background);
  pointer-events:none;
}
[data-slot="focus-gallery-item"], [data-slot="focus-gallery-face"], [data-slot="focus-gallery-content"]::after {
  animation:var(--fg-animation) 1s linear both paused;
}
[data-slot="focus-gallery-item"] {
  animation-delay:calc((var(--fg-initial) - ${range}) * 0.05s);
}
[data-slot="focus-gallery-face"], [data-slot="focus-gallery-content"], [data-slot="focus-gallery-content"]::after {
  animation-delay:inherit;
}
[data-slot="focus-gallery-viewport"]:not([data-ready]) { scroll-snap-type:none }
[data-slot="focus-gallery-viewport"]:not([data-ready]) > [data-slot="focus-gallery-track"] > [data-slot="focus-gallery-item"] {
  left:calc(-1 * var(--fg-start) * var(--fg-width));
}
[data-slot="focus-gallery-viewport"][data-ready][data-native] > [data-slot="focus-gallery-track"] > [data-slot="focus-gallery-item"],
[data-slot="focus-gallery-viewport"][data-ready][data-native] > [data-slot="focus-gallery-track"] > * > [data-slot="focus-gallery-face"],
[data-slot="focus-gallery-viewport"][data-ready][data-native] > [data-slot="focus-gallery-track"] > * > * > [data-slot="focus-gallery-content"]::after {
  animation:var(--fg-animation) auto linear both;
  animation-timeline:--fg-item;
}
@media (prefers-reduced-motion: reduce) {
  [data-slot="focus-gallery-viewport"][data-variant="flow"] > [data-slot="focus-gallery-track"] > * > [data-slot="focus-gallery-face"] {
    --fg-animation:fg-scale;
  }
  /* 翻转此时改用缩放关键帧，已带透明度，不再叠加薄罩。 */
  [data-slot="focus-gallery-viewport"][data-variant="flow"] > [data-slot="focus-gallery-track"] > * > * > [data-slot="focus-gallery-content"]::after {
    content:none;
  }
}
`

// 脚本只更新项本身的延迟，按需传给变形层和薄罩，避免每帧向整棵内容树传递 CSS 变量。
function frameDelay(distance: number) {
  return `${(Math.min(range, Math.max(-range, distance)) - range) * 0.05}s`
}

export { galleryStyles, frameDelay }
