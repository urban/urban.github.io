import { Schema } from "effect"

export const siteName = "Urban Faubion"
export const siteEmail = "urban.faubion@gmail.com"

export const ProjectCard = Schema.Struct({
  slug: Schema.String,
  title: Schema.String,
  description: Schema.String,
  href: Schema.String,
})

export const Navigation = Schema.Array(
  Schema.Struct({
    href: Schema.String,
    text: Schema.String,
    current: Schema.Boolean,
  }),
)

export const HomeProps = Schema.Struct({
  projects: Schema.optionalKey(Schema.Array(ProjectCard)),
  navigation: Schema.optionalKey(Navigation),
  year: Schema.String,
})

export const contentHref = (collection: "essays" | "projects", slug: string): string =>
  `/${collection}/${encodeURIComponent(slug)}/`
