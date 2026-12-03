# Ordo adoption

This repo follows `ordo@0.3` as a content site (see `AGENTS.md`). This list holds
the differences that are still to be fixed. Permanent, intentional differences
are under "Deviations from Ordo" in `AGENTS.md`. Each item ships on its own.

## Agent rules

- [x] Claude Code doesn't load `.agents/rules/`: `CLAUDE.md` only points to
      `AGENTS.md`, so the always-on rules (`ordo.mdc`, `agent-workflow.mdc`,
      `layers.mdc`) are never read automatically (AGENT-2). Fix: `CLAUDE.md`
      imports `AGENTS.md` and the always-on rules with `@` imports, and
      `AGENTS.md` lists the path-scoped rules with their globs.

## Structure and naming

- [x] `core/src/spec/parse.ts` is named for an activity (MODULE-8) and holds several
      sub-concerns in 727 lines (MODULE-9): documents and extension headers, core
      sections, rules, checks and opinions, link resolution, rule references, and
      the mdast-to-hast tree. Fix: a `core/src/spec/parser/` folder with
      `index.ts` exporting `parseSpec` and one file per sub-concern. Pin link and
      reference resolution with tests at `parseSpec` first.
- [x] `capitalize`, `joinPath`, `dirname` and `firstSentence` in
      `core/src/spec/parse.ts` are generic helpers with one caller each (MODULE-10).
      Fix: write them inline, as part of the parser split.
- [x] `core/src/spec/check.ts` is named for an activity (MODULE-8). Fix: rename it
      to `checker.ts`, with `tools/check.ts` and the test following.

## Tests and tooling

- [x] `core/src/spec/fixture.ts` doesn't name what it builds (TEST-6). Fix: it
      builds `ContentFile`s, so it's `core/src/spec/entity.fixture.ts`.
- [x] No vulnerability audit runs (REPO-1). Fix: an `audit` script running
      `bun audit`, listed in `docs/operations/release.md`. It needs the network,
      so it stays out of `bun run check`.

## Open questions for Ordo

- **Resolved (Unreleased):** AGENT-2 said tool-specific folders (`.claude/`,
  `.cursor/`) are symlinks to `.agents/rules/`. Git checks symlinks out as plain
  text files on Windows without Developer Mode and `core.symlinks`, and the
  tools don't read the same rule format (Cursor's `.mdc` with `globs`, Claude
  Code's `.md` with `paths`). Proposal: tool entry points import or point to
  `.agents/rules/` instead (`CLAUDE.md` with `@` imports, small stub files where
  a tool needs its own folder), with no symlinks.
