import { Option, Schema } from "effect"
import { type Html, Markdown } from "effect/ui/html"

const Token = Schema.Struct({
  content: Schema.String,
  style: Schema.Record(Schema.String, Schema.String),
})

export const MarkdownBody = Schema.Struct({
  document: Markdown.Document,
  assetBase: Schema.String,
  highlights: Schema.Array(Schema.Array(Schema.Array(Token))),
})

export type MarkdownBody = typeof MarkdownBody.Type

export const inlineText = (node: Markdown.Inline): string => {
  switch (node._tag) {
    case "Text":
    case "InlineCode":
      return node.value
    case "Image":
      return node.alt
    case "HardBreak":
      return "\n"
    default:
      return node.content.map(inlineText).join("")
  }
}

export const normalizeMarkdown = ({ blocks }: Markdown.Document): Markdown.Document => ({
  blocks: blocks.map(normalizeBlock),
})

const normalizeBlock = (block: Markdown.Block): Markdown.Block => {
  if (block._tag === "List") {
    const [first, ...others] = block.items
    const normalizeItem = (item: Markdown.ListItem): Markdown.ListItem => ({
      ...item,
      blocks: item.blocks.map(normalizeBlock),
    })
    return { ...block, items: [normalizeItem(first), ...others.map(normalizeItem)] }
  }
  if (block._tag !== "Blockquote") return block

  const [first, ...remaining] = block.blocks
  const [marker, ...body] = first?._tag === "Paragraph" ? first.content : []
  const match =
    marker?._tag === "Text" ? /^\[!([A-Za-z]+)\](?:([^\n]*)\n?|$)/u.exec(marker.value) : null
  const kind = match?.[1]?.toLowerCase()
  if (kind === undefined || marker?._tag !== "Text" || match === null) {
    return { ...block, blocks: block.blocks.map(normalizeBlock) }
  }

  const text = marker.value.slice(match[0].length)
  const content: ReadonlyArray<Markdown.Inline> = text
    ? [{ _tag: "Text", value: text }, ...body]
    : body
  return {
    _tag: "Island",
    name: "Callout",
    attributes: { kind, title: match[2]?.trim() || kind.slice(0, 1).toUpperCase() + kind.slice(1) },
    blocks: [
      ...(content.length > 0 ? [{ _tag: "Paragraph", content } satisfies Markdown.Paragraph] : []),
      ...remaining.map(normalizeBlock),
    ],
  }
}

const external = (href: string) => href.startsWith("https://") || href.startsWith("http://")

const imageSource = (base: string, source: string): string =>
  source.startsWith("./") ? base + source.slice(2) : source

const imageView = <Msg>(h: Html.H<Msg>, base: string, image: Markdown.Image) =>
  h.img.attrs({
    src: imageSource(base, image.url),
    alt: image.alt,
    title: Option.getOrUndefined(image.title),
  })

export const markdownBlocks = <Msg>(host: Html.H<Msg>, body: MarkdownBody) =>
  Markdown.viewBlocks(host, body.document, {
    inlineIslands: {
      GardenWikiLink: (h, { href }, content) =>
        href === undefined
          ? h.span.class("text-sm opacity-75").children(content)
          : h.a.class("styled-link").attr("href", href).children(h.span.children(content)),
    },
    islands: {
      Callout: (h, attributes, content) =>
        h.aside
          .class("callout")
          .attr("data-callout", attributes.kind)
          .children(h.p.class("callout-title").children(attributes.title ?? ""), content),
    },
    views: {
      Heading: (h, heading, content) => {
        if (heading.level !== 2 && heading.level !== 3) {
          return Markdown.defaultViews.Heading(h, heading, content)
        }
        const id = heading.content.map(inlineText).join("").toLowerCase().replaceAll(" ", "-")
        const tag = heading.level === 2 ? h.h2 : h.h3
        return tag
          .id(id)
          .style({ position: "relative" })
          .children(
            h.a.class("anchor").attrs({ href: `#${id}`, "aria-label": "Link to self" }),
            content,
          )
      },
      Link: (h, link, content) =>
        h.a
          .class("styled-link")
          .attrs({ href: link.url, title: Option.getOrUndefined(link.title) })
          .children(
            h.span.children(
              content,
              external(link.url) ? h.span.class("external-link").attr("aria-hidden", "true") : null,
            ),
          ),
      Image: (h, image) => imageView(h, body.assetBase, image),
      Paragraph: (h, paragraph, content) => {
        const [first] = paragraph.content
        return paragraph.content.length === 1 && first?._tag === "Image"
          ? imageView(h, body.assetBase, first)
          : h.p.children(content)
      },
      CodeBlock: (h, codeBlock, index) => {
        const lines = body.highlights[index]
        if (lines === undefined || lines.length === 0) {
          return h.div
            .class("markdown-code-block")
            .children(Markdown.defaultViews.CodeBlock(h, codeBlock, index))
        }
        return h.div
          .class("markdown-code-block")
          .children(
            h.pre
              .class("shiki github-light github-dark")
              .children(
                h.code.children(
                  lines.flatMap((line, lineIndex) => [
                    lineIndex === 0 ? "" : "\n",
                    h.span
                      .class("line")
                      .children(
                        line.map(({ content, style }) => h.span.style(style).children(content)),
                      ),
                  ]),
                ),
              ),
          )
      },
    },
  })
