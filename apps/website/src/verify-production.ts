import { NodeServices } from "@effect/platform-node"
import { Console, Data, Effect, FileSystem, Path } from "effect"
import { getSections } from "./sections.ts"

class ProductionSectionError extends Data.TaggedError("ProductionSectionError")<{
  readonly message: string
}> {}

const origin = "https://urban.github.io"
const outputDirectory = "dist"
const sections = getSections(false, {})
const disabled = [
  { enabled: sections.projects, route: "projects", assets: "projects" },
  { enabled: sections.about, route: "about", assets: "about" },
  { enabled: sections.now, route: "now", assets: "now" },
  { enabled: sections.garden, route: "garden", assets: "vault" },
].filter(({ enabled }) => !enabled)
const disabledPaths = disabled.flatMap(({ route, assets }) => [
  route,
  route + ".html",
  `assets/${assets}`,
])
const isWithin = (file: string, prefix: string) => file === prefix || file.startsWith(`${prefix}/`)
const devTools = /(?:__workbench|__effect_ui|@effect\/ui-devtools|\/@vite\/client)/iu
const pixi = /(?:PixiJS|__PIXI_APP_INIT__|node_modules\/pixi\.js)/u

const program = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = yield* Path.Path
  const files = yield* fs.readDirectory(outputDirectory, { recursive: true })
  const htmlFiles = files.filter((file) => file.endsWith(".html"))

  if (!htmlFiles.includes("index.html")) {
    return yield* new ProductionSectionError({ message: "The static homepage is missing" })
  }

  for (const file of files) {
    if (disabledPaths.some((prefix) => isWithin(file, prefix))) {
      return yield* new ProductionSectionError({
        message: `Disabled section output exists: ${file}`,
      })
    }
    if (file.endsWith(".tsbuildinfo") || devTools.test(file)) {
      return yield* new ProductionSectionError({
        message: `Unexpected production artifact: ${file}`,
      })
    }
    if (!file.endsWith(".html") && !file.endsWith(".js")) continue

    const output = yield* fs.readFileString(path.join(outputDirectory, file))
    if (file.endsWith(".js")) {
      if (devTools.test(output) || (!sections.garden && pixi.test(output))) {
        return yield* new ProductionSectionError({
          message: `Unexpected production runtime in ${file}`,
        })
      }
      continue
    }

    const pageUrl = new URL(`/${file}`, origin)
    for (const [, href] of output.matchAll(/\s(?:href|src)\s*=\s*["']([^"']*)["']/giu)) {
      const url = href === undefined ? null : URL.parse(href, pageUrl)
      if (url === null || url.origin !== origin) continue
      const target = url.pathname.slice(1)
      if (devTools.test(target) || disabledPaths.some((prefix) => isWithin(target, prefix))) {
        return yield* new ProductionSectionError({
          message: `Unexpected production link in ${file}: ${href}`,
        })
      }
    }
  }

  const excluded = disabled.map(({ route }) => route).join(", ") || "none"
  return yield* Console.log(
    `Verified ${htmlFiles.length} static pages. Disabled sections: ${excluded}.`,
  )
})

await program.pipe(
  // oxlint-disable-next-line effecttsgo/strict-effect-provide -- This script is the application entry point.
  Effect.provide(NodeServices.layer),
  Effect.runPromise,
)
