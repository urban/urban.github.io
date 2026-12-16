# urbanfaubion.com

## Prerequisites

- Node.js 24.12 or later
- pnpm 12.29.0
- Bun

## Development

Run `pnpm install` to install dependencies. The `postinstall` script patches
TypeScript, Oxlint, and `oxlint-tsgolint` with `@effect/tsgo`. There is no `prepare`
script or Git hook. If install scripts are disabled, run `pnpm run postinstall`
manually before using the compiler, editor, or linter.

Keep `@effect/tsgo`, TypeScript, Oxlint, and `oxlint-tsgolint` on versions supported
by the [Effect TS Go compatibility matrix](https://github.com/Effect-TS/tsgo#supported-package-versions).
The patch command validates compatibility.

`oxlint.config.ts` extends the shared TypeScript config and Effect recommended
preset, with type-aware linting enabled for both CLI and editor use. Run
`pnpm run check` for full validation, or `pnpm run lint` for formatting and linting.
Linting reports issues without applying code fixes; use `pnpm exec oxlint --fix`
explicitly when wanted.

In VS Code, install the recommended TypeScript 7 and Oxc extensions and select the
workspace TypeScript version. The workspace SDK is patched with the Effect LSP,
so do not run a second Effect or TypeScript language server alongside it.
The `@effect/language-service` plugin name in tsconfig is intentional: Effect TS
Go still uses it for configuration. Its diagnostics are disabled there to avoid
duplicating the Effect diagnostics emitted by Oxlint; other LSP features remain
enabled.

## Website

The [Effect UI app](apps/website) reads Markdown from [apps/website/content](apps/website/content).
Run these commands from the repository root.

```sh
pnpm --filter @apps/personal-website dev
pnpm run check
pnpm --filter @apps/personal-website build
pnpm --filter @apps/personal-website preview
```

The [app guide](apps/website/README.md) covers Markdown layouts, development section
switches, and the Workbench. Production publishes Projects and About. Now and
Garden are available by default on the development server.

## Publishing

The production build prerenders the site with Vite and Effect UI. Its
`verify:production` step checks the static output for routes, assets, and links
belonging to disabled sections.

- GitHub Pages publishes `apps/website/dist` when changes reach `main`. The
  `Publish website` workflow can also be run manually.
- Vercel uses the repository root and the commands in [vercel.json](vercel.json).
  Keep its framework preset as Other and select a Node.js version compatible
  with the root `engines.node` field. Set `ENABLE_EXPERIMENTAL_COREPACK=1` to
  use the exact pnpm version pinned in `packageManager`.
