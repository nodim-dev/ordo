# Release checklist

Followed for every production release (REPO-5). An agent may prepare the
release, but deploying and applying migrations need the operator's explicit approval
for each run (AGENT-6).

Artifact: <name> · Version: <x.y.z> · Date: <YYYY-MM-DD> · Operator: <name>

## Prepare

- [ ] The version is bumped in its one place (REPO-3): <file>
- [ ] Major, minor or patch matches what changed. Major means users or operators
      have to act.
- [ ] `CHANGELOG.md`: `Unreleased` is moved to the new version, and reads well for
      users and operators (REPO-4).
- [ ] The full check passes on the release commit: format, lint, types, tests.
- [ ] The vulnerability audit is clean (`bun audit`, and `cargo audit` for a Rust
      server), or each finding is fixed or written down with why it can wait
      (REPO-1).

## Data and config

- [ ] Migrations in this release are listed and reviewed:
  - [ ] each one is expand or contract (SERVER-5), and contract steps only remove
    what
        no deployed version still uses
  - [ ] the slow or locking ones are known, with an estimate
- [ ] Config and env changes are listed and already set in the target
      environment (LAYER-3).
- [ ] A backup of production data is taken, or confirmed recent: <where>
- [ ] Rollback plan: <how to go back, and what happens to data written in between>

## Release

- [ ] Migrations applied (operator approval): <command>
- [ ] Deployed (operator approval): <command>
- [ ] Smoke check of the main flows: <list>
- [ ] Logs show no new errors (§11).
- [ ] Tagged: `v<x.y.z>` (or `<artifact>@<x.y.z>`).

## Desktop and self-hosted artifacts (`tauri`, `lan`)

- [ ] Builds are signed, and the updater manifest points to them (TAURI-11, LAN-11).
- [ ] The protocol version (`proto`) changed only if needed, and servers still
      accept the previous one (LAN-7).
- [ ] Published to the update channel: <channel>
