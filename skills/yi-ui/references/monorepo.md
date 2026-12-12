# 在 Monorepo 里安装 Yi UI

以下在 shadcn 官方 monorepo 模板（`init --monorepo`）上实测，其他结构按 `components.json` 的 `aliases` 对应调整。

- **组件在应用目录或 UI 包目录安装都可以。** 组件和它用到的 `hooks`、`lib` 都会写进 UI 包，npm 包也装在 UI 包。
- **组件要在 UI 包目录预览。** 应用目录的 `--dry-run` 不准：`hooks`、`lib` 显示写进应用，导入路径也是 `@/...`，实际安装时都在 UI 包。
- **从 UI 包的路径导入。** 比如 `@workspace/ui/components/number-stepper/number-stepper`，包名以项目为准，不要照抄 `@/components/ui/...`。
- **UI 包要用 `Bundler` 解析。** 组件内部有相对导入，模板的 `NodeNext` 会让 UI 包的 `tsc` 报 TS2835，应用构建不受影响。在 UI 包的 `tsconfig.json` 里设 `"module": "ESNext"`、`"moduleResolution": "Bundler"`，不要逐个给导入加扩展名。
- **区块和页面要多做两步。** 它们的代码写进应用，但 CLI 仍把 npm 包装进 UI 包。
  1. 安装前，把应用 `components.json` 里的 `aliases.hooks` 和 `aliases.lib` 改成 UI 包的路径（如 `@workspace/ui/hooks`、`@workspace/ui/lib`），否则区块会从应用里导入这些文件而找不到。这是对项目配置的修改，先告诉用户。
  2. 安装后，跑一次类型检查，把报 `Cannot find module` 的包加到应用的依赖里。
