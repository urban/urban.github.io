import { glob, readFile, realpath } from "node:fs/promises"
import { extname, posix, resolve, sep } from "node:path"
import type { Plugin } from "vite"
import { contentRoot } from "./content.server.ts"
import { getSections, ownsContentAsset } from "./sections.ts"

const mediaTypes: Readonly<Record<string, string>> = {
  ".apng": "image/apng",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".jfif": "image/jpeg",
  ".pjpeg": "image/jpeg",
  ".pjp": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
}

const extensions = Object.keys(mediaTypes)
  .map((value) => value.slice(1))
  .join(",")

const absoluteAsset = async (relativePath: string): Promise<string | undefined> => {
  const root = await realpath(contentRoot)
  const requested = resolve(root, relativePath)
  const file = await realpath(requested)
  return file === requested && file.startsWith(root + sep) ? file : undefined
}

const assetPath = (url: string): string | undefined => {
  if (!url.startsWith("/assets/")) return undefined
  try {
    const value = decodeURIComponent(url.slice(8).split("?")[0] ?? "")
    const parts = value.split("/")
    return value.includes("\\") ||
      parts.some((part) => part === "" || part === "." || part === "..")
      ? undefined
      : value
  } catch {
    return undefined
  }
}

export const contentAssets = (): Plugin => ({
  name: "content-assets",
  configureServer(server) {
    const sections = getSections(true, process.env)
    server.middlewares.use((request, response, next) => {
      const relativePath = assetPath(request.url ?? "")
      const method = request.method
      if (relativePath === undefined || (method !== "GET" && method !== "HEAD")) return next()
      if (!ownsContentAsset(relativePath, sections)) return next()
      const mediaType = mediaTypes[extname(relativePath).toLowerCase()]
      if (mediaType === undefined) return next()

      void (async () => {
        const path = await absoluteAsset(relativePath)
        if (path === undefined) return next()
        const contents = await readFile(path)
        response.setHeader("content-type", mediaType)
        response.setHeader("content-length", contents.byteLength)
        response.end(method === "HEAD" ? undefined : contents)
      })().catch(() => next())
    })
  },
  async generateBundle() {
    if (this.environment.name !== "client") return
    const sections = getSections(false, process.env)
    for await (const entry of glob(`**/*.{${extensions}}`, { cwd: contentRoot })) {
      const relativePath = entry.split(sep).join(posix.sep)
      if (!ownsContentAsset(relativePath, sections)) continue
      const path = await absoluteAsset(relativePath)
      if (path === undefined) continue
      this.emitFile({
        type: "asset",
        fileName: `assets/${relativePath}`,
        source: await readFile(path),
      })
    }
  },
})
