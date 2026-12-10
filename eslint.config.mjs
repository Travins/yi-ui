import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // 站点代码一律用按意图预取的链接，避免一屏几十个链接在后台预取整页数据（见 intent-link.tsx）
  {
    files: ["src/app/**", "src/components/**"],
    ignores: ["src/components/site/intent-link.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "next/link",
              message:
                "站点代码请用 @/components/site/intent-link，进入视口时不预取。",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // 本地验收的临时脚本和报告，不入库
    ".qa/**",
    // 第三方技能的原样副本，不按本仓库的规则检查
    ".agents/**",
    ".claude/**",
    ".pi/**",
  ]),
]);

export default eslintConfig;
