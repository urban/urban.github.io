import { Monitor, Moon, Sun } from "lucide-static"
import { Context, Effect, Layer, Result, Schema, Stream } from "effect"
import { Command, Subscription, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Button } from "effect/ui/kit"
import { icon } from "./icons.ts"

export const Preference = Schema.Literals(["system", "light", "dark"])

export const ThemeMessage = UiSchema.TaggedEnum({
  Restored: { preference: Preference },
  Selected: { preference: Preference },
  SystemChanged: { dark: Schema.Boolean },
})

export class RestoreTheme extends Command.Service<RestoreTheme>()("Theme/Restore", {
  success: ThemeMessage.cases.Restored,
}) {}

export class PersistTheme extends Command.Service<PersistTheme>()("Theme/Persist", {
  args: { preference: Preference },
}) {}

export class ApplySystemTheme extends Command.Service<ApplySystemTheme>()("Theme/ApplySystem", {
  args: { dark: Schema.Boolean },
}) {}

export class ThemeMedia extends Context.Service<ThemeMedia, Stream.Stream<boolean>>()(
  "Theme/Media",
) {}

const preferenceKey = "colorScheme"
const mediaQuery = "(prefers-color-scheme: dark)"
const decodePreference = Schema.decodeUnknownResult(Preference)

const readPreference = (): typeof Preference.Type => {
  try {
    return Result.getOrElse(decodePreference(localStorage.getItem(preferenceKey)), () => "system")
  } catch {
    return "system"
  }
}

const applyTheme = (dark: boolean) => {
  const documentClass = document.documentElement.classList
  if (documentClass.contains("dark") === dark) return

  const style = document.createElement("style")
  style.textContent = "*{transition:none!important}"
  document.head.append(style)
  documentClass.toggle("dark", dark)
  void window.getComputedStyle(style).opacity
  style.remove()
}

const prefersDark = (preference: typeof Preference.Type) =>
  preference === "dark" || (preference === "system" && window.matchMedia(mediaQuery).matches)

const savePreference = (preference: typeof Preference.Type) => {
  try {
    localStorage.setItem(preferenceKey, preference)
  } catch {
    // The current page can still switch themes with storage unavailable.
  }
}

const browserTheme = (
  restore: () => typeof Preference.Type,
  save?: (preference: typeof Preference.Type) => void,
) =>
  Layer.mergeAll(
    RestoreTheme.toLayer(() => Effect.sync(() => ThemeMessage.Restored({ preference: restore() }))),
    PersistTheme.toLayer(({ preference }) =>
      Effect.sync(() => {
        save?.(preference)
        applyTheme(prefersDark(preference))
      }),
    ),
    ApplySystemTheme.toLayer(({ dark }) => Effect.sync(() => applyTheme(dark))),
    Layer.sync(ThemeMedia, () =>
      Stream.fromEventListener<MediaQueryListEvent>(window.matchMedia(mediaQuery), "change").pipe(
        Stream.map((event) => event.matches),
      ),
    ),
  )

export const ThemeBrowser = browserTheme(readPreference, savePreference)

// A Workbench case owns its document palette for the lifetime of the preview.
export const themePreview = (preference: typeof Preference.Type) =>
  browserTheme(() => preference).pipe(
    Layer.provide(
      Layer.effectDiscard(
        Effect.acquireRelease(
          Effect.sync(() => {
            const wasDark = document.documentElement.classList.contains("dark")
            applyTheme(prefersDark(preference))
            return wasDark
          }),
          (wasDark) => Effect.sync(() => applyTheme(wasDark)),
        ),
      ),
    ),
  )

// Theme effects are deferred until the client adopts the server's model.
export const ThemeServer = Layer.mergeAll(
  RestoreTheme.toLayer(() => Effect.succeed(ThemeMessage.Restored({ preference: "system" }))),
  PersistTheme.toLayer(() => Effect.void),
  ApplySystemTheme.toLayer(() => Effect.void),
  Layer.succeed(ThemeMedia, Stream.empty),
)

const choices = [
  { preference: "light", title: "Light theme", svg: Sun },
  { preference: "dark", title: "Dark theme", svg: Moon },
  { preference: "system", title: "System theme", svg: Monitor },
] satisfies ReadonlyArray<{
  readonly preference: typeof Preference.Type
  readonly title: string
  readonly svg: string
}>

export const Theme = Html.component({
  name: "Theme",
  model: Schema.Struct({ preference: Preference, restoring: Schema.Boolean }),
  message: ThemeMessage,
}).make({
  init: ($) => $.set({ preference: "system", restoring: true }).run(RestoreTheme.make()),
  update: {
    Restored: ($, { preference }) =>
      $.model.restoring ? $.evolve({ preference, restoring: false }) : $.model,
    Selected: ($, { preference }) =>
      $.evolve({ preference, restoring: false }).run(PersistTheme.make({ preference })),
    SystemChanged: ($, { dark }) =>
      $.model.preference === "system" ? $.run(ApplySystemTheme.make({ dark })) : $.model,
  },
  subscriptions: ({ model }) => [
    model.preference === "system" &&
      Subscription.make(
        "system-theme",
        Stream.unwrap(ThemeMedia).pipe(Stream.map((dark) => ThemeMessage.SystemChanged({ dark }))),
      ),
  ],
  view: (h, { preference }) =>
    h.div
      .class("theme-switcher")
      .attrs({ role: "group", "aria-label": "Color theme" })
      .children(
        choices.map((choice) =>
          Button(h, { onPress: ThemeMessage.Selected({ preference: choice.preference }) })
            .id(`${choice.preference}-theme-button`)
            .class("site-button")
            .attrs({
              "data-variant": "ghost",
              "aria-label": choice.title,
              "aria-pressed": choice.preference === preference ? "true" : "false",
            })
            .children(icon(h, choice.svg)),
        ),
      ),
})
