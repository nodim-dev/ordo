# Ordo templates

Starting points for a project that follows Ordo. Copy them into the project root
and fill in the `<placeholders>`. Delete every section and rule file that doesn't
apply.

They're yours once copied: the templates are under
[MIT-0](https://github.com/nodim-dev/ordo/blob/main/LICENSE-TEMPLATES), so they
need no copyright notice or attribution.

| File                         | For                                                                                                                                          |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md`                  | the agent entry point (AGENT-1)                                                                                                              |
| `CLAUDE.md`                  | imports `AGENTS.md` and the always-on rules, for Claude Code (AGENT-2)                                                                       |
| `.agents/rules/*.mdc`        | the starter rule set (AGENT-2)                                                                                                               |
| `docs/operations/release.md` | the release checklist (REPO-5)                                                                                                               |
| `docs/glossary.md`           | official domain terms kept in their own language (MOD-7)                                                                                     |
| `CHANGELOG.md`               | the changelog (REPO-4)                                                                                                                       |
| `patches/RATIONALE.md`       | why each dependency patch exists (REPO-2)                                                                                                    |
| `biome.jsonc`                | Biome with the §3 layer table, core purity and module shape (STACK-7)                                                                        |
| `tools/biome/*.grit`         | Biome plugins for what Biome has no rule for: classes, function style, env, core's clock, fakes and fixtures only in tests (STACK-7, TEST-6) |
| `tools/check-names.ts`       | the MOD-4, MOD-8 and TEST-6 name check, with its test; add `bun tools/check-names.ts` to `check`                                             |
| `Cargo.toml`                 | Rust server: the workspace with its lints (RUST-1, RUST-12)                                                                                  |
| `clippy.toml`                | Rust server: env, printing and panics (RUST-5, RUST-10, RUST-17)                                                                             |

## With an agent

Tell the agent, in the target repository:

> Bootstrap Ordo in this repository. Ordo is at
> `<path to the Ordo repository>/core/content/ordo`. Follow `bootstrap/SKILL.md`
> there.

It works for a new project (it scaffolds the layout and proves the wiring with
one example domain) and for an existing codebase (docs and config only, plus an
adoption list). The agent agrees the declaration with you before writing
anything. `bootstrap/` is also a valid skill folder: copy it into your agent's
skills folder to make it available in every repository.

The steps below are what the agent does, if you'd rather do it by hand.

## Setting up

1. **Vendor Ordo.** Copy `ORDO.md` and the extensions the project declares into
   `docs/ordo/` (`docs/ordo/ORDO.md`, `docs/ordo/ext/<name>.md`). Only the
   declared ones, so agents load exactly what applies. Updating to a new Ordo
   version is its own change (REPO-1).
2. **Copy the templates.** Fill in `AGENTS.md` with the project's real paths,
   invariants and commands. Keep it short and point to code (AGENT-1).
3. **Pick the rule files.**
   - Core rules: keep all of them, and adjust the `globs` to the real paths.
   - Extension rules (`ext-*.mdc`): keep only the declared extensions.
   - Add project rules next to them for things Ordo doesn't know (a critical
     pipeline, an invariant that's easy to break). Name them after the concern,
     not after Ordo.
4. **Point the tools at the rules** (AGENT-2). `CLAUDE.md` imports `AGENTS.md`
   and the always-on rules; keep its list in step with the rule files you kept.
   `AGENTS.md` lists the path-scoped rules. A tool that only reads its own rules
   folder gets one stub per rule there, in its own format, pointing to the
   `.agents/rules/` file. No symlinks: they break on Windows checkouts.
5. **Existing codebase:** also create `docs/ordo-adoption.md` with the list of
   deviations to fix (§16), and link it from `AGENTS.md`.
6. **Turn on the checks** (STACK-7, RUST-12). Copy `biome.jsonc` and `tools/`, and for
   a Rust server `clippy.toml` and the lints from `Cargo.toml`. Fit the paths to the
   project, and delete the overrides for layers it doesn't have. A new project runs
   them in `check` from the start. An existing codebase runs them once, puts what
   they find on the adoption list, and adds each one to CI when its items are fixed
   (§16, step 6).

## How the rule files are written

- **Point to Ordo, don't repeat it.** A rule file names the Ordo rule IDs it
  applies, plus a few lines that make them concrete for this project. The full
  text stays in `docs/ordo/`, so the two can't drift apart.
- **Always-on rules are short.** Path-scoped rules (`globs`) can go deeper,
  because they only load where they matter.
- The frontmatter is the common `.mdc` format: `description`, `globs`,
  `alwaysApply`.
