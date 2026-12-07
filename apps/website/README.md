# Local website development

Run the Effect UI site from the workspace root.

```sh
pnpm --filter @apps/effect-website dev
```

Projects, Now, About, and the Garden are visible in development by default. Set any switch to `0` to disable that section or `1` to enable it.

| Section  | Development switch  |
| -------- | ------------------- |
| Projects | `SITE_DEV_PROJECTS` |
| Now      | `SITE_DEV_NOW`      |
| About    | `SITE_DEV_ABOUT`    |
| Garden   | `SITE_DEV_GARDEN`   |

For example, `SITE_DEV_NOW=0 pnpm --filter @apps/effect-website dev` hides the Now route, navigation link, and content images. Restart Vite after changing a switch. Production prerendering uses the publication settings in [sections.ts](src/sections.ts).

The new app reads the existing content tree at `packages/website/content` during the migration. Write essays, projects, and monthly Now updates as `<slug>/index.md` in their collections. Work entries are individual Markdown files. The Garden renders published Markdown notes from `vault/` using their canonical `permalink` and supports wiki links by permalink, filename, or alias. Content can use frontmatter, heading anchors, fenced code, and Markdown images stored alongside the source file.
