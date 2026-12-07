import { BriefcaseBusiness, Code, ExternalLink, Mail, X } from "lucide-static"
import { Schema } from "effect"
import { Html } from "effect/ui/html"
import { HomeProps, type ProjectCard, siteEmail, siteName } from "./site.ts"
import { icon } from "./icons.ts"
import { siteHead, siteLayout } from "./layout.ts"

const homeDescription =
  "Urban Faubion builds software, design systems, and tools that make developers’ lives easier."

const socialLinks = [
  { name: "GitHub", href: "https://github.com/urban", svg: Code },
  { name: "LinkedIn", href: "https://www.linkedin.com/in/urbanfaubion/", svg: BriefcaseBusiness },
  { name: "X", href: "https://x.com/urbanfaubion", svg: X },
]

const homeIntro = (h: Html.H<never>) =>
  h.section
    .class("home-intro")
    .attr("aria-labelledby", "intro-title")
    .children(
      h.h1
        .id("intro-title")
        .class("site-heading")
        .attr("data-variant", "display")
        .children(
          "I’m Urban.",
          h.br,
          "I build software,",
          h.br,
          "platforms, systems,",
          h.br,
          "and ",
          h.em.children("tools for people."),
        ),
      h.p
        .class("site-text")
        .attr("data-variant", "lede")
        .children("Engineer, leader, designer, and systems thinker."),
      h.p
        .class("site-text")
        .attr("data-variant", "body")
        .children(
          "These days, I’m designing and building custom software that helps businesses reduce manual work, connect existing tools, and apply AI where it creates real value.",
        ),
    )

export const projectList = <Msg>(
  h: Html.H<Msg>,
  projects: ReadonlyArray<typeof ProjectCard.Type>,
  headingLevel: 2 | 3 = 3,
) =>
  projects.length === 0
    ? h.p.class("site-text").attr("data-variant", "body").children("Projects coming soon.")
    : h.ol.class("project-grid").children(
        projects.map(({ slug, title, description, href }, index) => {
          const external = href.startsWith("https://") || href.startsWith("http://")
          return h.li.key(slug).children(
            h.article
              .class("content-card")
              .attr("data-variant", "project")
              .children(
                h.span
                  .class("content-card-number")
                  .attr("aria-hidden", "true")
                  .children(String(index + 1).padStart(2, "0")),
                h.div.class("content-card-content").children(
                  (headingLevel === 2 ? h.h2 : h.h3)
                    .class("site-heading")
                    .attr("data-variant", "item")
                    .children(title),
                  h.p.class("site-text").attr("data-variant", "body").children(description),
                  h.a
                    .class("site-link")
                    .attrs({
                      href,
                      target: external ? "_blank" : undefined,
                      rel: external ? "noreferrer noopener" : undefined,
                      "data-variant": "text",
                      "aria-label": `View project: ${title}`,
                    })
                    .children("View project", icon(h, ExternalLink, "site-link-icon")),
                ),
              ),
          )
        }),
      )

const contact = (h: Html.H<never>) =>
  h.section
    .class("contact-section")
    .attr("aria-labelledby", "contact-title")
    .children(
      h.div.class("site-container").children(
        h.div.class("contact-content").children(
          h.h2
            .id("contact-title")
            .class("site-heading")
            .attr("data-variant", "section")
            .children("Let’s connect."),
          h.div.children(
            h.p
              .class("site-text")
              .attr("data-variant", "body")
              .children(
                "If you want to get in touch about something or just say hi, reach out on social media or send me an email.",
              ),
            h.ul
              .class("contact-links")
              .attr("aria-label", "Contact and social links")
              .children(
                socialLinks.map(({ name, href, svg }) =>
                  h.li.key(name).children(
                    h.a
                      .class("site-link")
                      .attrs({
                        href,
                        target: "_blank",
                        rel: "noreferrer noopener",
                        "data-variant": "subtle",
                        "aria-label": `${siteName} on ${name}`,
                        title: `${siteName} on ${name}`,
                      })
                      .children(icon(h, svg)),
                    h.span.attr("aria-hidden", "true").children("/"),
                  ),
                ),
                h.li.children(
                  h.a
                    .class("site-link")
                    .attrs({
                      href: `mailto:${siteEmail}`,
                      "data-variant": "subtle",
                      "aria-label": `Email ${siteName}`,
                      title: `Email ${siteName}`,
                    })
                    .children(icon(h, Mail)),
                ),
              ),
          ),
        ),
      ),
    )

export const Home = Html.component({
  name: "Home",
  props: HomeProps,
  message: Schema.Never,
  model: Schema.Struct({}),
}).make({
  init: () => ({}),
  update: ($) => $.model,
  head: () => siteHead("Home", homeDescription, "home"),
  view: (h) =>
    siteLayout(h, { layout: "home", year: h.props.year, navigation: h.props.navigation }, [
      h.div
        .class("grid-surface")
        .children(
          h.div
            .class("site-container")
            .children(
              homeIntro(h),
              h.props.projects === undefined
                ? null
                : h.section
                    .class("home-projects")
                    .attr("aria-labelledby", "projects-title")
                    .children(
                      h.h2
                        .id("projects-title")
                        .class("site-heading")
                        .attr("data-variant", "section")
                        .children("Projects"),
                      h.p
                        .class("site-text")
                        .attr("data-variant", "body")
                        .children("Tools and experiments in how we build software."),
                      projectList(h, h.props.projects),
                    ),
            ),
        ),
      contact(h),
    ]),
})
