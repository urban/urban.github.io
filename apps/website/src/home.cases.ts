import { Case } from "effect/ui/testing"
import { Home } from "./home.ts"
import { ThemeBrowser } from "./theme.ts"

export const homeCases = Case.make(Home, {
  empty: { props: { projects: [], year: "2026" }, layer: ThemeBrowser },
  featured: {
    props: {
      year: "2026",
      projects: [
        {
          slug: "example-project",
          title: "An example project",
          description: "A preview of the homepage’s project cards.",
          href: "https://example.com/project",
        },
      ],
    },
    layer: ThemeBrowser,
  },
})
