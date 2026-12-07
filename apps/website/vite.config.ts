import { DevToolsVite } from "@effect/ui-devtools/node"
import tailwind from "@tailwindcss/vite"
import { plugin as htmlServer } from "effect/ui/html/HtmlServerVite"
import { defineConfig } from "vite"
import { contentAssets } from "./src/content-assets.ts"
import { getSections } from "./src/sections.ts"

export default defineConfig(({ command, isPreview }) => ({
  appType: "mpa",
  define: {
    "import.meta.env.SITE_GARDEN_ENABLED": JSON.stringify(
      getSections(command === "serve" && !isPreview, process.env).garden,
    ),
  },
  plugins: [
    tailwind(),
    contentAssets(),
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
