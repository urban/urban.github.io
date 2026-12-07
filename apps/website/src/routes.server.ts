import { DateTime, Effect, type FileSystem, type Path } from "effect"
import {
  readEssays,
  readProjects,
  readUpdates,
  readWork,
  publishedProjectCards,
} from "./content.server.ts"
import { readGarden, resolveGardenPage } from "./garden.server.ts"
import { gardenHref } from "./garden.ts"
import type { PageData } from "./page.ts"
import type { Sections } from "./sections.ts"
import { contentHref, type Navigation } from "./site.ts"

export type ContentFailure = Effect.Error<
  ReturnType<typeof readProjects> | ReturnType<typeof readGarden>
>
type ContentFiles = FileSystem.FileSystem | Path.Path

const formatDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
  year: "numeric",
})

const displayDate = (date: DateTime.Utc) => ({
  iso: DateTime.formatIsoDateUtc(date),
  label: formatDate.format(DateTime.toDateUtc(date)),
})

const readingTime = (source: string) =>
  `${(source.replace(/<[^>]+>/g, "").split(/\s+/).length / 200 + 1).toFixed()} min read`

const companyTenure = (start: Date, end: Date) => {
  let years = end.getFullYear() - start.getFullYear()
  let months = end.getMonth() - start.getMonth()
  if (months < 0) {
    years--
    months += 12
  }
  return [years > 0 ? `${years} yrs` : "", months > 0 ? `${months} mo` : ""]
    .filter(Boolean)
    .join(" ")
}

const monthAndYear = (value: Date) =>
  `${value.toLocaleString("default", { month: "short" })} ${value.getFullYear()}`

const jobRange = (start: Date, end: Date | "Present", now: Date) => {
  return `${monthAndYear(start)} – ${end === "Present" ? end : monthAndYear(end)} · ${companyTenure(start, end === "Present" ? now : end)}`
}

type Work = Effect.Success<ReturnType<typeof readWork>>[number]

const jobProps = ({ slug, data, body }: Work, now: Date) => ({
  slug,
  role: data.role,
  dateRange: jobRange(data.dateStart, data.dateEnd, now),
  location: data.location,
  locationType: data.locationType,
  body,
})

const grouped = <Entry, Key>(entries: ReadonlyArray<Entry>, key: (entry: Entry) => Key) => {
  const groups = new Map<Key, [Entry, ...Entry[]]>()
  for (const entry of entries) {
    const id = key(entry)
    const existing = groups.get(id)
    if (existing === undefined) groups.set(id, [entry])
    else existing.push(entry)
  }
  return [...groups]
}

const publishedEssays = (directory?: string) =>
  readEssays(directory).pipe(
    Effect.map((entries) => entries.filter(({ data }) => data.published ?? true)),
  )

export const routePaths = (
  sections: Sections,
  directory?: string,
): Effect.Effect<Array<string>, ContentFailure, ContentFiles> =>
  Effect.gen(function* () {
    const essays = yield* publishedEssays(directory)
    const projects = sections.projects ? yield* readProjects(directory) : []
    const garden = sections.garden ? yield* readGarden(directory) : undefined
    return [
      "/",
      "/essays/",
      ...essays.map(({ slug }) => contentHref("essays", slug)),
      "/work/",
      ...(sections.about ? ["/about/"] : []),
      ...(sections.now ? ["/now/"] : []),
      ...(garden?.validatedNotes.map(({ slug }) => gardenHref(slug) + "/") ?? []),
      ...(sections.projects
        ? ["/projects/", ...projects.map(({ slug }) => contentHref("projects", slug))]
        : []),
    ]
  })

export const navigationFor = (
  pathname: string,
  sections: Sections,
  development: boolean,
): typeof Navigation.Type => {
  const links = [
    { enabled: development && sections.projects, href: "/projects/", text: "Projects" },
    { enabled: sections.now, href: "/now/", text: "Now" },
    { enabled: sections.garden, href: "/garden/", text: "The Garden" },
    { enabled: development && sections.about, href: "/about/", text: "About" },
  ]
  const path = pathname.endsWith("/") ? pathname : `${pathname}/`
  return links.flatMap(({ enabled, href, text }) =>
    enabled ? [{ href, text, current: path.startsWith(href) }] : [],
  )
}

const page = (data: PageData): PageData => data

