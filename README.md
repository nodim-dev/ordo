# Ordo

**Zsolt’s Grimoire of Coding.** An opinionated layout and rule set for apps with a
web UI, written to be followed by people and by AI agents. The client side is
TypeScript and React; extensions bind the rules to a server language or platform.

Read it at **[ordo.nodim.hu](https://ordo.nodim.hu)**.

## What's here

| Path                             | What                                                                 |
| -------------------------------- | -------------------------------------------------------------------- |
| `core/content/ordo/ORDO.md`      | the core rules, each with an ID like `LAYER-1`                       |
| `core/content/ordo/ext/`         | extensions: `ts`, `rust` (servers), `tauri`, `lan`, `riposte`        |
| `core/content/ordo/templates/`   | starter files: `AGENTS.md`, agent rule files, lint config and checks |
| `core/content/ordo/bootstrap/`   | an agent skill that sets Ordo up in a repository                     |
| `client/`, `core/src/`, `tools/` | the site, built from the same Markdown the agents read               |

## Use it in a project

Tell your agent, in the target repository:

> Bootstrap Ordo in this repository. Ordo is at
> `<path to this repository>/core/content/ordo`. Follow `bootstrap/SKILL.md` there.

Or just: "Bootstrap Ordo from https://ordo.nodim.hu in this repository." It works
for new projects and existing codebases. See
[`templates/README.md`](core/content/ordo/templates/README.md) for doing it by hand.

## Develop the site

Needs [Bun](https://bun.sh).

```sh
bun install
bun run dev      # http://localhost:9301
bun run check    # lint, types, content check, tests
```

Deploying (`bun run deploy`, to a Cloudflare Worker) follows
[`docs/operations/release.md`](docs/operations/release.md). Agents start at
[`AGENTS.md`](AGENTS.md); changes are in [`CHANGELOG.md`](CHANGELOG.md).

## License

[MIT](LICENSE). Projects that vendor Ordo keep the notice at the top of `ORDO.md`.
The templates are under [MIT-0](LICENSE-TEMPLATES): copy them without attribution.
