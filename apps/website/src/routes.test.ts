import { expect, test } from "bun:test"
import { fileURLToPath } from "node:url"
import { NodeServices } from "@effect/platform-node"
import { Effect, Layer } from "effect"
import { HtmlHydrate, HtmlServer } from "effect/ui/html"
import { Page } from "./page.ts"
import { navigationFor, resolvePage, routePaths } from "./routes.server.ts"
import { getSections, ownsContentAsset } from "./sections.ts"
import { ThemeServer } from "./theme.ts"

const content = fileURLToPath(new URL("./fixtures/content", import.meta.url))
const production = getSections(false, {})
const renderLayers = Layer.mergeAll(NodeServices.layer, ThemeServer)

test("an authored Markdown essay enters the route list and renders, while a draft does neither", async () => {
  const result = await Effect.gen(function* () {
    const paths = yield* routePaths({ ...production, projects: false }, content)
    const list = yield* resolvePage("/essays/", production, false, content)
    const draft = yield* resolvePage("/essays/draft/", production, false, content)
    const detail = yield* resolvePage("/essays/example/", production, false, content)
    if (detail === undefined) throw new Error("The fixture essay must resolve")
    const props = { year: "2026", navigation: [], page: detail }
    const rendered = yield* HtmlServer.renderToHtml(Page, props, {
      includeProps: true,
      static: true,
    })
    const hydration = yield* HtmlHydrate.decodeProps(Page, rendered.state)
    return { paths, list, draft, rendered, hydration, props }
  }).pipe(Effect.provide(renderLayers), Effect.runPromise)

  expect(result.paths).toContain("/essays/example/")
  expect(result.paths).not.toContain("/essays/draft/")
  expect(result.list).toMatchObject({
    _tag: "Essays",
    groups: [{ year: "2026", essays: [{ slug: "example", title: "Example essay" }] }],
  })
  expect(result.draft).toBeUndefined()
  expect(result.rendered.failures).toEqual([])
  expect(result.rendered.head).toContain("Example essay | Urban Faubion")
  expect(result.rendered.html).toContain('id="example-heading"')
  expect(result.rendered.html).toContain('href="#example-heading"')
  expect(result.rendered.html).toContain('src="/assets/essays/example/figure.png"')
  expect(result.rendered.html).toContain("<strong>emphasis</strong>")
  expect(result.rendered.html).toContain('class="callout-title">Reading note')
  expect(result.rendered.html).toContain('class="shiki github-light github-dark"')
  expect(result.rendered.html).toContain("--shiki-dark")
  expect(result.hydration).toEqual(result.props)
})

test("the site has an empty essay state while published project listings retain direct draft URLs", async () => {
  const result = await Effect.gen(function* () {
    const essays = yield* resolvePage("/essays/", production, false)
    const projects = yield* resolvePage("/projects/", production, false)
    const draft = yield* resolvePage("/projects/ralph/", production, false)
    const published = yield* resolvePage("/projects/dotai/", production, false)
    return { essays, projects, draft, published }
  }).pipe(Effect.provide(NodeServices.layer), Effect.runPromise)

  expect(result.essays).toEqual({ _tag: "Essays", groups: [] })
  if (result.projects?._tag !== "Projects") throw new Error("Projects must resolve")
  expect(result.projects.projects.map(({ slug }) => slug)).toEqual([
    "dotai",
    "agent-skills",
    "dotfiles",
  ])
  expect(result.draft).toMatchObject({ _tag: "Detail", title: "ralph" })
  expect(result.published).toMatchObject({
    _tag: "Detail",
    resources: [{ title: "Repository", href: "https://github.com/urban/dotai" }],
  })
})

test("development switches independently restrict routes, navigation, and section images", async () => {
  const off = getSections(true, {
    SITE_DEV_PROJECTS: "0",
    SITE_DEV_NOW: "0",
    SITE_DEV_ABOUT: "0",
    SITE_DEV_GARDEN: "0",
  })
  const paths = await Promise.all(
    ["projects", "now", "about"].map((section) =>
      resolvePage(`/${section}/`, off, true).pipe(
        Effect.provide(NodeServices.layer),
        Effect.runPromise,
      ),
    ),
  )
  expect(paths).toEqual([undefined, undefined, undefined])
  expect(navigationFor("/", off, true)).toEqual([])
  for (const path of [
    "projects/logo.png",
    "now/2026-11/reader.png",
    "about/photo.jpg",
    "vault/note.png",
  ]) {
    expect(ownsContentAsset(path, off)).toBe(false)
  }

  const now = getSections(true, { SITE_DEV_PROJECTS: "0", SITE_DEV_ABOUT: "0" })
  expect(ownsContentAsset("now/2026-11/reader.png", now)).toBe(true)
  expect(ownsContentAsset("now/2026-11/reader.png", production)).toBe(false)
  expect(navigationFor("/now/", now, true)).toEqual([{ href: "/now/", text: "Now", current: true }])
  expect(navigationFor("/", production, false)).toEqual([])
  expect(getSections(false, { SITE_DEV_ABOUT: "0" }).about).toBe(true)
})
