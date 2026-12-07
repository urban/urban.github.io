import { type Html, HtmlHead } from "effect/ui/html"
import { Head } from "effect/ui"
import type { View } from "effect/ui"
import { type Navigation, siteName } from "./site.ts"
import { Theme } from "./theme.ts"

type Layout = "home" | "page"

export const siteHead = (title: string, description: string, layout: Layout) => [
  Head.title(`${title} | ${siteName}`),
  HtmlHead.meta({ name: "description", content: description }),
  HtmlHead.bodyData("data-layout", layout),
]

export const siteLayout = <Msg, R>(
  h: Html.H<Msg>,
  options: {
    readonly layout: Layout
    readonly year: string
    readonly navigation?: typeof Navigation.Type | undefined
  },
  content: ReadonlyArray<View.Content<Msg, R>>,
) =>
  h.div.class("site-shell").children(
    h.a.class("skip-link").attr("href", "#main-content").children("Skip to content"),
    h.header.class("site-header").children(
      h.div.class("site-container").children(
        h.div.class("site-header-content").children(
          h.a
            .class("site-wordmark")
            .attr("href", "/")
            .children(
              h.img
                .class("dark:hidden")
                .attrs({ src: "/uf-logo.svg", alt: "", "aria-hidden": "true" }),
              h.img
                .class("hidden dark:block")
                .attrs({ src: "/uf-logo-white.svg", alt: "", "aria-hidden": "true" }),
              h.span.children(siteName),
            ),
          options.navigation?.length
            ? h.nav
                .class("site-navigation")
                .attr("aria-label", "Primary")
                .children(
                  options.navigation.map(({ href, text, current }) =>
                    h.a
                      .key(href)
                      .class("site-link")
                      .attrs({
                        href,
                        "data-variant": "navigation",
                        "aria-current": current ? "page" : undefined,
                      })
                      .children(text),
                  ),
                )
            : null,
        ),
      ),
    ),
    h.main
      .id("main-content")
      .class("site-main")
      .attrs({ "data-layout": options.layout, tabindex: "-1" })
      .children(content),
    h.footer
      .class("site-footer")
      .children(
        h.div
          .class("site-container")
          .children(
            h.div
              .class("site-footer-content")
              .children(
                h.div.children(
                  "© ",
                  h.time.attr("datetime", options.year).children(options.year),
                  ` ${siteName}`,
                ),
                h.div.class("site-footer-controls").children(Theme(h, {})),
              ),
          ),
      ),
  )
