# Changelog

All notable changes to Ordo and its site. The format follows
[Keep a Changelog](https://keepachangelog.com), and versions follow
[semver](https://semver.org) (REPO-3).

## [Unreleased]

### Changed

- **Site:** wider pages and outline, and thin themed scrollbars without arrow
  buttons.
- **Site:** pages load faster. Each page's text and each template file is a
  chunk of its own, loaded when the page opens, and the libraries are a separate
  chunk that stays cached across deploys. The first load is about 600 KB of
  JavaScript instead of 1.1 MB.

## [0.3.0] - 2026-12-03

Ordo 0.3 renames core rule IDs again, so the IDs are final before the site
serves them. To move a project to 0.3:

- **From 0.2:** change the declaration to `ordo@0.3+…`, and replace the core
  rule IDs as in the table below, in rule files, comments and `ordo-ignore`
  comments.
- **From 0.1:** do the same, and also follow the steps under 0.2.0, which
  covers `RUST-<n>` and `RIPOSTE-<n>`.

### Changed

- **Core rule IDs use whole words.** Four section prefixes are now the folder or
  section they name, and the principles use Ordo's own name. Numbers stay the
  same:

  | 0.2        | 0.3            |
  | ---------- | -------------- |
  | `PRIN-<n>` | `ORDO-<n>`     |
  | `SERV-<n>` | `SERVER-<n>`   |
  | `CLNT-<n>` | `CLIENT-<n>`   |
  | `MOD-<n>`  | `MODULE-<n>`   |
  | `SEC-<n>`  | `SECURITY-<n>` |

  Rule anchors on the site change with them (`#serv-2` is now `#server-2`), and
  `ordo-ignore` comments name the new IDs (`// ordo-ignore MODULE-8: …`).
- Riposte no longer requires `ts`: it works with any server language
  extension, since its client half talks to any server that follows
  RIPOSTE-6's wire format, and with `tauri` (RIPOSTE-1's `fetch` bridge). Its
  server rules apply only to a TS server.
- Extension headers no longer say "Requires: Ordo core", since every extension
  requires core. `Requires` and `Works with` appear only when they name another
  extension, and the site shows them the same way.

## [0.2.0] - 2026-12-03

0.3.0 replaced this version on the same day, before the site served it.

Ordo 0.2 changes rules that projects on 0.1 follow. To move a project to 0.2:

- Change the declaration to the new form, for example `ordo@0.2+riposte+ts`,
  and replace `RS-<n>` with `RUST-<n>` and `RP-<n>` with `RIPOSTE-<n>` in rule
  files and comments.
- Rename fakes and fixtures from `test/` folders to `<file>.fake.*` and
  `<file>.fixture.*` (TEST-6).
- Replace symlinked tool rule folders with `CLAUDE.md` imports or stubs
  (AGENT-2).
- Take the new `biome.jsonc` and `tools/` from the templates, add
  `allowImportingTsExtensions` and `erasableSyntaxOnly` to `tsconfig.json`, and
  run `biome check --write` to add import extensions and turn interfaces into
  types. Enums need converting by hand (STACK-5).
- List version overrides in `patches/RATIONALE.md` (REPO-2).

### Added

- Deviations from Ordo's check scripts are recorded in code with an
  `ordo-ignore` comment: `// ordo-ignore MODULE-8: <reason>`, the same shape as
  `biome-ignore` (STACK-7). `tools/check-names.ts` honors it for MODULE-4 and MODULE-8,
  for the file's own name and exports. A comment without a reason doesn't
  count. MODULE-8 uses shadcn's `ui/utils.ts` as the example.
- The release checklist template has a vulnerability audit step (`bun audit`,
  and `cargo audit` for a Rust server), as REPO-1 asks.

### Changed

- **Extension rule IDs use the extension's name.** An extension's prefix is its
  file name in uppercase, so `rust` and `riposte` change; numbers stay the same:

  | 0.1      | 0.2           |
  | -------- | ------------- |
  | `RS-<n>` | `RUST-<n>`    |
  | `RP-<n>` | `RIPOSTE-<n>` |

  Rule anchors on the site change with them (`#rs-12` is now `#rust-12`).
  Extension names are one lowercase word, letters only, and not a core prefix.
  The content check enforces the prefixes and names, and that each core section
  has its own prefix.
- **The declaration is one token:** `ordo@<major.minor>`, then `+<extension>`
  for each extension in alphabetical order, for example `ordo@0.2+riposte+ts`
  (was "Ordo 0.1 + ts + riposte"). Extensions share core's version.
- STACK-5: object shapes are `type` aliases, not `interface`, so they look like
  the inferred and union types around them, can't merge by accident, and fit
  `Record<string, …>`. `interface` stays for augmenting a library's types.
  `templates/biome.jsonc` turns on `useConsistentTypeDefinitions` with
  `"style": "type"`, and `tools/check-names.ts` follows it.
- STACK-5 and CORE-2: an enum in TS is an `as const` array with a derived union,
  never the `enum` keyword, and TS code uses only erasable syntax (no `enum` or
  `namespace`), so it runs where types are only stripped. `tsconfig.json` sets
  `erasableSyntaxOnly` (bootstrap skill), and `templates/biome.jsonc` turns on
  `noEnum`, so STACK-5 is checked by `type` too.
- STACK-5: imports name the file with its extension (`./entity.ts`,
  `@/core/user/entity.ts`), as plain ESM and Vite's coming native config loader
  need. `templates/biome.jsonc` turns on Biome's `useImportExtensions`, whose fix
  adds them, and its layer patterns also match imports that end in `.ts`. The
  bootstrap skill sets `allowImportingTsExtensions` in `tsconfig.json`.
- REPO-2: version overrides (`overrides` in `package.json`, `[patch]` in
  `Cargo.toml`) count as patches, so each one is listed in
  `patches/RATIONALE.md` with when it can be removed. The template shows an
  override entry.
- AGENT-2: tool folders are no longer symlinks to `.agents/rules/`. Git checks
  symlinks out as plain files on Windows by default, and tools read different
  rule formats. `CLAUDE.md` now imports `AGENTS.md` and the always-on rules
  (`@.agents/rules/ordo.mdc`, …), `AGENTS.md` lists the path-scoped rules, and a
  tool that needs its own rules folder gets stub files that point to
  `.agents/rules/`. The templates and the bootstrap skill follow.
- TEST-6: fakes and fixtures sit next to the code they belong to, like tests, as
  `<file>.fake.*` and `<file>.fixture.*`. The module `test/` folders are gone:
  `repos/test/subscription.ts` is now `repos/subscription.fake.ts`. A new
  Biome plugin, `tools/biome/test-support.grit`, keeps them out of production
  code, and `tools/check-names.ts` checks their `createFake` and `build`
  prefixes, so TEST-6 is checked by `lint` and `check` too. Projects with
  `test/` folders move their files there.
- Riposte (`ext/riposte.md`) closes its two declared gaps. The client takes a
  `fetch` option, so a Tauri app sends requests through its `api_request` bridge
  and tests pass a fake `fetch` (RIPOSTE-1). Error bodies carry a stable `code`, with
  `message` for developers only; the server helpers take the app's union of error
  codes (RIPOSTE-5). RIPOSTE-6 now spells out the field errors: a code and wording params
  per field, never the user's input. The "Gaps in Riposte today" section is gone.

## [0.1.1] - 2026-11-30

### Added

- Agents can start from the site: the page has plain text for readers without
  JavaScript, pointing to the repository and the bootstrap skill, and
  `/llms.txt` lists the raw Markdown files. A `robots.txt` allows all crawlers
  and points to it.

### Changed

- The bootstrap skill clones the Ordo repository when it isn't given a local
  path, so "bootstrap Ordo from ordo.nodim.hu" works.
- The tagline is now "Zsolt’s Grimoire of Coding".

## [0.1.0] - 2026-11-30

### Added

- MIT license. `ORDO.md` carries the notice in its header, so vendored copies
  keep it. The templates are under MIT-0, so they can be copied without a
  notice. The site links to the repository.
- The site: core sections as pages, extensions, rule anchors and references with
  previews, opinion callouts that can be collapsed, all rules and all opinions,
  templates as source, search, dark mode.
- The content check (`bun run check:content`): broken links, unknown rule
  references, duplicate rules, extension consistency.
- Deploys to Cloudflare as a static-assets Worker (`bun run deploy`), with the
  security headers from `_headers`.

- **Checked by** labels on every rule (`lint`, `type`, `check`, `test`,
  `review`), explained in core's intro. The site shows them, and the rules page
  filters by them. The content check reports rules without one.
- **AGENT-7: the end-of-task report.** Verified, sync note, deciding rules,
  deviations and gaps. Gaps go on the adoption list's open questions.
- Enforcement templates: `biome.jsonc` with the §3 layer table, core purity and
  module shape; GritQL plugins in `tools/biome/` (classes, STACK-6 function style,
  env, core's clock and randomness); `tools/check-names.ts` for MODULE-4; and, for
  Rust, `clippy.toml` and a workspace `Cargo.toml` with lints.
- The content check also checks rule IDs and `§N` cited in template files.
- **MODULE-8 to MODULE-10:** modules are named for what they are (nouns, no `utils` or
  `helpers`); a module that outgrows one concern becomes a folder; no
  single-use utilities. `tools/check-names.ts` flags grab-bag names.

### Changed

- Renamed from ZSORG to **Ordo**: the core is `ORDO.md`, content lives in
  `core/content/ordo/`, and projects vendor it into `docs/ordo/` with
  `docs/ordo-adoption.md` as the adoption list.
- The site looks like an arcane grimoire: deep indigo with a lavender glow and
  gold headings in dark mode, pale lavender-grey with violet headings in light
  mode, Almendra SC headings and labels over Alegreya text (self-hosted),
  illuminated initials, and the Ordo sigil as mark and favicon.
- Core rule IDs name their section, like extension IDs do: `L1` is now
  `LAYER-1`, `S2` is `SERVER-2`, `P6` is `ORDO-6`, and so on. Rule anchors
  on the site change with them. §13 is now "Repository", to match `REPO`.
- Content moved to `core/content/ordo/` (CORE-7).
- STACK-7: the Biome config is `biome.jsonc`, so overrides and disabled rules can
  say why. The `@/lib` alias is gone; libs are imported through their layer's alias.
- CLIENT-4 and REPO-5 labels reworded so their "Checked by" label reads cleanly;
  LAN-12's label is now a full sentence.
- The template rule files say how to look up a section or rule instead of
  reading all of `ORDO.md`, and to skip Opinion callouts unless deviating.
- The bootstrap skill runs the checks once on an existing codebase and lists
  the findings on the adoption list, which now ends with open questions for
  Ordo.
