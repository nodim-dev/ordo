---
name: ordo-bootstrap
description: Set up Ordo in a repository, either a new project or an existing codebase. Use when asked to bootstrap, adopt, set up or start a project with Ordo.
---

# Bootstrapping Ordo

You're setting up Ordo in the repository you're working in (the **target**).
Ordo itself (the **source**) is the folder that contains `ORDO.md`, `ext/`,
`templates/` and `bootstrap/` (this file). In the Ordo repository, that's
`core/content/ordo/`. If the user gave a local path, use it. Otherwise, or if
they pointed you to the site (ordo.nodim.hu), clone
`https://github.com/nodim-dev/ordo` outside the target, and use its
`core/content/ordo/`.

Read `ORDO.md` (all of it) and `templates/README.md` before you start. Read each
extension file once you know which ones the project declares.

## Ground rules

- **Docs and config only, in an existing codebase.** Bootstrapping writes the
  agent docs, the skeletons and the adoption list. It never moves, renames or
  rewrites application code. That happens later, step by step (§16).
- **Don't lose project knowledge.** Facts in an existing `AGENTS.md`, `CLAUDE.md`,
  rule files or `README.md` (invariants, pipelines, commands, warnings) are moved
  into the new files, not dropped. If you can't place something, keep it under
  "Project-specific rules" and say so in your report.
- **Never overwrite a file without showing the user what changes.** For existing
  agent docs, write the new version, then show a summary of what was kept,
  moved, replaced and removed.
- **Evidence, not guesses.** Every path you write must exist. Every invariant must
  point to the constraint, trigger or service that enforces it. If you can't find
  something, ask or leave it on the open-questions list. Don't invent it.
- AGENT-6 applies: no deploys, no applied migrations, no destructive commands. Don't
  commit unless asked.
- Everything you write is in English (MODULE-7).

## 1. Find out what kind of project it is

- **New project:** the target is empty, or has nothing but a README or license.
- **Existing codebase:** anything else.

For an existing codebase, look before you ask. Check:

- manifests and lockfiles: `package.json`, `bun.lock` or other lockfiles,
  `Cargo.toml`, `tauri.conf.json`, `wrangler.*`
- the folder tree (two or three levels), entry points, and the router
- existing agent docs: `AGENTS.md`, `CLAUDE.md`, `.agents/`, `.cursor/`,
  `.claude/`, and any other rules folders
- the DB schema, migrations, triggers and constraints
- tests and test config, lint and format config, CI workflows
- env examples and config readers, and `patches/`

## 2. Agree on the declaration

Work out, from what you found, and ask only about what you couldn't:

1. Product name, and the goal in one or two sentences.
2. Server language: `ts` or `rust`.
3. Project shape (§2): full-stack, client-only or a content site. Platform: web
   only, or `tauri` (and which app roles, TAURI-1).
4. Does a server run on customers' local networks? (`lan`)
5. Other extensions in `ext/` that fit (for example `riposte`).
6. Runtime and hosting, the database, environments.
7. Domains: the main concepts (`user`, `billing`, …), in English (MODULE-7).
8. Locales for user-facing copy, and the default one.

Then show the user the declaration, for example `ordo@0.3+lan+rust+tauri`
(extensions in alphabetical order), with one line per extension saying why it
applies. Wait for a yes before writing
anything.

## 3. Vendor Ordo

Copy `ORDO.md` and the declared extensions only into the target's `docs/ordo/`
(`docs/ordo/ORDO.md`, `docs/ordo/ext/<name>.md`) (AGENT-1).

## 4. Write the agent docs

From `templates/`:

- **`AGENTS.md`:** fill in every section with the real facts. Delete rows and
  sections that don't apply, and the template's HTML comments. For an existing
  codebase, keep the "being adopted" note. The map describes the code as it is
  today, not as Ordo wants it.
- **`CLAUDE.md`:** `@AGENTS.md` plus the always-on rule files, from the
  template (AGENT-2). If one exists with content, move the content into
  `AGENTS.md` first. Replace any symlinked rules folder (`.claude/`, `.cursor/`)
  with stubs that point to `.agents/rules/`.
- **`.agents/rules/`:**
  - Copy the core rule files, and the `ext-*.mdc` files for the declared
    extensions only.
  - Set every `globs` value to the target's real paths. For a Rust server, the
    `server.mdc` and `db.mdc` globs point at the crates (RUST-1).
  - Replace every `<placeholder>` in them.
