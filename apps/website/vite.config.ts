import { DevToolsVite } from "@effect/ui-devtools/node"
import tailwind from "@tailwindcss/vite"
import { plugin as htmlServer } from "effect/ui/html/HtmlServerVite"
import { defineConfig } from "vite"

export default defineConfig(({ command, isPreview }) => ({
  plugins: [
    tailwind(),
    ...(command === "serve" && !isPreview
      ? [
          DevToolsVite.plugin({
            workbench: { cases: "/src/**/*.cases.ts", setup: "/src/styles/globals.css" },
          }),
        ]
      : []),
    htmlServer({ entry: "/src/entry.server.ts", origin: "https://urban.github.io" }),
  ],
}))
