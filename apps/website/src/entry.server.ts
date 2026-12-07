import { NodeServices } from "@effect/platform-node"
import { DateTime, Effect, type Layer } from "effect"
import { HttpRouter, HttpServerResponse } from "effect/http"
import { HtmlServer } from "effect/ui/html"
import { document } from "virtual:effect/ui/document"
import { readHomeProjects } from "./content.server.ts"
import { Home } from "./home.ts"
import { ThemeServer } from "./theme.ts"

export const prerender = ["/"]

const route: Layer.Layer<never, never, HttpRouter.HttpRouter> = HttpRouter.add(
  "GET",
  "/",
  Effect.gen(function* () {
    const projects = yield* readHomeProjects
    const now = yield* DateTime.now
    const page = yield* HtmlServer.renderToHtml(
      Home,
      { projects, year: String(DateTime.toPartsUtc(now).year) },
      { includeProps: true },
    )
    if (page.failures.length > 0) {
      yield* Effect.logError("Home page rendering failed", page.failures)
      return HttpServerResponse.empty({ status: 500 })
    }

    return HttpServerResponse.html(document(page))
  }).pipe(
    Effect.catch((error) =>
      Effect.logError("Could not read the homepage content", error).pipe(
        Effect.as(HttpServerResponse.empty({ status: 500 })),
      ),
    ),
  ),
).pipe(HttpRouter.provideRequest(NodeServices.layer), HttpRouter.provideRequest(ThemeServer))

export default route