const decodeSlug = (segment: string): string | undefined => {
  try {
    const slug = decodeURIComponent(segment)
    const invalid =
      slug === "" ||
      slug === "." ||
      slug === ".." ||
      slug.includes("/") ||
      slug.includes("\\") ||
      slug.includes("\0")
    return invalid ? undefined : slug
  } catch {
    return undefined
  }
}

export const resolvePage = (
  pathname: string,
  sections: Sections,
  development: boolean,
  directory?: string,
): Effect.Effect<PageData | undefined, ContentFailure, ContentFiles> =>
  Effect.gen(function* () {
    const [, collection, segment, ...rest] = pathname.replace(/\/$/u, "").split("/")
    if (rest.length > 0) return undefined
    const requestedSlug = segment === undefined ? undefined : decodeSlug(segment)
    if (segment !== undefined && requestedSlug === undefined) return undefined

    switch (collection) {
      case "garden":
        return sections.garden && requestedSlug !== "index"
          ? yield* resolveGardenPage(requestedSlug ?? "index", directory)
          : undefined
      case "about":
        return sections.about && requestedSlug === undefined ? page({ _tag: "About" }) : undefined
      case "projects": {
        if (!sections.projects) return undefined
        const projects = yield* readProjects(directory)
        if (requestedSlug === undefined)
          return page({ _tag: "Projects", projects: publishedProjectCards(projects) })
        const project = projects.find((entry) => entry.slug === requestedSlug)
        if (project === undefined) return undefined
        const { title, description, createdAt, repoURL, demoURL } = project.data
        return page({
          _tag: "Detail",
          collection,
          title,
          description,
          date: displayDate(createdAt),
          readingTime: readingTime(project.source),
          body: project.body,
          resources: [
            ...(demoURL ? [{ title: "Demo", href: demoURL }] : []),
            ...(repoURL ? [{ title: "Repository", href: repoURL }] : []),
          ],
        })
      }
      case "essays": {
        const essays = yield* publishedEssays(directory)
        if (requestedSlug !== undefined) {
          const essay = essays.find((entry) => entry.slug === requestedSlug)
          if (essay === undefined) return undefined
          const { title, description, createdAt } = essay.data
          return page({
            _tag: "Detail",
            collection,
            title,
            description,
            date: displayDate(createdAt),
            readingTime: readingTime(essay.source),
            body: essay.body,
            resources: [],
          })
        }
        const sorted = essays.toSorted((a, b) => DateTime.Order(b.data.updatedAt, a.data.updatedAt))
        return page({
          _tag: "Essays",
          groups: grouped(sorted, ({ data }) =>
            String(DateTime.toPartsUtc(data.updatedAt).year),
          ).map(([year, entries]) => ({
            year,
            essays: entries.map(({ slug, data }) => ({
              slug,
              title: data.title,
              description: data.description,
              date: displayDate(data.updatedAt),
            })),
          })),
        })
      }
      case "now": {
        if (!sections.now || requestedSlug !== undefined) return undefined
        const updates = yield* readUpdates(directory)
        return page({
          _tag: "Now",
          entries: updates
            .filter(({ data }) => development || data.published)
            .toSorted((a, b) => DateTime.Order(b.data.createdAt, a.data.createdAt))
            .map(({ slug, data, body }) => ({
              slug,
              title: data.title,
              published: data.published,
              date: displayDate(data.updatedAt),
              body,
            })),
        })
      }
      case "work": {
        if (requestedSlug !== undefined) return undefined
        const work = yield* readWork(directory)
        const now = DateTime.toDateUtc(yield* DateTime.now)
        const end = (value: Date | "Present") => (value === "Present" ? now : value)
        const sorted = work.toSorted(
          (a, b) => end(b.data.dateEnd).getTime() - end(a.data.dateEnd).getTime(),
        )
        return page({
          _tag: "Work",
          groups: grouped(sorted, ({ data }) => data.company).map(
            ([company, [first, ...others]]) => {
              return {
                company,
                tenure: companyTenure(
                  others.at(-1)?.data.dateStart ?? first.data.dateStart,
                  end(first.data.dateEnd),
                ),
                jobs: [jobProps(first, now), ...others.map((entry) => jobProps(entry, now))],
              }
            },
          ),
        })
      }
      default:
        return undefined
    }
  })
