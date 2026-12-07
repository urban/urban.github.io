import { expect, test } from "bun:test"
import { Component } from "effect/ui"
import { Story } from "effect/ui/testing"
import { ApplySystemTheme, PersistTheme, RestoreTheme, Theme, ThemeMessage } from "./theme.ts"

test("system changes follow the OS only until an explicit theme is selected", () => {
  const story = Story.start(Theme, {})
  story
    .expectExact(RestoreTheme.make())
    .resolve(RestoreTheme, ThemeMessage.Restored({ preference: "system" }))
    .send(ThemeMessage.SystemChanged({ dark: true }))
    .expectExact(ApplySystemTheme.make({ dark: true }))
    .resolve(ApplySystemTheme, Component.noop)
    .send(ThemeMessage.Selected({ preference: "light" }))
    .expectExact(PersistTheme.make({ preference: "light" }))
    .resolve(PersistTheme, Component.noop)
    .send(ThemeMessage.SystemChanged({ dark: true }))
    .expectExact()

  expect(story.model.preference).toBe("light")
})

test("a stored preference arriving late cannot undo a new selection", () => {
  const story = Story.start(Theme, {})
  story
    .expectExact(RestoreTheme.make())
    .keepPending(RestoreTheme)
    .send(ThemeMessage.Selected({ preference: "light" }))
    .expectExact(RestoreTheme.make(), PersistTheme.make({ preference: "light" }))
    .resolve(PersistTheme, Component.noop)
    .resolve(RestoreTheme, ThemeMessage.Restored({ preference: "dark" }))

  expect(story.model.preference).toBe("light")
})
