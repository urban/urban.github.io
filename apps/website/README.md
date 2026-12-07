# Local website development

Run the Effect UI site from the workspace root.

```sh
pnpm --filter @apps/personal-website dev
```

Projects, Now, About, and the Garden are visible in development by default. Set any switch to `0` to disable that section or `1` to enable it.

| Section  | Development switch  |
| -------- | ------------------- |
| Projects | `SITE_DEV_PROJECTS` |
| Now      | `SITE_DEV_NOW`      |
| About    | `SITE_DEV_ABOUT`    |
| Garden   | `SITE_DEV_GARDEN`   |

For example, `SITE_DEV_NOW=0 pnpm --filter @apps/personal-website dev` hides the Now route, navigation link, and content images. Restart Vite after changing a switch. Production prerendering uses the publication settings in [sections.ts](src/sections.ts).

## Authoring

Author content as Markdown in [content/](content). Write essays, projects, and monthly Now updates as `<slug>/index.md` in their collections. Work entries are individual Markdown files. The Garden renders published Markdown notes from `vault/` using their canonical `permalink` and supports wiki links by permalink, filename, or alias. Content can use frontmatter, heading anchors, fenced code, and Markdown images stored alongside the source file.

## Component previews

Open `/__workbench/` on the development server to try the homepage, Markdown
article, and theme cases. The Effect UI inspector is available from the
development overlay.

## Static build

Run `pnpm --filter @apps/personal-website build` from the repository root to
prerender the site into `apps/website/dist`. Use the `preview` or `serve`
script to inspect the generated files locally. Run `pnpm run check` for the
full workspace check, including the website and graph browser regressions.
