# AGENTS.md

<project> follows **`ordo@<version>+<extension>…`** (for example
`ordo@0.2+riposte+ts`; extensions in alphabetical order). The rules are vendored
in `docs/ordo/`: read `docs/ordo/ORDO.md` and the declared extensions in
`docs/ordo/ext/` before changing code in a layer you haven't worked in yet. Rule IDs (`LAYER-1`, `SERVER-2`,
`TS-4`) refer to those files.

<!-- Existing codebase only: -->
The codebase is being moved to Ordo. Where it still differs, the current state is
described here and the open items are in [docs/ordo-adoption.md](docs/ordo-adoption.md).
New code follows Ordo (§16).

## Goal

<One or two sentences: what the product does, and for whom.>

## Map

<Real paths only. Delete what doesn't exist.>

| Layer | Path | Notes |
|---|---|---|
| Views | `client/src/views/` | route tree in `client/src/app.tsx` |
| Components | `client/src/components/<domain>/` | |
| State | `client/src/state/<domain>/` | |
| UI primitives | `client/src/ui/` | |
| Core | `core/src/<domain>/` | entities, contracts, pure logic |
| Copy | `core/copy/<locale>/<domain>.ftl` | default locale: `<locale>` |
| Content | `core/content/<collection>/<slug>.md` | optional (CORE-7) |
| API | `server/src/api/<domain>/` | |
| Services | `server/src/services/<domain>/` | root: `server/src/services/index.ts` |
| Repos | `server/src/repos/` | |
| DB | `server/src/db/` | migrations: `<path>` |
| Libs | `<path>/lib/<name>/` | |
| Entry points | `<path>` | `fetch`, queue, cron |
| Operator CLI | `server/src/cli/` | commands call service methods (SERVER-8) |
| Dev tools | `tools/` | codegen, checks |

Domains: `<domain>`, `<domain>`, …

## Runtime and environments

- Runs on: <runtime, hosting, bindings>
- Environments: <dev, stage, prod>, and how they differ
- Config: env is read only in `<config path>` (LAYER-3). Variable names are listed
  in `<.env.example>`. Never commit values.

## Critical invariants

<The rules that break data or money if violated. Each one names where it's
enforced: a DB constraint, a trigger, a service. Keep this list short and real.>

- <invariant> — enforced by <constraint / trigger / service>

## Commands

| What | Command |
|---|---|
| Install | `bun install` |
| Dev | `bun run dev` |
| Check (format, lint, types, tests) | `bun run check` |
| Tests | `bun run test` |
| Generate contracts / copy accessors | `bun run gen` |
| New migration | `<command>` |

**Operator only** (AGENT-6: an agent runs these only with explicit approval for that
run, after stating what they do and imply):

| What | Command |
|---|---|
| Apply migrations | `<command per environment>` |
| Deploy | `<command per environment>` |
| Destructive tooling | `<command>` (dry run first) |

Production releases follow [docs/operations/release.md](docs/operations/release.md).

## Rule files

Always-on rules (`ordo.mdc`, `agent-workflow.mdc`, `layers.mdc`) load through
`CLAUDE.md`. Read the path-scoped ones before changing their paths (AGENT-2).
<Keep the rows for the rule files you kept, with their real globs.>

| Rule file                        | Paths                     |
| -------------------------------- | ------------------------- |
| `.agents/rules/client.mdc`       | `client/**`               |
| `.agents/rules/server.mdc`       | `server/**`               |
| `.agents/rules/db.mdc`           | <db and migrations paths> |
| `.agents/rules/module-shape.mdc` | `**/*.ts`, `**/*.tsx`     |
| `.agents/rules/tests.mdc`        | `**/*.test.*`             |
| `.agents/rules/ext-<name>.mdc`   | <the extension's paths>   |

## Project-specific rules

<Only what Ordo doesn't say. Link to the rule file for details.>

- <rule> — see `.agents/rules/<file>.mdc`

## Deviations from Ordo

<Intentional, permanent differences, each with its reason. Temporary ones belong
in docs/ordo-adoption.md instead.>

- <rule ID>: <what this project does instead> — <why>

## More

- Architecture: `docs/architecture/`
- Operations: `docs/operations/`
- Glossary: [docs/glossary.md](docs/glossary.md)
