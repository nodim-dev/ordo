# AGENTS.md

This repository holds Ordo itself, and the site that presents it. It follows
**`ordo@0.3`** as a content site (§2 "Project shapes": client-only, no server).
The rules are the content of this repo: `core/content/ordo/ORDO.md`. Rule IDs
(`LAYER-1`, `CORE-7`, `STACK-7`) refer to it.

## Goal

Ordo is an opinionated layout and rule set for apps with a web UI, written to be
followed by people and by AI agents. The site makes it easy to navigate and review,
and is built from the same Markdown that agents read, so the two can't drift apart.

## Map

| Layer         | Path                                       | Notes                                                                                |
| ------------- | ------------------------------------------ | ------------------------------------------------------------------------------------ |
| Content       | `core/content/ordo/`                       | **the product**: `ORDO.md`, `ext/`, `templates/`, `bootstrap/`                       |
| Core          | `core/src/spec/`                           | `parser/` (Markdown → spec), `checker.ts`, routes; pure (CORE-1)                     |
| Views         | `client/src/views/`                        | route tree in `client/src/app.tsx`                                                   |
| Components    | `client/src/components/{spec,nav,search}/` |                                                                                      |
| State         | `client/src/state/{spec,settings,search}/` | the spec is a build-time virtual module                                              |
| UI primitives | `client/src/ui/`                           | shadcn-style, domain-free                                                            |
| Dev tools     | `tools/`                                   | `check.ts` (content check), `content.ts` (file reader), `vite-spec.ts` (Vite plugin) |

How the content reaches the site: `tools/vite-spec.ts` reads `core/content/ordo/`,
runs `parseSpec` and `splitSpec` from `core`, and serves the result as
`virtual:ordo/spec`. That module holds the index (titles, routes, rules, opinions),
and imports each page body and source text lazily, so each is a chunk of its own
that the router's loaders fetch for the page being opened. In dev, editing any
content file reloads the page.

## Commands

| What               | Command                                                 |
| ------------------ | ------------------------------------------------------- |
| Install            | `bun install`                                           |
| Dev server         | `bun run dev` (http://localhost:9301)                   |
| Check everything   | `bun run check` (Biome, types, content, names, tests)   |
| Content check only | `bun run check:content`                                 |
| Tests              | `bun run test`                                          |
| Build              | `bun run build` (fails if the content check fails)      |
| Dependency audit   | `bun run audit` (needs the network; before releases)    |
| Built site locally | `bun run preview:worker` (the Worker, with its headers) |

**Operator only** (AGENT-6): deploying the site with `bun run deploy`, to the
`ordo` Cloudflare Worker (`docs/operations/release.md`).

## Rule files

Always-on rules (`ordo.mdc`, `agent-workflow.mdc`, `layers.mdc`) load through
`CLAUDE.md`. Read the path-scoped ones before changing their paths (AGENT-2).

| Rule file                   | Paths             |
| --------------------------- | ----------------- |
| `.agents/rules/client.mdc`  | `client/**`       |
| `.agents/rules/content.mdc` | `core/content/**` |

## Project-specific rules

- **Writing Ordo content:** see `.agents/rules/content.mdc`. In short: plain
  Markdown only, rule IDs are never reused or renumbered without a note, and the
  content check must pass.
- **The parser depends on the content's conventions** (rule labels, `Checked by`
  markers, `Opinion` callouts, extension headers). Changing a convention means
  changing the parser and its tests in the same change.
- **Enforcement templates are code.** `templates/biome.jsonc`, `templates/tools/`
  (GritQL plugins, `check-names.ts` with its test), `templates/Cargo.toml` and
  `templates/clippy.toml` back the `lint` and `check` labels. This repo's own
  `biome.jsonc` loads the plugins from there, and `bun run check` runs
  `check-names.ts` from there.
- **Rule prefixes are at most 8 letters.** This is the site's layout limit, not
  an Ordo rule; the content check enforces it (`.agents/rules/content.mdc`).
- **Open refactoring and Ordo gaps** are in `docs/ordo-adoption.md`. Gaps from
  the end-of-task report (AGENT-7) go to its open questions.

## Deviations from Ordo

- §2 layout: `core/content/ordo/` is one collection with nested folders (`ext/`,
  `templates/`, `bootstrap/`), because agents vendor it as one folder.
- Templates under `core/content/ordo/templates/` are files to copy, not content
  pages. The site shows them as source (`/source/...`), except the README.
- AGENT-1: Ordo isn't vendored in `docs/ordo/`, because this repo is its source.
  Rule IDs refer to `core/content/ordo/ORDO.md`.
- CLIENT-5: the site's UI text (labels, `aria-label`s) is written in the
  components, not in `core/copy/`. The site is English only and has a few dozen
  short labels; Fluent with generated accessors would cost more than it saves.
  The pages themselves are content (CORE-7).
- MODULE-8: `client/src/ui/utils.ts` keeps shadcn's name for `cn()`, so shadcn's
  CLI and docs still match. It carries an `ordo-ignore` comment.
- REPO-5: site-only deploys, with no changes under `core/content/`, don't bump
  the version or get a tag. The version is the one adopters declare
  (`ordo@0.3`), so it moves only when Ordo itself changes. Their changes collect
  under `Unreleased` in `CHANGELOG.md` and ship with the next version.
