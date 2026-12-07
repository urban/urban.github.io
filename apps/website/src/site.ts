import { Schema } from "effect"

export const siteName = "Urban Faubion"
export const siteEmail = "urban.faubion@gmail.com"

export const ProjectCard = Schema.Struct({
  slug: Schema.String,
  title: Schema.String,
  description: Schema.String,
  href: Schema.String,
})

export const HomeProps = Schema.Struct({
  projects: Schema.Array(ProjectCard),
  year: Schema.String,
})
