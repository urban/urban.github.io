import { expect, test } from "bun:test"
import { Effect } from "effect"
import { HtmlHydrate, HtmlServer } from "effect/ui/html"
import { Home } from "./home.ts"
import { ThemeServer } from "./theme.ts"

test("the static homepage includes content and the props required to hydrate it", async () => {
  const props = {
    year: "2026",
    projects: [
      { slug: "sample", title: "Sample", description: "A project", href: "https://example.com" },
    ],
  }
  const page = await HtmlServer.renderToHtml(Home, props, {
    includeProps: true,
    static: true,
  }).pipe(Effect.provide(ThemeServer), Effect.runPromise)

  expect(page.failures).toEqual([])
  expect(page.html).toContain("View project: Sample")
  expect(page.head).toMatch(/<title(?: [^>]*)?>Home \| Urban Faubion<\/title>/u)
  expect(page.bodyAttributes).toContain('data-layout="home"')
  expect(await HtmlHydrate.decodeProps(Home, page.state).pipe(Effect.runPromise)).toEqual(props)
})
