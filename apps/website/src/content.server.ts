import { resolve } from "node:path"
import { DateTime, Effect, FileSystem, Path, Schema, SchemaGetter } from "effect"
import matter from "gray-matter"
import { type Markdown, MarkdownParser } from "effect/ui/html"
import { highlightMarkdown } from "./highlight.server.ts"
import { normalizeMarkdown } from "./markdown.ts"

export const contentRoot = resolve("../../packages/website/content")

const dateFromString = Schema.Date.pipe(
  Schema.encodeTo(Schema.String, { decode: SchemaGetter.Date(), encode: SchemaGetter.String() }),
)
const dateFromFrontmatter = Schema.Union([Schema.DateTimeUtcFromDate, Schema.DateTimeUtcFromString])
const ArticleFrontmatter = Schema.Struct({
  title: Schema.String,
  description: Schema.String,
  createdAt: dateFromFrontmatter,
  updatedAt: dateFromFrontmatter,
  published: Schema.optional(Schema.Boolean),
})
const ProjectFrontmatter = Schema.Struct({
  ...ArticleFrontmatter.fields,
  demoURL: Schema.optional(Schema.String),
  repoURL: Schema.String,
})
const NowFrontmatter = Schema.Struct({
  ...ArticleFrontmatter.fields,
  published: Schema.Boolean,
})
const WorkFrontmatter = Schema.Struct({
  company: Schema.String,
  role: Schema.String,
  location: Schema.String,
  locationType: Schema.Literals(["On-Site", "Remote", "Hybrid"]),
  dateStart: dateFromString,
  dateEnd: Schema.Union([dateFromString, Schema.Literal("Present")]),
})

export class InvalidContent extends Schema.TaggedError<
  InvalidContent,
  { readonly brand: unique symbol }
>()("InvalidContent", {
  file: Schema.String,
  cause: Schema.Defect(),
}) {}

export const readMarkdownBody = (
  source: string,
  file: string,
  assetBase: string,
  transform: (document: Markdown.Document) => Markdown.Document = (document) => document,
) =>
  Effect.gen(function* () {
    const document = yield* Effect.try({
      try: () => transform(normalizeMarkdown(MarkdownParser.parseMarkdown(source, {}))),
      catch: (cause) => new InvalidContent({ file, cause }),
    })
    const highlights = yield* highlightMarkdown(document).pipe(
      Effect.mapError((cause) => new InvalidContent({ file, cause })),
    )
    return { document, assetBase, highlights }
  })

type Collection = "projects" | "essays" | "now" | "work"

const readCollection = <T>(
  collection: Collection,
  frontmatter: Schema.Codec<T, unknown>,
  directory: string,
) =>
  Effect.gen(function* () {
    const fileSystem = yield* FileSystem.FileSystem
    const path = yield* Path.Path
    const root = path.join(directory, collection)
    const flat = collection === "work"
    const entries = yield* fileSystem.glob(flat ? "*.md" : "*/index.md", { root })
    return yield* Effect.forEach(entries.toSorted(), (entry) =>
      Effect.gen(function* () {
        const file = path.join(root, entry)
        const input = yield* fileSystem.readFileString(file)
        const { data: raw, content: source } = yield* Effect.try({
          try: () => matter(input),
          catch: (cause) => new InvalidContent({ file, cause }),
        })
        const data = yield* Schema.decodeUnknownEffect(frontmatter)(raw).pipe(
          Effect.mapError((cause) => new InvalidContent({ file, cause })),
        )
        const relativeDirectory = path.dirname(entry)
        const location =
          relativeDirectory === "."
            ? collection
            : `${collection}/${encodeURIComponent(relativeDirectory)}`
        return {
          slug: flat ? path.basename(entry, ".md") : path.basename(relativeDirectory),
          source,
          data,
          body: yield* readMarkdownBody(source, file, `/assets/${location}/`),
        }
      }),
    )
  })

export const readProjects = (directory = contentRoot) =>
  readCollection("projects", ProjectFrontmatter, directory)
export const readEssays = (directory = contentRoot) =>
  readCollection("essays", ArticleFrontmatter, directory)
export const readUpdates = (directory = contentRoot) =>
  readCollection("now", NowFrontmatter, directory)
export const readWork = (directory = contentRoot) =>
  readCollection("work", WorkFrontmatter, directory)

export const publishedProjectCards = (projects: Effect.Success<ReturnType<typeof readProjects>>) =>
  projects
    .filter(({ data }) => data.published ?? true)
    .toSorted((a, b) => DateTime.Order(b.data.updatedAt, a.data.updatedAt))
    .map(({ slug, data: { title, description, repoURL } }) => ({
      slug,
      title,
      description,
      href: repoURL,
    }))
