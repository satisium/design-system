import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default [
  {
    ignores: [
      "**/dist/**",
      "**/build/**",
      "**/node_modules/**",
      "docs/**",
      "test-results/**",
      "playwright-report/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["packages/core/src/**/*.ts"],
    ignores: ["packages/core/src/**/*.test.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["node:*"],
              message: "packages/core must remain browser-isomorphic (no node:* imports).",
            },
          ],
          paths: [
            { name: "fs", message: "packages/core must remain browser-isomorphic." },
            { name: "path", message: "packages/core must remain browser-isomorphic." },
            { name: "zlib", message: "packages/core must remain browser-isomorphic." },
            { name: "process", message: "packages/core must remain browser-isomorphic." },
            { name: "react", message: "packages/core must contain zero React imports." },
            { name: "react-dom", message: "packages/core must contain zero React DOM imports." },
          ],
        },
      ],
    },
  },
];
