import { DateTime, Effect, FileSystem, Path, Schema } from "effect"
import matter from "gray-matter"

const Frontmatter = Schema.Struct({
  title: Schema.String,
  description: Schema.String,
  updatedAt: Schema.Union([Schema.DateTimeUtcFromDate, Schema.DateTimeUtcFromString]),
  repoURL: Schema.String,
  published: Schema.optional(Schema.Boolean),
})

class InvalidProject extends Schema.TaggedError<
  InvalidProject,
  { readonly brand: unique symbol }
>()("InvalidProject", {
  file: Schema.String,
  cause: Schema.Defect(),
}) {}

export const readHomeProjects = Effect.gen(function* () {
  const fileSystem = yield* FileSystem.FileSystem
  const path = yield* Path.Path
  const directory = path.resolve("../../packages/website/content/projects")
  const entries = yield* fileSystem.glob("*/index.md", { root: directory })
  const projects = yield* Effect.forEach(entries.toSorted(), (entry) =>
    Effect.gen(function* () {
      const file = path.join(directory, entry)
      const source = yield* fileSystem.readFileString(file)
      const frontmatter = yield* Effect.try({
        try: () => matter(source).data,
        catch: (cause) => new InvalidProject({ file, cause }),
      })
      const data = yield* Schema.decodeUnknownEffect(Frontmatter)(frontmatter).pipe(
        Effect.mapError((cause) => new InvalidProject({ file, cause })),
      )
      return {
        slug: path.basename(path.dirname(entry)),
        title: data.title,
        description: data.description,
        href: data.repoURL,
        date: data.updatedAt,
        published: data.published ?? true,
      }
    }),
  )

  return projects
    .filter(({ published }) => published)
    .toSorted((a, b) => DateTime.Order(b.date, a.date))
    .map(({ slug, title, description, href }) => ({ slug, title, description, href }))
})
