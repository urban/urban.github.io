import { Data, Effect, Option } from "effect"
import type { Markdown } from "effect/ui/html"
import { bundledLanguages, codeToTokens, type BundledLanguage } from "shiki"

class HighlightFailure extends Data.TaggedError("HighlightFailure")<{ cause: unknown }> {}

const isBundledLanguage = (name: string): name is BundledLanguage =>
  Object.hasOwn(bundledLanguages, name)

const codeBlocks = (blocks: ReadonlyArray<Markdown.Block>): ReadonlyArray<Markdown.CodeBlock> =>
  blocks.flatMap((block) => {
    switch (block._tag) {
      case "CodeBlock":
        return [block]
      case "List":
        return block.items.flatMap((item) => codeBlocks(item.blocks))
      case "Blockquote":
      case "Island":
        return codeBlocks(block.blocks)
      default:
        return []
    }
  })

export const highlightMarkdown = (document: Markdown.Document) =>
  Effect.forEach(codeBlocks(document.blocks), ({ language, value }) =>
    Effect.gen(function* () {
      const lang = Option.getOrUndefined(language)
      if (lang === undefined || !isBundledLanguage(lang)) return []
      const result = yield* Effect.tryPromise({
        try: () =>
          codeToTokens(value, {
            lang,
            themes: { light: "github-light", dark: "github-dark" },
          }),
        catch: (cause) => new HighlightFailure({ cause }),
      })
      return result.tokens.map((line) =>
        line.map(({ content, htmlStyle }) => ({
          content,
          style: htmlStyle ?? {},
        })),
      )
    }),
  )
