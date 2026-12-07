import {
  buildGraphSnapshotFromMarkdownSources,
  type GraphSnapshot,
  type ValidatedMarkdownFile,
} from "@urban/build-graph"
import { Effect, FileSystem, Path, Schema } from "effect"
import type { Markdown } from "effect/ui/html"
import matter from "gray-matter"
import { contentRoot, InvalidContent, readMarkdownBody } from "./content.server.ts"
import { gardenHref, type GardenPage } from "./garden.ts"
import { inlineText } from "./markdown.ts"

const Publication = Schema.Struct({ published: Schema.optional(Schema.Boolean) })

// Existing vault dates are authored as createdAt and updatedAt.
const normalizeGraphDates = (source: string): string =>
  source.replace(/^---\r?\n([\s\S]*?)\r?\n---/u, (frontmatter) =>
    frontmatter.replace(/^createdAt:/mu, "created:").replace(/^updatedAt:/mu, "updated:"),
  )

// The live Garden rejected alias collisions even before an author linked to the alias.
const duplicateAlias = (notes: ReadonlyArray<ValidatedMarkdownFile>): string | undefined => {
  const owners = new Map<string, ValidatedMarkdownFile>()
  for (const note of notes) {
    for (const alias of note.frontmatter.aliases) {
      const token = alias.trim().toLowerCase()
      if (token === "") continue
      const previous = owners.get(token)
      if (previous !== undefined && previous.slug !== note.slug) {
        return `Duplicate alias "${token}" for "${previous.slug}" (${previous.label}) and "${note.slug}" (${note.label})`
      }
      owners.set(token, note)
    }
  }
  return undefined
}

export const readGarden = (directory = contentRoot) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const path = yield* Path.Path
    const root = path.join(directory, "vault")
    const files = yield* fs.glob("*.md", { root })
    const published = yield* Effect.forEach(files.toSorted(), (relativePath) =>
      Effect.gen(function* () {
        const absolutePath = path.join(root, relativePath)
        const source = yield* fs.readFileString(absolutePath)
        if (source.trim() === "") return undefined
        const raw = yield* Effect.try({
          try: () => matter(source).data,
          catch: (cause) => new InvalidContent({ file: absolutePath, cause }),
        })
        const data = yield* Schema.decodeUnknownEffect(Publication)(raw).pipe(
          Effect.mapError((cause) => new InvalidContent({ file: absolutePath, cause })),
        )
        return data.published === false
          ? undefined
          : { relativePath, absolutePath, source: normalizeGraphDates(source) }
      }),
    )
    const graph = yield* buildGraphSnapshotFromMarkdownSources(
      published.filter((file) => file !== undefined),
      { identityStrategy: "canonical-route", routePrefix: "/garden" },
    ).pipe(Effect.mapError((cause) => new InvalidContent({ file: root, cause })))
    const collision = duplicateAlias(graph.validatedNotes)
    if (collision !== undefined) return yield* new InvalidContent({ file: root, cause: collision })
    return graph
  })

const wikiLinksIn = (snapshot: GraphSnapshot, nodeId: string) =>
  new Map(
    (snapshot.indexes.edgesBySourceNodeId[nodeId] ?? []).map((edge) => {
      const target = snapshot.indexes.nodesById[edge.targetNodeId]
      return [
        edge.rawWikilink,
        target?.kind === "note" && target.slug !== undefined
          ? {
              label: edge.displayText ?? target.title ?? target.label ?? target.slug,
              href: gardenHref(target.slug),
            }
          : { label: edge.displayText ?? edge.target },
      ]
    }),
  )

