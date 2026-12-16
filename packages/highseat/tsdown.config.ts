import { defineConfig } from "tsdown"
import type { UserConfig } from "tsdown"

const config: UserConfig = defineConfig({
  entry: [
    "src/index.ts",
    "src/react.ts",
    "src/next.ts",
    "src/proxy.ts",
    "src/server.ts",
    "src/mcp.ts",
    "src/api.ts",
    "src/testing.ts",
  ],
  format: "esm",
  platform: "neutral",
  dts: true,
  // Preserve the client boundary in react.js. A shared chunk could run its hooks on the server.
  unbundle: true,
  hash: false,
  sourcemap: true,
  outExtensions: () => ({ js: ".js", dts: ".d.ts" }),
  // The export check verifies that each client file keeps its directive.
  checks: { moduleLevelDirective: false },
})

export default config
