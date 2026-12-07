import type { Html } from "effect/ui/html"

export const icon = <Msg>(h: Html.H<Msg>, svg: string, className = "site-icon") =>
  h.span
    .class(className)
    .attr("aria-hidden", "true")
    .style({ "--icon-image": `url("data:image/svg+xml,${encodeURIComponent(svg)}")` })
