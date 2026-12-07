import { NodeServices } from "@effect/platform-node"
import { DateTime, Effect } from "effect"
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http"
import { HtmlServer } from "effect/ui/html"
import { document } from "virtual:effect/ui/document"
import { publishedProjectCards, readProjects } from "./content.server.ts"
import { Home } from "./home.ts"
import { Page } from "./page.ts"
import { type ContentFailure, navigationFor, resolvePage, routePaths } from "./routes.server.ts"
import { getSections } from "./sections.ts"
import { ThemeServer } from "./theme.ts"

const development = import.meta.env.DEV
const sections = getSections(development, process.env)

export const prerender: Effect.Effect<Array<string>, ContentFailure> = routePaths(
  getSections(false, process.env),
).pipe(
  // oxlint-disable-next-line effecttsgo/strict-effect-provide -- Vite executes this build entry point directly.
  Effect.provide(NodeServices.layer),
)

export default HttpRouter.add(
  "GET",
  "/*",
  Effect.gen(function* () {
    const request = yield* HttpServerRequest.HttpServerRequest
    const { pathname } = new URL(request.url, "https://urban.github.io")
    const year = String(DateTime.toPartsUtc(yield* DateTime.now).year)
    const navigation = navigationFor(pathname, sections, development)
    const options = { includeProps: true }

    const rendered = yield* pathname === "/"
      ? Effect.gen(function* () {
          const projects = sections.projects
            ? publishedProjectCards(yield* readProjects())
            : undefined
          return yield* HtmlServer.renderToHtml(
            Home,
            { year, navigation, ...(projects === undefined ? {} : { projects }) },
            options,
          )
        })
      : resolvePage(pathname, sections, development).pipe(
          Effect.flatMap((page) =>
            page === undefined
              ? Effect.undefined
              : HtmlServer.renderToHtml(Page, { year, navigation, page }, options),
          ),
        )

    if (rendered === undefined) return HttpServerResponse.empty({ status: 404 })
    if (rendered.failures.length > 0) {
      yield* Effect.logError(`Site rendering failed for ${pathname}`, rendered.failures)
      return HttpServerResponse.empty({ status: 500 })
    }
    return HttpServerResponse.html(document(rendered))
  }).pipe(
    Effect.catch((error) =>
      Effect.logError("Could not read site content", error).pipe(
        Effect.as(HttpServerResponse.empty({ status: 500 })),
      ),
    ),
  ),
).pipe(HttpRouter.provideRequest(NodeServices.layer), HttpRouter.provideRequest(ThemeServer))
