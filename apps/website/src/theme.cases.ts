import { Case } from "effect/ui/testing"
import { Theme, themePreview } from "./theme.ts"

export const themeCases = Case.make(Theme, {
  system: {
    props: {},
    model: { preference: "system", restoring: false },
    layer: themePreview("system"),
  },
  light: {
    props: {},
    model: { preference: "light", restoring: false },
    layer: themePreview("light"),
  },
  dark: { props: {}, model: { preference: "dark", restoring: false }, layer: themePreview("dark") },
})
