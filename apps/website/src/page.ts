import { ExternalLink } from "lucide-static"
import { Schema } from "effect"
import { type Html as HtmlType, Html } from "effect/ui/html"
import { GardenContent, GardenPage } from "./garden.ts"
import { icon } from "./icons.ts"
import { projectList } from "./home.ts"
import { siteHead, siteLayout } from "./layout.ts"
import { MarkdownBody, markdownBlocks } from "./markdown.ts"
import { contentHref, Navigation, ProjectCard } from "./site.ts"

const DisplayDate = Schema.Struct({ iso: Schema.String, label: Schema.String })
const ArticleCard = Schema.Struct({
  slug: Schema.String,
  title: Schema.String,
  description: Schema.String,
  date: DisplayDate,
})
const WorkEntry = Schema.Struct({
  slug: Schema.String,
  role: Schema.String,
  dateRange: Schema.String,
  location: Schema.String,
  locationType: Schema.String,
  body: MarkdownBody,
})

const AboutPage = Schema.TaggedStruct("About", {})
const ProjectsPage = Schema.TaggedStruct("Projects", { projects: Schema.Array(ProjectCard) })
const EssaysPage = Schema.TaggedStruct("Essays", {
  groups: Schema.Array(Schema.Struct({ year: Schema.String, essays: Schema.Array(ArticleCard) })),
})
const DetailPage = Schema.TaggedStruct("Detail", {
  collection: Schema.Literals(["projects", "essays"]),
  title: Schema.String,
  description: Schema.String,
  date: DisplayDate,
  readingTime: Schema.String,
  body: MarkdownBody,
  resources: Schema.Array(Schema.Struct({ title: Schema.String, href: Schema.String })),
})
const WorkPage = Schema.TaggedStruct("Work", {
  groups: Schema.Array(
    Schema.Struct({
      company: Schema.String,
      tenure: Schema.String,
      jobs: Schema.NonEmptyArray(WorkEntry),
    }),
  ),
})
const NowPage = Schema.TaggedStruct("Now", {
  entries: Schema.Array(
    Schema.Struct({
      slug: Schema.String,
      title: Schema.String,
      published: Schema.Boolean,
      date: DisplayDate,
      body: MarkdownBody,
    }),
  ),
})

export const PageData: Schema.Union<
  readonly [
    typeof AboutPage,
    typeof ProjectsPage,
    typeof EssaysPage,
    typeof DetailPage,
    typeof WorkPage,
    typeof NowPage,
    typeof GardenPage,
  ]
> = Schema.Union([AboutPage, ProjectsPage, EssaysPage, DetailPage, WorkPage, NowPage, GardenPage])
export type PageData = typeof PageData.Type

const pageProps = Schema.Struct({
  year: Schema.String,
  navigation: Navigation,
  page: PageData,
})

const titleAndDescription = (page: PageData): readonly [string, string] => {
  switch (page._tag) {
    case "About":
      return ["About", "Urban Faubion's personal website."]
    case "Projects":
      return ["Projects", "A collection of my projects, with links to repositories and demos."]
    case "Essays":
      return ["Essays", "A collection of essays on topics I am passionate about."]
    case "Detail":
    case "Garden":
      return [page.title, page.description]
    case "Work":
      return ["Work", "Where I have worked and what I have done."]
    case "Now":
      return ["Now", "A month-by-month journal of what I’m working on and learning."]
    default:
      return page satisfies never
  }
}

const pageHeading = <Msg>(h: HtmlType.H<Msg>, text: string) =>
  h.h1.class("site-heading").attr("data-variant", "page").children(text)

const time = <Msg>(h: HtmlType.H<Msg>, date: typeof DisplayDate.Type) =>
  h.time.attr("datetime", date.iso).children(date.label)

const workEntry = <Msg>(h: HtmlType.H<Msg>, entry: typeof WorkEntry.Type, company?: string) => [
  (company === undefined ? h.h3 : h.h2)
    .class("site-heading")
    .attr("data-variant", "item")
    .children(entry.role),
  company === undefined
    ? null
    : h.p.class("site-text").attr("data-variant", "label").children(company),
  h.p.class("site-text").attr("data-variant", "muted").children(entry.dateRange),
  h.p
    .class("site-text")
    .attr("data-variant", "muted")
    .children(`${entry.location} · ${entry.locationType}`),
  h.article.class("prose").children(markdownBlocks(h, entry.body)),
]

