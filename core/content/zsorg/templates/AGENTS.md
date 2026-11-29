# AGENTS.md

<project> follows **ZSORG <version> + <extensions>** (for example
"ZSORG 0.1 + ts + riposte"). The rules are vendored in `docs/zsorg/`: read
`docs/zsorg/ZSORG.md` and the declared extensions in `docs/zsorg/ext/` before
changing code in a layer you haven't worked in yet. Rule IDs (`LAYER-1`, `SERV-2`,
`TS-4`) refer to those files.

<!-- Existing codebase only: -->
The codebase is being moved to ZSORG. Where it still differs, the current state is
described here and the open items are in [docs/zsorg-adoption.md](docs/zsorg-adoption.md).
New code follows ZSORG (§16).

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
| Operator CLI | `server/src/cli/` | commands call service methods (SERV-8) |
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

## Project-specific rules

<Only what ZSORG doesn't say. Link to the rule file for details.>

- <rule> — see `.agents/rules/<file>.mdc`

## Deviations from ZSORG

<Intentional, permanent differences, each with its reason. Temporary ones belong
in docs/zsorg-adoption.md instead.>

- <rule ID>: <what this project does instead> — <why>

## More

- Architecture: `docs/architecture/`
- Operations: `docs/operations/`
- Glossary: [docs/glossary.md](docs/glossary.md)