- **Existing rule files:** sort each one into one of three groups:
  - **covered by Ordo:** remove it, because the starter set cites the rule instead
  - **project-specific:** keep it, and make it cite Ordo rule IDs where it
    overlaps
  - **contradicts Ordo:** keep it for now, and add an item to the adoption list.
    Don't change the behavior it describes without the user's decision.
- **Tool folders:** point each agent tool's rules folder at `.agents/rules`
  (templates README, step 4).

## 5. Write the skeletons

- **`CHANGELOG.md`:** an existing project starts with `Unreleased` and the current
  version. Don't invent past entries.
- **`docs/operations/release.md`:** fill in the real commands, environments and
  version file. Delete the desktop section unless `tauri` or `lan` is declared.
- **`docs/glossary.md`:** only if there are official non-English domain terms
  (MODULE-7).
- **`patches/RATIONALE.md`:** only if `patches/` exists. Fill in one entry per
  patch from what the code and history show, and mark anything unknown.

## 6a. Existing codebase: the adoption list

Write `docs/ordo-adoption.md`. Go through Ordo section by section (and each
declared extension), compare the code against each rule, and list every
difference as a checkbox item.

- **Each item says:** what's different, where (real paths), the rule ID, and the
  fix you suggest. Check with a search before you write an item; don't list
  suspicions.
- **Run the checks once.** Copy the enforcement templates (templates README,
  step 6), fit their paths, and run them: Biome, `tools/check-names.ts`, and for
  Rust `cargo clippy -- -D warnings`. Every finding is evidence for an item.
  Don't add them to CI yet, and don't fix code (ground rules).
- **Group the items:**
  1. **Bugs:** a broken **must** rule, such as an upward import, env read on the
     client, or secrets in the client
  2. **Agent rules that contradict Ordo**
  3. **Structure and naming**
  4. **Copy and error codes**
  5. **Tests and tooling**
  6. one group per declared extension
- **End with an "Open questions for Ordo" section.** It's empty at first. Gaps
  that agents report later go there (AGENT-7).
- Order the work the way §16 does, and say which items can ship on their own.

## 6b. New project: scaffold it

Create the layout from §2 and the declared extensions. Don't write business
features, just enough to prove the wiring works end to end:

- **Folders:** every layer folder from §2, plus the extension's layout (the Rust
  workspace from RUST-1, `desktop/` from TAURI-1, and so on).
- **Domain:** one example domain that goes through every layer: a `core` entity,
  a repo, a service, an endpoint, a fetcher and a view, with a test at each layer
  (TEST-2). Name it after a real domain of the product, not `example`.
- **Tooling:** install current versions with Bun (STACK-3). Don't copy version
  numbers from Ordo or from memory.
  - `package.json` scripts: `dev`, `build`, `check` (format, lint, types, tests),
    `test` and `gen`
  - `tsconfig.json`: strict, with the path aliases,
    `allowImportingTsExtensions` and `erasableSyntaxOnly` (STACK-5)
  - `biome.jsonc`, `tools/biome/` and `tools/check-names.ts` from the templates
    (STACK-7), with `bun tools/check-names.ts` in the `check` script. For a Rust
    server, the workspace lints from `templates/Cargo.toml` and
    `templates/clippy.toml` (RUST-12)
  - Vite with the `/api` proxy, and Vitest with a plain project and a happy-dom
    project (STACK-4)
- **Config:** `client/src/config.ts` with public config, and the server's one env
  reader with `.env.example` (LAYER-3). Copy, if the domain has any, goes in
  `core/copy/` with the generated accessors (CLIENT-5).
- **Run it:** run `bun run check` and the dev server, and fix whatever fails.

## 7. Check your work

- **No placeholders left:** search the files you wrote for `<` placeholders,
  `YYYY` and `TODO`. Anything left is either filled in or on the open-questions
  list.
- **Every path in `AGENTS.md` and the rule globs exists.**
- **Every rule ID you cite exists** in the vendored `docs/ordo/`.
- **The always-on rule files are short.** They point to Ordo sections instead of
  repeating them (AGENT-2).
- **New project:** `bun run check` passes, and the example flow works in the
  browser or the app.

## 8. Report

Tell the user:

- what you wrote and what you changed, file by file. For existing agent docs, say
  what was kept, moved, replaced and removed.
- the assumptions you made
- the open questions
- the next step: for an existing codebase, the first items of the adoption list,
  in §16 order; for a new project, the first real feature
