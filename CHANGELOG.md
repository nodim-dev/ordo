# Changelog

All notable changes to ZSORG and its site. The format follows
[Keep a Changelog](https://keepachangelog.com), and versions follow
[semver](https://semver.org) (R3).

## [Unreleased]

### Added

- The site: core sections as pages, extensions, rule anchors and references with
  previews, opinion callouts that can be collapsed, all rules and all opinions,
  templates as source, search, dark mode.
- The content check (`bun run check:content`): broken links, unknown rule
  references, duplicate rules, extension consistency.

- **Checked by** labels on every rule (`lint`, `type`, `check`, `test`,
  `review`), explained in core's intro. The site shows them, and the rules page
  filters by them. The content check reports rules without one.
- **A7: the end-of-task report.** Verified, sync note, deciding rules,
  deviations and gaps. Gaps go on the adoption list's open questions.
- Enforcement templates: `biome.jsonc` with the §3 layer table, core purity
  and module shape; GritQL plugins in `tools/biome/` (classes, K6 function
  style, env, core's clock and randomness); `tools/check-names.ts` for M4; and,
  for Rust, `clippy.toml` and a workspace `Cargo.toml` with lints.
- The content check also checks rule IDs and `§N` cited in template files.
- **M8–M10:** modules are named for what they are (nouns, no `utils` or
  `helpers`); a module that outgrows one concern becomes a folder; no
  single-use utilities. `tools/check-names.ts` flags grab-bag names.

### Changed

- Content moved to `core/content/zsorg/` (C7).
- K7: the Biome config is `biome.jsonc`, so overrides and disabled rules can say
  why. The `@/lib` alias is gone; libs are imported through their layer's alias.
- U4 and R5 labels reworded so their "Checked by" label reads cleanly;
  LAN-12's label is now a full sentence.
- The template rule files say how to look up a section or rule instead of
  reading all of `ZSORG.md`, and to skip Opinion callouts unless deviating.
- The bootstrap skill runs the checks once on an existing codebase and lists
  the findings on the adoption list, which now ends with open questions for
  ZSORG.
