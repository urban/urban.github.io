import { Component, Mount } from "effect/ui"
import { Effect, Schema } from "effect"
import type { Html } from "effect/ui/html"
import type { GraphVisualizerSelectionChange } from "@urban/graph-view/bootstrap"
import { GRAPH_THEME_SET } from "./garden-theme.ts"
import { MarkdownBody, markdownBlocks } from "./markdown.ts"

class GraphRendererImportError extends Schema.TaggedError<
  GraphRendererImportError,
  { readonly brand: unique symbol }
>()("GraphRendererImportError", { cause: Schema.Defect() }) {}

const graphId = "graph-snapshot"
const Graph = Schema.Struct({
  snapshot: Schema.String,
  selectedNodeId: Schema.String,
})

export const GardenPage = Schema.TaggedStruct("Garden", {
  title: Schema.String,
  description: Schema.String,
  body: MarkdownBody,
  graph: Graph,
  backlinks: Schema.optional(
    Schema.Array(
      Schema.Struct({
        id: Schema.String,
        title: Schema.String,
        href: Schema.String,
        count: Schema.Number,
      }),
    ),
  ),
})

export const gardenHref = (slug: string): string =>
  slug === "index" ? "/garden" : `/garden/${slug}`

const normalizePath = (pathname: string) => pathname.replace(/\/$/u, "")

export const gardenSelectionHref = (
  selection: GraphVisualizerSelectionChange,
  pathname: string,
) => {
  if (selection.type !== "note") return undefined
  const href =
    selection.slug === undefined
      ? (selection.routePath ?? selection.permalink)
      : gardenHref(selection.slug)
  const canonical = normalizePath(href)
  const inGarden = /^\/garden(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)?$/u.test(canonical)
  return inGarden && canonical !== normalizePath(pathname) ? href : undefined
}

const gardenMount = import.meta.env.SITE_GARDEN_ENABLED
  ? Mount.make("GardenGraph", {}, (host: HTMLElement) =>
      Effect.gen(function* () {
        const graph = yield* Effect.tryPromise({
          try: () => import("@urban/graph-view/bootstrap"),
          catch: (cause) => new GraphRendererImportError({ cause }),
        })
        if (!host.isConnected) return Component.noop
        const win = host.ownerDocument.defaultView
        if (win === null) return Component.noop

        yield* Effect.acquireRelease(
          graph
            .bootstrapGraphVisualizerEffect({
              documentObject: host.ownerDocument,
              themeSet: GRAPH_THEME_SET,
              onSelectionChange: (selection) => {
                const href = gardenSelectionHref(selection, win.location.pathname)
                if (href !== undefined && host.isConnected) win.location.assign(href)
              },
            })
            .pipe(
              Effect.tapError((error) =>
                Effect.sync(() => {
                  if (host.isConnected) {
                    graph.renderGraphVisualizerBootstrapError({
                      documentObject: host.ownerDocument,
                      error,
                    })
                  }
                }),
              ),
            ),
          (dispose) => Effect.sync(dispose),
        )
        return Component.noop
      }).pipe(
        Effect.catchCause((cause) =>
          Effect.gen(function* () {
            if (host.isConnected && host.querySelector('[role="alert"]') === null) {
              const alert = host.ownerDocument.createElement("p")
              alert.setAttribute("role", "alert")
              alert.textContent = "Graph unavailable"
              host.replaceChildren(alert)
            }
            yield* Effect.logError(cause)
            return Component.noop
          }),
        ),
      ),
    )
  : undefined

const gardenGraph = <Msg>(h: Html.H<Msg>, graph: typeof Graph.Type, scrollZoom: boolean) => {
  const host = h.section
    .id("app")
    .class("note-graph")
    .attrs({
      "aria-label": "Interactive garden knowledge graph",
      "data-graph-snapshot-script-id": graphId,
      "data-selected-node-id": graph.selectedNodeId,
      "data-scroll-zoom-enabled": String(scrollZoom),
    })
  return [
    gardenMount === undefined ? host : host.onMount(gardenMount({})),
    h.div.id(graphId).attr("hidden", "").children(graph.snapshot),
  ]
}

export const GardenContent = <Msg>(h: Html.H<Msg>, page: typeof GardenPage.Type) =>
  h.div
    .class("site-container")
    .children(
      h.div
        .class("page-stack")
        .children(
          page.backlinks === undefined
            ? null
            : h.a
                .class("site-link")
                .attrs({ "data-variant": "subtle", href: "/garden/" })
                .children("Back to The Garden"),
          h.div
            .class("page-intro")
            .children(
              h.h1.class("site-heading").attr("data-variant", "page").children(page.title),
              h.article.class("prose").children(markdownBlocks(h, page.body)),
            ),
          gardenGraph(h, page.graph, page.backlinks === undefined),
          page.backlinks === undefined
            ? null
            : h.section
                .attr("aria-labelledby", "backlinks-title")
                .children(
                  h.h2
                    .id("backlinks-title")
                    .class("site-heading")
                    .attr("data-variant", "section")
                    .children("Backlinks"),
                  page.backlinks.length === 0
                    ? h.p
                        .class("site-text mt-4")
                        .attr("data-variant", "muted")
                        .children("No backlinks yet.")
                    : h.ul
                        .class("backlinks-list")
                        .children(
                          page.backlinks.map((link) =>
                            h.li
                              .key(link.id)
                              .children(
                                h.a
                                  .class("site-link")
                                  .attrs({ href: link.href, "data-variant": "text" })
                                  .children(link.title),
                                h.span
                                  .class("backlinks-count")
                                  .attr("aria-label", `${link.count} references`)
                                  .children(String(link.count)),
                              ),
                          ),
                        ),
                ),
        ),
    )
