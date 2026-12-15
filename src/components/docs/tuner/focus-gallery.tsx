import {
  FocusGalleryTuningContext,
  focusGalleryDefaults,
  type FocusGalleryReport,
  type FocusGalleryTuning,
  type FocusGalleryVariant,
} from "@/registry/ui/focus-gallery/focus-gallery"
import { defineTuner } from "./types"

const sliders = [
  ["width", "项宽", 200, 410, 5, "px"],
  ["ratio", "宽高比", 0.75, 1.8, 0.05, ""],
  ["angle", "翻转角度", 0, 80, 1, "°"],
  ["depth", "后退深度", 0, 350, 5, "px"],
  ["first", "首项间距", 0.2, 1.2, 0.01, "倍"],
  ["gap", "后续间距", 0.1, 0.8, 0.01, "倍"],
  ["scale", "侧边缩放", 0.6, 1, 0.01, ""],
  ["opacity", "侧边浓度", 0.3, 1, 0.01, ""],
] as const

export const focusGalleryTuner = defineTuner<
  FocusGalleryTuning,
  FocusGalleryReport
>({
  hint: "调整画廊外观和尺寸",
  context: FocusGalleryTuningContext,
  // 面板按示例筛选。前三个示例各自固定外观，受控示例可切换外观，只留通用参数。
  examples: {
    "focus-gallery-demo": { omit: ["variant"] },
    "focus-gallery-scale-demo": {
      omit: ["variant", "angle", "depth", "first", "gap", "reflection"],
    },
    "focus-gallery-stack-demo": {
      omit: ["variant", "angle", "depth", "reflection"],
    },
    "focus-gallery-controlled-demo": {
      omit: ["angle", "depth", "first", "gap", "reflection"],
    },
  },
  controls: [
    {
      key: "variant",
      type: "segmented",
      label: "外观",
      options: [
        { value: "flow", label: "翻转" },
        { value: "scale", label: "缩放" },
        { value: "stack", label: "堆叠" },
      ],
    },
    ...sliders.map(([key, label, min, max, step, unit]) => ({
      key,
      label,
      type: "slider" as const,
      min,
      max,
      step,
      unit,
    })),
    { key: "reflection", type: "switch", label: "倒影" },
    { key: "forceScript", type: "switch", label: "强制使用脚本兜底" },
  ],
  defaults: {
    variant: "flow",
    ...focusGalleryDefaults.flow,
    reflection: false,
    forceScript: false,
  },
  fromReport: ({ variant, settings, reflection }) => ({
    variant,
    ...settings,
    reflection,
  }),
  toTuning: (values) => ({
    variant: values.variant as FocusGalleryVariant | undefined,
    settings: Object.fromEntries(
      sliders.flatMap(([key]) =>
        typeof values[key] === "number" ? [[key, values[key]]] : [],
      ),
    ),
    reflection: values.reflection as boolean | undefined,
    forceScript: values.forceScript as boolean | undefined,
  }),
})
