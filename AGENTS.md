# AGENTS.md

This repository holds ZSORG itself, and the site that presents it. It follows
**ZSORG 0.1** as a content site (§2 "Project shapes": client-only, no server).
The rules are the content of this repo: `core/content/zsorg/ZSORG.md`. Rule IDs
(`LAYER-1`, `CORE-7`, `STACK-7`) refer to it.

## Goal

ZSORG is an opinionated layout and rule set for apps with a web UI, written to be
followed by people and by AI agents. The site makes it easy to navigate and review,
and is built from the same Markdown that agents read, so the two can't drift apart.

## Map

| Layer         | Path                                       | Notes                                                                                |
| ------------- | ------------------------------------------ | ------------------------------------------------------------------------------------ |
| Content       | `core/content/zsorg/`                      | **the product**: `ZSORG.md`, `ext/`, `templates/`, `bootstrap/`                      |
| Core          | `core/src/spec/`                           | the parser (Markdown → spec), the checks, routes; pure (CORE-1)                      |
| Views         | `client/src/views/`                        | route tree in `client/src/app.tsx`                                                   |
| Components    | `client/src/components/{spec,nav,search}/` |                                                                                      |
| State         | `client/src/state/{spec,settings,search}/` | the spec is a build-time virtual module                                              |
| UI primitives | `client/src/ui/`                           | shadcn-style, domain-free                                                            |
| Dev tools     | `tools/`                                   | `check.ts` (content check), `content.ts` (file reader), `vite-spec.ts` (Vite plugin) |

How the content reaches the site: `tools/vite-spec.ts` reads `core/content/zsorg/`,
runs `parseSpec` from `core`, and serves the result as `virtual:zsorg/spec`. In dev,
editing any content file reloads the page.

## Commands

| What               | Command                                              |
| ------------------ | ---------------------------------------------------- |
| Install            | `bun install`                                        |
| Dev server         | `bun run dev` (http://localhost:9301)                |
| Check everything   | `bun run check` (Biome, types, content check, tests) |
| Content check only | `bun run check:content`                              |
| Tests              | `bun run test`                                       |
| Build              | `bun run build` (fails if the content check fails)   |

**Operator only** (AGENT-6): deploying the site (`docs/operations/release.md`).

## Project-specific rules

- **Writing ZSORG content:** see `.agents/rules/content.mdc`. In short: plain
  Markdown only, rule IDs are never reused or renumbered without a note, and the
  content check must pass.
- **The parser depends on the content's conventions** (rule labels, `Checked by`
  markers, `Opinion` callouts, extension headers). Changing a convention means
  changing the parser and its tests in the same change.
- **Enforcement templates are code.** `templates/biome.jsonc`, `templates/tools/`
  (GritQL plugins, `check-names.ts` with its test), `templates/Cargo.toml` and
  `templates/clippy.toml` back the `lint` and `check` labels. This repo's own
  `biome.jsonc` loads the plugins from there.

## Deviations from ZSORG

- §2 layout: `core/content/zsorg/` is one collection with nested folders (`ext/`,
  `templates/`, `bootstrap/`), because agents vendor it as one folder.
- Templates under `core/content/zsorg/templates/` are files to copy, not content
  pages. The site shows them as source (`/source/...`), except the README.