const prepareWikiMarkdown = (source: string, links: ReturnType<typeof wikiLinksIn>) => {
  // Keep wiki labels opaque to the Markdown parser so they render as text.
  let prefix = "\uE000"
  while (source.includes(prefix)) prefix += "\uE000"
  const tokens = new Map<string, string>()
  const rewritten = source.replace(/\[\[[^[\]]+\]\]/gu, (raw) => {
    if (!links.has(raw)) return raw
    const token = `${prefix}${tokens.size}\uE001`
    tokens.set(token, raw)
    return token
  })
  const tokenPattern = new RegExp(`(${prefix}[0-9]+\uE001)`, "gu")
  const restore = (text: string) =>
    text.replace(tokenPattern, (match) => tokens.get(match) ?? match)

  const inline = (content: ReadonlyArray<Markdown.Inline>): ReadonlyArray<Markdown.Inline> =>
    content.flatMap((node): ReadonlyArray<Markdown.Inline> => {
      switch (node._tag) {
        case "Text":
          return node.value
            .split(tokenPattern)
            .filter(Boolean)
            .map((piece): Markdown.Inline => {
              const raw = tokens.get(piece)
              const link = raw === undefined ? undefined : links.get(raw)
              return link === undefined
                ? { _tag: "Text", value: piece }
                : {
                    _tag: "InlineIsland",
                    name: "GardenWikiLink",
                    attributes: link.href === undefined ? {} : { href: link.href },
                    content: [{ _tag: "Text", value: link.label }],
                  }
            })
        case "InlineCode":
          return [{ ...node, value: restore(node.value) }]
        case "Image":
          return [{ ...node, alt: restore(node.alt) }]
        case "Emphasis":
        case "Strong":
        case "Strikethrough":
        case "InlineIsland":
          return [{ ...node, content: inline(node.content) }]
        default:
          return [node]
      }
    })

  const block = (node: Markdown.Block): Markdown.Block => {
    switch (node._tag) {
      case "CodeBlock":
        return { ...node, value: restore(node.value) }
      case "Heading":
      case "Paragraph":
        return { ...node, content: inline(node.content) }
      case "List": {
        const [first, ...others] = node.items
        const item = (value: Markdown.ListItem) => ({ ...value, blocks: value.blocks.map(block) })
        return { ...node, items: [item(first), ...others.map(item)] }
      }
      case "Blockquote":
      case "Island":
        return { ...node, blocks: node.blocks.map(block) }
      case "Table": {
        const row = (value: Markdown.TableRow): Markdown.TableRow => ({
          ...value,
          cells: value.cells.map((cell) => ({ ...cell, content: inline(cell.content) })),
        })
        return { ...node, headerRow: row(node.headerRow), bodyRows: node.bodyRows.map(row) }
      }
      default:
        return node
    }
  }

  return {
    source: rewritten,
    transform: (document: Markdown.Document) => ({ blocks: document.blocks.map(block) }),
  }
}

const firstParagraph = (blocks: ReadonlyArray<Markdown.Block>): string => {
  for (const block of blocks) {
    const text = (() => {
      switch (block._tag) {
        case "Paragraph":
          return block.content.map(inlineText).join("").replace(/\s+/gu, " ").trim()
        case "List":
          return firstParagraph(block.items.flatMap((item) => item.blocks))
        case "Blockquote":
        case "Island":
          return firstParagraph(block.blocks)
        default:
          return ""
      }
    })()
    if (text !== "") return text
  }
  return ""
}

const backlinksTo = (snapshot: GraphSnapshot, selected: string) => {
  const counts = new Map<string, number>()
  for (const edge of snapshot.indexes.edgesByTargetNodeId[selected] ?? []) {
    counts.set(edge.sourceNodeId, (counts.get(edge.sourceNodeId) ?? 0) + 1)
  }

  return Array.from(counts)
    .flatMap(([id, count]) => {
      const source = snapshot.indexes.nodesById[id]
      return source?.kind === "note" && source.slug !== undefined
        ? [
            {
              id,
              count,
              title: source.title ?? source.label ?? source.slug,
              href: gardenHref(source.slug),
            },
          ]
        : []
    })
    .toSorted((left, right) => right.count - left.count || left.title.localeCompare(right.title))
}

export const resolveGardenPage = (slug: string, directory = contentRoot) =>
  Effect.gen(function* () {
    const { validatedNotes, snapshot } = yield* readGarden(directory)
    const note = validatedNotes.find((entry) => entry.slug === slug)
    if (note === undefined) return undefined

    const { source, transform } = prepareWikiMarkdown(note.body, wikiLinksIn(snapshot, note.nodeId))
    const body = yield* readMarkdownBody(source, note.relativePath, "/assets/vault/", transform)
    return {
      _tag: "Garden",
      title: note.label,
      description: note.frontmatter.description ?? firstParagraph(body.document.blocks),
      body,
      graph: {
        snapshot: JSON.stringify(snapshot),
        selectedNodeId: note.nodeId,
      },
      ...(slug === "index" ? {} : { backlinks: backlinksTo(snapshot, note.nodeId) }),
    } satisfies typeof GardenPage.Type
  })
