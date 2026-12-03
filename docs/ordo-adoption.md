# Ordo adoption

This repo follows Ordo 0.1 as a content site (see `AGENTS.md`). This list holds
the differences that are still to be fixed. Permanent, intentional differences
are under "Deviations from Ordo" in `AGENTS.md`. Each item ships on its own.

## Agent rules

- [ ] Claude Code doesn't load `.agents/rules/`: `CLAUDE.md` only points to
      `AGENTS.md`, so the always-on rules (`ordo.mdc`, `agent-workflow.mdc`,
      `layers.mdc`) are never read automatically (AGENT-2). Fix: `CLAUDE.md`
      imports `AGENTS.md` and the always-on rules with `@` imports, and
      `AGENTS.md` lists the path-scoped rules with their globs. Depends on the
      open question below.

## Structure and naming

- [ ] `core/src/spec/parse.ts` is named for an activity (MOD-8) and holds several
      sub-concerns in 727 lines (MOD-9): documents and extension headers, core
      sections, rules, checks and opinions, link resolution, rule references, and
      the mdast-to-hast tree. Fix: a `core/src/spec/parser/` folder with
      `index.ts` exporting `parseSpec` and one file per sub-concern. Pin link and
      reference resolution with tests at `parseSpec` first.
- [ ] `capitalize`, `joinPath`, `dirname` and `firstSentence` in
      `core/src/spec/parse.ts` are generic helpers with one caller each (MOD-10).
      Fix: write them inline, as part of the parser split.
- [ ] `core/src/spec/check.ts` is named for an activity (MOD-8). Fix: rename it
      to `checker.ts`, with `tools/check.ts` and the test following.

## Tests and tooling

- [ ] `core/src/spec/fixture.ts` lives next to the code, not in the module's
      `test/` folder (TEST-6). Fix: move it to `core/src/spec/test/fixture.ts`.
- [ ] No vulnerability audit runs (REPO-1). Fix: an `audit` script running
      `bun audit`, listed in `docs/operations/release.md`. It needs the network,
      so it stays out of `bun run check`.

## Open questions for Ordo

- AGENT-2 says tool-specific folders (`.claude/`, `.cursor/`) are symlinks to
  `.agents/rules/`. Git checks symlinks out as plain text files on Windows
  without Developer Mode and `core.symlinks`, and the tools don't read the same
  rule format (Cursor's `.mdc` with `globs`, Claude Code's `.md` with `paths`).
  Proposal: tool entry points import or point to `.agents/rules/` instead
  (`CLAUDE.md` with `@` imports, small stub files where a tool needs its own
  folder), with no symlinks.
