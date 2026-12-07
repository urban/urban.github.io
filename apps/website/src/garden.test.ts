import { expect, test } from "bun:test"
import { fileURLToPath } from "node:url"
import { NodeServices } from "@effect/platform-node"
import { Effect, Layer, Schema } from "effect"
import { HtmlHydrate, HtmlServer } from "effect/ui/html"
import { GraphSnapshotSchema } from "@urban/build-graph/schema"
import { readGarden } from "./garden.server.ts"
import { gardenSelectionHref } from "./garden.ts"
import { Page } from "./page.ts"
import { navigationFor, resolvePage, routePaths } from "./routes.server.ts"
import { getSections } from "./sections.ts"
import { ThemeServer } from "./theme.ts"

const fixtures = fileURLToPath(new URL("./fixtures/content", import.meta.url))

test("Garden Markdown and the graph share canonical links, publication and backlink counts", async () => {
  const sections = { ...getSections(true, {}), projects: false }
  const result = await Effect.gen(function* () {
    const paths = yield* routePaths(sections, fixtures)
    const index = yield* resolvePage("/garden/", sections, true, fixtures)
    const note = yield* resolvePage("/garden/the-note", sections, true, fixtures)
    const draft = yield* resolvePage("/garden/draft/", sections, true, fixtures)
    const disabled = yield* resolvePage("/garden/", getSections(false, {}), false, fixtures)
    if (index?._tag !== "Garden" || note?._tag !== "Garden") {
      throw new Error("Published garden fixtures must resolve")
    }
    const props = { year: "2026", navigation: [], page: index }
    const rendered = yield* HtmlServer.renderToHtml(Page, props, { includeProps: true })
    const detail = yield* HtmlServer.renderToHtml(Page, { ...props, page: note })
    const hydration = yield* HtmlHydrate.decodeProps(Page, rendered.state)
    const graph = yield* Schema.decodeUnknownEffect(Schema.fromJsonString(GraphSnapshotSchema))(
      index.graph.snapshot,
    )
    return { paths, note, draft, disabled, props, rendered, detail, hydration, graph }
  }).pipe(Effect.provide(Layer.mergeAll(NodeServices.layer, ThemeServer)), Effect.runPromise)

  expect(result.paths.filter((path) => path.startsWith("/garden/"))).toEqual([
    "/garden/the-note/",
    "/garden/",
  ])
  expect(result.disabled).toBeUndefined()
  expect(result.draft).toBeUndefined()
  expect(result.graph.nodes.filter(({ kind }) => kind === "note").map(({ id }) => id)).toEqual([
    "/garden/index",
    "/garden/the-note",
  ])
  expect(result.note.graph).toMatchObject({
    selectedNodeId: "/garden/the-note",
  })
  expect(result.note.backlinks).toMatchObject([{ title: "Test garden", count: 3, href: "/garden" }])
  expect(result.props.page.graph).toMatchObject({
    selectedNodeId: "/garden/index",
  })
  expect(result.props.page.description).toBe(
    "See The note, filename label, and permalink label. Draft <b>hidden</b>.",
  )
  expect(result.rendered.failures).toEqual([])
  expect(result.rendered.html.match(/href="\/garden\/the-note"/gu)).toHaveLength(3)
  expect(result.rendered.html).toContain(
    '<span class="text-sm opacity-75">&lt;b&gt;hidden&lt;/b&gt;</span>',
  )
  expect(result.rendered.html).toContain("<code>[[sample]]</code>")
  expect(result.rendered.html).toContain('aria-label="Interactive garden knowledge graph"')
  expect(result.rendered.html).toContain('data-scroll-zoom-enabled="true"')
  expect(result.detail.html).toContain('data-scroll-zoom-enabled="false"')
  expect(result.hydration).toEqual(result.props)
  expect(navigationFor("/garden/the-note", sections, true)).toContainEqual({
    href: "/garden/",
    text: "The Garden",
    current: true,
  })
})

test("graph selection navigates to another canonical note and leaves the active note alone", () => {
  const note = {
    type: "note",
    nodeId: "/garden/a-note",
    displayLabel: "A note",
    relativePath: "A note.md",
    permalink: "a-note",
    slug: "a-note",
    aliases: [],
  } satisfies Parameters<typeof gardenSelectionHref>[0]

  expect(gardenSelectionHref(note, "/garden/")).toBe("/garden/a-note")
  expect(gardenSelectionHref(note, "/garden/a-note/")).toBeUndefined()
  expect(gardenSelectionHref({ ...note, slug: "index" }, "/garden/a-note")).toBe("/garden")
  expect(gardenSelectionHref({ type: "none" }, "/garden/")).toBeUndefined()
})

test("the Garden rejects an unreferenced alias assigned to two published notes", async () => {
  const directory = fileURLToPath(new URL("./fixtures/duplicate-garden", import.meta.url))
  const error = await readGarden(directory).pipe(
    Effect.flip,
    Effect.provide(NodeServices.layer),
    Effect.runPromise,
  )

  expect(error).toMatchObject({
    _tag: "InvalidContent",
    cause: 'Duplicate alias "notebook" for "index" (Test Garden) and "other-note" (Other note)',
  })
})