const pageContent = <Msg>(h: HtmlType.H<Msg>, page: PageData) => {
  const [title, description] = titleAndDescription(page)
  const container = h.div.class("site-container").attr("data-width", "reading")

  switch (page._tag) {
    case "Garden":
      return GardenContent(h, page)
    case "About":
      return container.children(pageHeading(h, title))
    case "Projects":
      return h.div
        .class("site-container")
        .children(pageHeading(h, title), projectList(h, page.projects, 2))
    case "Essays":
      return container.children(
        pageHeading(h, title),
        page.groups.length === 0
          ? h.p.class("site-text mt-4").attr("data-variant", "body").children("Coming soon.")
          : page.groups.map(({ year, essays }) =>
              h.section
                .key(year)
                .class("essay-year")
                .attr("aria-label", year)
                .children(
                  h.h2.class("site-heading").attr("data-variant", "section").children(year),
                  h.ul.class("essay-list").children(
                    essays.map((essay) =>
                      h.li.key(essay.slug).children(
                        h.article
                          .class("content-card")
                          .attr("data-variant", "essay")
                          .children(
                            h.div.class("content-card-content").children(
                              h.p
                                .class("site-text")
                                .attr("data-variant", "muted")
                                .children(time(h, essay.date)),
                              h.h3
                                .class("site-heading")
                                .attr("data-variant", "item")
                                .children(essay.title),
                              h.p
                                .class("site-text")
                                .attr("data-variant", "body")
                                .children(essay.description),
                              h.a
                                .class("site-link")
                                .attrs({
                                  "data-variant": "text",
                                  "aria-label": `Read essay: ${essay.title}`,
                                  href: contentHref("essays", essay.slug),
                                })
                                .children("Read essay"),
                            ),
                          ),
                      ),
                    ),
                  ),
                ),
            ),
      )
    case "Detail": {
      const isProject = page.collection === "projects"
      return container.children(
        h.div.class("page-stack").children(
          h.a
            .class("site-link")
            .attrs({
              "data-variant": "subtle",
              href: `/${page.collection}/`,
            })
            .children(`Back to ${page.collection}`),
          (isProject ? h.div : h.header).children(
            pageHeading(h, title),
            h.div
              .class("page-meta")
              .children(
                time(h, page.date),
                h.span.attr("aria-hidden", "true").children("·"),
                page.readingTime,
              ),
            isProject && page.resources.length > 0
              ? h.nav
                  .class("page-resource-links")
                  .attr("aria-label", "Project resources")
                  .children(
                    page.resources.map((resource) => {
                      const external =
                        resource.href.startsWith("https://") || resource.href.startsWith("http://")
                      return h.a
                        .class("site-link")
                        .attrs({
                          "data-variant": "text",
                          href: resource.href,
                          target: external ? "_blank" : undefined,
                          rel: external ? "noreferrer noopener" : undefined,
                        })
                        .children(
                          resource.title,
                          external ? icon(h, ExternalLink, "site-link-icon") : null,
                        )
                    }),
                  )
              : null,
          ),
          h.article.class("prose").children(markdownBlocks(h, page.body)),
        ),
      )
    }
    case "Work":
      return container.children(
        pageHeading(h, title),
        h.ul.class("work-list").children(
          page.groups.map(({ company, tenure, jobs: [first, ...others] }) =>
            h.li
              .key(company)
              .class("work-entry")
              .children(
                others.length === 0
                  ? workEntry(h, first, company)
                  : [
                      h.h2.class("site-heading").attr("data-variant", "item").children(company),
                      h.p.class("site-text").attr("data-variant", "muted").children(tenure),
                      h.ul
                        .class("work-positions")
                        .children(
                          [first, ...others].map((entry) =>
                            h.li.key(entry.slug).children(workEntry(h, entry)),
                          ),
                        ),
                    ],
              ),
          ),
        ),
      )
    case "Now":
      return container.children(
        h.div.class("page-stack").children(
          h.header.children(
            pageHeading(h, title),
            h.p.class("site-text").attr("data-variant", "lede").children(description),
          ),
          page.entries.map((entry) =>
            h.article
              .key(entry.slug)
              .id(entry.slug)
              .class("now-entry")
              .attrs({
                "aria-labelledby": `${entry.slug}-title`,
              })
              .children(
                h.header.children(
                  h.h2
                    .id(`${entry.slug}-title`)
                    .class("site-heading")
                    .attr("data-variant", "section")
                    .children(
                      h.a.class("site-link").attr("href", `#${entry.slug}`).children(entry.title),
                    ),
                  h.div
                    .class("page-meta")
                    .children(
                      entry.published ? null : h.span.children("Draft"),
                      h.span.children("Updated ", time(h, entry.date)),
                    ),
                ),
                h.div.class("prose").children(markdownBlocks(h, entry.body)),
              ),
          ),
        ),
      )
    default:
      return page satisfies never
  }
}

export const Page = Html.component({
  name: "Page",
  props: pageProps,
  message: Schema.Never,
  model: Schema.Struct({}),
}).make({
  init: () => ({}),
  update: ($) => $.model,
  head: ({ props }) => siteHead(...titleAndDescription(props.page), "page"),
  view: (h) =>
    siteLayout(h, { layout: "page", year: h.props.year, navigation: h.props.navigation }, [
      pageContent(h, h.props.page),
    ]),
})
