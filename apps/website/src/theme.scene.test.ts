import { test } from "bun:test"
import { HtmlLocator, HtmlScene } from "effect/ui/html/testing"
import { RestoreTheme, Theme, ThemeMessage } from "./theme.ts"

test("the theme buttons expose which preference is selected", () => {
  const dark = HtmlLocator.role("button", { name: "Dark theme" })
  const system = HtmlLocator.role("button", { name: "System theme" })

  HtmlScene.start(Theme, {})
    .resolve(RestoreTheme, ThemeMessage.Restored({ preference: "system" }))
    .expect(system)
    .toHaveAttribute("aria-pressed", "true")
    .expect(dark)
    .toHaveAttribute("type", "button")
    .click(dark)
    .expect(dark)
    .toHaveAttribute("aria-pressed", "true")
    .expect(system)
    .toHaveAttribute("aria-pressed", "false")
})
