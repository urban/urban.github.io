import { expect, test } from "bun:test"
import { Effect, Layer, Stream } from "effect"
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing"
import { TestHost } from "effect/ui/testing"
import { Home } from "./home.ts"
import {
  ApplySystemTheme,
  PersistTheme,
  type Preference,
  RestoreTheme,
  ThemeMedia,
  ThemeMessage,
} from "./theme.ts"

test("the homepage's theme control persists the selection and a fresh mount restores it", () => {
  let stored: typeof Preference.Type = "system"
  const browser = Layer.mergeAll(
    RestoreTheme.toLayer(() => Effect.sync(() => ThemeMessage.Restored({ preference: stored }))),
    PersistTheme.toLayer(({ preference }) =>
      Effect.sync(() => {
        stored = preference
      }),
    ),
    ApplySystemTheme.toLayer(() => Effect.void),
    Layer.succeed(ThemeMedia, Stream.empty),
  )

  return Effect.gen(function* () {
    const dark = HtmlLocator.role("button", { name: "Dark theme" })
    const mountHome = HtmlPlay.make(Home, { projects: [], year: "2026" })

    yield* Effect.scoped(
      Effect.gen(function* () {
        const home = yield* mountHome
        yield* home.click(dark)
        yield* home.expect(dark).toHaveAttribute("aria-pressed", "true")
        expect(stored).toBe("dark")
      }),
    )

    yield* Effect.scoped(
      Effect.gen(function* () {
        const home = yield* mountHome
        yield* home.expect(dark).toHaveAttribute("aria-pressed", "true")
      }),
    )
  }).pipe(Effect.provide(Layer.mergeAll(TestHost.layer(), browser)), Effect.runPromise)
})
