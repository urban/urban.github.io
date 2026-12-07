import { Effect, Layer, Schema } from "effect"
import { HtmlHydrate } from "effect/ui/html"
import { Home } from "./home.ts"
import { Page } from "./page.ts"
import { ThemeBrowser } from "./theme.ts"
// oxlint-disable-next-line import/no-unassigned-import -- Load global styles.
import "./styles/globals.css"

const HydrationState = Schema.StructWithRest(
  Schema.Struct({
    "~deferred": Schema.optional(Schema.Array(Schema.String)),
    "~static": Schema.optional(Schema.Boolean),
    "~key": Schema.optional(Schema.String),
    "~reported": Schema.optional(Schema.Record(Schema.String, Schema.Unknown)),
  }),
  [Schema.Record(Schema.String, Schema.Unknown)],
)

const container = document.getElementById("site")
const stateText = document.getElementById("state")?.textContent

if (container !== null && stateText) {
  const state = Schema.decodeSync(Schema.fromJsonString(HydrationState))(stateText)
  const root =
    document.body.dataset.layout === "home"
      ? HtmlHydrate.hydrate(Home, HtmlHydrate.decodeProps(Home, state), container, state)
      : HtmlHydrate.hydrate(Page, HtmlHydrate.decodeProps(Page, state), container, state)
  root.pipe(Layer.provide(ThemeBrowser), Layer.launch, Effect.runFork)
}
