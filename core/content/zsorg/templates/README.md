# ZSORG templates

Starting points for a project that follows ZSORG. Copy them into the project root
and fill in the `<placeholders>`. Delete every section and rule file that doesn't
apply.

| File                         | For                                                                                                |
| ---------------------------- | -------------------------------------------------------------------------------------------------- |
| `AGENTS.md`                  | the agent entry point (AGENT-1)                                                                    |
| `CLAUDE.md`                  | a one-line pointer to `AGENTS.md`, for tools that look for it                                      |
| `.agents/rules/*.mdc`        | the starter rule set (AGENT-2)                                                                     |
| `docs/operations/release.md` | the release checklist (REPO-5)                                                                     |
| `docs/glossary.md`           | official domain terms kept in their own language (MOD-7)                                           |
| `CHANGELOG.md`               | the changelog (REPO-4)                                                                             |
| `patches/RATIONALE.md`       | why each dependency patch exists (REPO-2)                                                          |
| `biome.jsonc`                | Biome with the §3 layer table, core purity and module shape (STACK-7)                              |
| `tools/biome/*.grit`         | Biome plugins for what Biome has no rule for: classes, function style, env, core's clock (STACK-7) |
| `tools/check-names.ts`       | the MOD-4 name check, with its test; add `bun tools/check-names.ts` to `check`                     |
| `Cargo.toml`                 | Rust server: the workspace with its lints (RS-1, RS-12)                                            |
| `clippy.toml`                | Rust server: env, printing and panics (RS-5, RS-10, RS-17)                                         |

## With an agent

Tell the agent, in the target repository:

> Bootstrap ZSORG in this repository. ZSORG is at
> `<path to the ZSORG repository>/core/content/zsorg`. Follow `bootstrap/SKILL.md`
> there.

It works for a new project (it scaffolds the layout and proves the wiring with
one example domain) and for an existing codebase (docs and config only, plus an
adoption list). The agent agrees the declaration with you before writing
anything. `bootstrap/` is also a valid skill folder: copy it into your agent's
skills folder to make it available in every repository.

The steps below are what the agent does, if you'd rather do it by hand.

## Setting up

1. **Vendor ZSORG.** Copy `ZSORG.md` and the extensions the project declares into
   `docs/zsorg/` (`docs/zsorg/ZSORG.md`, `docs/zsorg/ext/<name>.md`). Only the
   declared ones, so agents load exactly what applies. Updating to a new ZSORG
   version is its own change (REPO-1).
2. **Copy the templates.** Fill in `AGENTS.md` with the project's real paths,
   invariants and commands. Keep it short and point to code (AGENT-1).
3. **Pick the rule files.**
   - Core rules: keep all of them, and adjust the `globs` to the real paths.
   - Extension rules (`ext-*.mdc`): keep only the declared extensions.
   - Add project rules next to them for things ZSORG doesn't know (a critical
     pipeline, an invariant that's easy to break). Name them after the concern,
     not after ZSORG.
4. **Link the tool folders** (AGENT-2). Point each agent tool's rules folder at
   `.agents/rules`, usually with a symlink. Check what file format and
   frontmatter each tool expects; some need a different extension or field
   names.
5. **Existing codebase:** also create `docs/zsorg-adoption.md` with the list of
   deviations to fix (§16), and link it from `AGENTS.md`.
6. **Turn on the checks** (STACK-7, RS-12). Copy `biome.jsonc` and `tools/`, and for
   a Rust server `clippy.toml` and the lints from `Cargo.toml`. Fit the paths to the
   project, and delete the overrides for layers it doesn't have. A new project runs
   them in `check` from the start. An existing codebase runs them once, puts what
   they find on the adoption list, and adds each one to CI when its items are fixed
   (§16, step 6).

## How the rule files are written

- **Point to ZSORG, don't repeat it.** A rule file names the ZSORG rule IDs it
  applies, plus a few lines that make them concrete for this project. The full
  text stays in `docs/zsorg/`, so the two can't drift apart.
- **Always-on rules are short.** Path-scoped rules (`globs`) can go deeper,
  because they only load where they matter.
- The frontmatter is the common `.mdc` format: `description`, `globs`,
  `alwaysApply`.
