import { MarkdownParser } from "effect/ui/html"
import { Case } from "effect/ui/testing"
import { Page } from "./page.ts"
import { themePreview } from "./theme.ts"

export const pageCases = Case.make(Page, {
  article: {
    props: {
      year: "2026",
      navigation: [],
      page: {
        _tag: "Detail",
        collection: "essays",
        title: "Example essay",
        description: "A preview of the Markdown article layout.",
        date: { iso: "2026-01-01", label: "January 1, 2026" },
        readingTime: "1 min read",
        resources: [],
        body: {
          document: MarkdownParser.parseMarkdown(
            "An article starts with a short introduction.\n\n## Notes\n\n- Markdown renders in the reading column.\n- Headings have links.",
            {},
          ),
          assetBase: "/assets/essays/example/",
          highlights: [],
        },
      },
    },
    layer: themePreview("system"),
  },
})
