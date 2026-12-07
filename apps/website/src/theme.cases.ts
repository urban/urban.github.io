import { Case } from "effect/ui/testing"
import { Theme, ThemeBrowser } from "./theme.ts"

export const themeCases = Case.make(Theme, {
  system: { props: {}, model: { preference: "system", restoring: false }, layer: ThemeBrowser },
  light: { props: {}, model: { preference: "light", restoring: false }, layer: ThemeBrowser },
  dark: { props: {}, model: { preference: "dark", restoring: false }, layer: ThemeBrowser },
})
