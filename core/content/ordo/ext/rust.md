# Ordo extension: `rust` (Rust server)

**Version 0.2 (draft), for Ordo 0.2** · Kind: server language · Requires: Ordo core

Binds the core server rules to Rust. The client is still TypeScript (core §9). This
extension covers the server, how contracts get from Rust to the client, and Rust
idioms for the module-shape rules.

---

## Layout

**RUST-1. A cargo workspace with one crate per layer.** _Checked by: lint._

```
server/
  Cargo.toml                # [workspace]
  rust-toolchain.toml       # pinned toolchain
  crates/
    core/                   # <app>-core: entities, pure logic, contracts (CORE-1 to CORE-4)
    config/                 # <app>-config: the only reader of env / CLI / config file (LAYER-3)
    db/                     # <app>-db: pool, embedded migrations, low-level helpers
    repos/                  # <app>-repos: repo traits + implementations
    services/               # <app>-services: services + the root (SERVER-1)
    api/                    # <app>-api: axum Router, handlers, error mapping
    lib/<name>/             # portable libs, one crate each (LIB-1)
    contracts-gen/          # dev tool: exports TS contracts for the client (RUST-6, `tools/` in §2)
  bins/
    server/                 # main.rs: config → services → api → serve
```

- The dependencies in each `Cargo.toml` follow the §3 table exactly. For example,
  `api` depends on `services` and `core`, never on `repos` or `db`.
- `services` doesn't re-export repo or DB types, so `api` can't reach them through
  it.
- Lib crates depend only on other lib crates and on external crates (LIB-1).

> **Opinion: let the compiler enforce the layers.** In Rust, a crate can only use
> what its `Cargo.toml` declares. With one crate per layer, the §3 table stops
> being a lint rule and becomes a compile error: an upward import doesn't build.
> It also keeps incremental builds fast. _Cost:_ more `Cargo.toml` files, and a
> layer change sometimes means a workspace change.

## Module shape

**RUST-2. MODULE-1 in Rust:** a struct with private fields and a `new(deps)`
constructor. It holds its dependencies and exposes capabilities as methods.
_Checked by: review._

```rust
pub struct FeaturePlansService {
    subscriptions: Arc<dyn SubscriptionRepo>,
    config: BillingConfig,
}

impl FeaturePlansService {
    pub fn new(subscriptions: Arc<dyn SubscriptionRepo>, config: BillingConfig) -> Self {
        Self { subscriptions, config }
    }
}
```

- Traits are for contracts that have more than one implementation: adapters,
  repos and fakes (TEST-4). There are no trait hierarchies for sharing behavior.
- Dependencies are `Arc<dyn Trait>` by default. Use generics only when they carry a
  type that callers would otherwise lose (MODULE-6).
- Async trait methods behind `dyn` use `async-trait` until the language supports
  that natively.

**RUST-3. MODULE-4 in Rust: follow Rust's naming conventions.** The module path is
part of the name, so the concept is spelled by **path + item** together.
_Checked by: review._

- Files and modules are `snake_case` and mirror the concept, like the TS paths do
  (`services/src/billing/feature_plans.rs`).
- Items are named by thing and role, and read well when imported by name
  (`billing::FeaturePlansService`, `user::UserRepo`, `user::User`).
- Don't repeat the module as a namespace prefix (`billing::BillingFeaturePlansService`).
  The crate already says which layer it is.
- Use `name.rs` + `name/` for modules with children, not `mod.rs`.
- Clippy's pedantic `module_name_repetitions` lint stays off, because
  `user::UserRepo` is fine.

**RUST-4. MODULE-3 in Rust: the crate root is the manifest.** `lib.rs` declares the
modules and is the only place where `pub use` shapes the crate's public API. Nested
modules don't re-export as hubs, and there are no glob re-exports (`pub use x::*`).
Internals are `pub(crate)` by default. _Checked by: review._

**RUST-5. Errors carry stable codes (SERVER-2, CLIENT-5).**
_Checked by: lint, review._

- Each lib or service crate defines its own error enums with `thiserror`.
- Every variant has a stable code (`fn code(&self) -> &'static str`) and never
  user-facing prose.
- `api` maps codes to HTTP status in one place (`IntoResponse`).
- `anyhow` is only for binaries and startup.
- `unwrap()` / `expect()` only appear in tests and for startup invariants. A panic
  is a bug.

## Contracts and domain types

**RUST-6. CORE-3 in Rust: Rust types are the source.** _Checked by: type, check._

- Wire types live in `core` and derive `serde::{Serialize, Deserialize}` and
  `specta::Type`.
- `contracts-gen` exports them, along with the error-code unions, as TS into
  `core/src/generated/` on the client side. That output is committed, and CI
  regenerates it and fails on any diff.
- Client-side Zod schemas (forms, STACK-2) are written against the generated types
  (`z.ZodType<CreateSubscriptionRequest>`), so any drift fails to compile.
- Request validation at the edge: serde deserializes into typed requests, and a
  derive validator (`garde`) checks constraints.

> **Opinion: the strongest type system is the source.** Rust's types are stricter
> than any schema language you'd add on top. Generating TS from them keeps the
> client in sync without maintaining a third definition. _Cost:_ the client only
> sees contract changes after regeneration, which is why CI checks for drift.

**RUST-7. CORE-4 in Rust:** _Checked by: review._

- **Time:** `jiff` (`Timestamp`, `civil::Date`, `Zoned`). It's modelled on
  Temporal, so types match the client one to one.
- **Money:** `rust_decimal`, or `i64` minor units.
- **IDs:** newtypes (`struct SubscriptionId(Uuid)` with `#[serde(transparent)]`).
- **Enums (CORE-2):** Rust enums with serde renames, which get exported through
  specta.

## Server

**RUST-8. HTTP: tokio + axum + tower.** _Checked by: test, review._

- A handler is: an auth extractor (the `withAuth` binding, which yields the
  principal), a validated input, access checks, service calls, then a response
  (SERVER-2, LAYER-2).
- **SERVER-1 binding:** services reach handlers as axum router state
  (`State<Arc<Services>>`). There's no global locator (`static` / `OnceLock`).
- Every server reachable over a network sets explicit limits (SECURITY-1) with
  `tower-http`: request body size, concurrent requests, request and header-read
  timeouts, and open connections.

**RUST-9. DB: SERVER-5's SQL-first path, with sqlx for SQLite and Postgres.**
_Checked by: type, check._

- Migrations are ordered SQL files in `crates/db/migrations/` (`sqlx migrate add`),
  embedded with `sqlx::migrate!()`.
- The process that owns the database applies them at startup. The migrator
  refuses a database that has migrations the binary doesn't know about, which is
  how the app refuses a newer schema.
- Queries are checked at compile time (`query!`, `query_as!`). The offline
  metadata (`.sqlx/`) is committed and refreshed with `cargo sqlx prepare`.
- Dynamic SQL (`QueryBuilder`, generic per-table code) isn't checked at compile
  time, so repo tests must run every such query against the migrated schema.
- Never edit a migration that has been applied anywhere; sqlx checks checksums.
  Fix forward.
- Repos hold the pool, implement the repo traits and map rows to `core` types.

**SQLite specifics:**

- Connection options set `journal_mode = WAL`, `synchronous = FULL` for data that
  matters, `foreign_keys = ON` and a `busy_timeout`.
- **One writer.** Writes go through a pool with a single connection, and reads
  through a separate pool. Write transactions start with `BEGIN IMMEDIATE`, so
  they take the write lock up front instead of failing halfway through.
- **Tables are `STRICT`** (SERVER-6). Calendar dates are `YYYY-MM-DD` text with a
  `CHECK`, and instants are UTC ISO-8601 text (CORE-4).
- **Back up before migrating:** `VACUUM INTO '<db>.pre-<version>.bak'` runs before
  the migrator.
- **Table rebuilds** (SQLite's way to change a column) need `foreign_keys = OFF`,
  which has no effect inside a transaction. Those migrations start with sqlx's
  `-- no-transaction` directive and manage their own transaction and
  `PRAGMA foreign_key_check`.
- **Tests:** `#[sqlx::test]` gives every test a fresh, migrated database.

> **Opinion: when there's no good generator, check queries at compile time.** Schema
> generators in Rust are weaker than Drizzle's. SQL-first migrations, plus queries
> checked against them at build time, give the same guarantee SERVER-5 is after: the
> schema and the code can't drift apart. sqlx does this for both SQLite and
> Postgres, and it's async, so it fits axum without a blocking thread pool. _Cost:_
> migrations are written by hand, so expand/contract (SERVER-5) needs more
> discipline in review.

**RUST-10. Config (LAYER-3):** the `config` crate is the only reader of env vars, CLI
arguments (`clap`) and config files. It returns a typed `AppConfig`. Secrets never
appear in logs or `Debug` output; wrap them (for example with `secrecy`).
_Checked by: lint, type._

## Tests

**RUST-11. §10 in Rust:** _Checked by: review._

- **Unit tests** go in `#[cfg(test)] mod tests` in the same file (TEST-6).
  **Integration tests** go in the crate's `tests/` folder.
- **Fakes and fixtures** live in the crate that owns the contract, behind a
  `test-support` feature, and other crates enable that feature as a
  dev-dependency. Naming: `FakeSubscriptionRepo`, `build_subscription()`.
- **DB tests** use `#[sqlx::test]`, which gives each test a fresh database, or
  in-memory SQLite.
- **API tests** call the `Router` directly with `tower::ServiceExt::oneshot`.
- **Clock and randomness** are injected through traits (`Clock`, `IdSource`)
  (TEST-5).

**RUST-12. Tooling:** _Checked by: lint._

- `rustfmt`, plus `clippy` with `-D warnings`
- `cargo test` in CI
- edition 2024, with the toolchain pinned in `rust-toolchain.toml`
- start from `templates/Cargo.toml` (workspace lints) and `templates/clippy.toml`:
  env only in the config crate (RUST-10), no `println!` outside the CLI's output
  (RUST-17), and no `unwrap()` / `expect()` outside tests (RUST-5). A crate that's
  allowed one of these says so at its root, with the rule ID.

## Libs

**RUST-13. LIB-3 in Rust:** a product lib is one `Lib::new(config)` constructor. It
exposes its routes as `fn router(&self) -> axum::Router`, which the app nests under
its base path. Adapters are traits, callbacks are `Arc<dyn Fn ...>` or small
traits, and the lib owns no app concepts (LIB-4). _Checked by: review._

## Copy

**RUST-14. CLIENT-5 in Rust:** _Checked by: test._

- Server-originated text (email, push, PDFs) is rendered with `fluent-bundle`
  from the same `core/copy/<locale>/<domain>.ftl` files the client uses. They're
  embedded at build time with `include_str!`, so the binary is self-contained.
- Message IDs are referenced through constants in one module per domain. A test
  checks every constant against the default locale: the message exists, and the
  argument names match.

## Running on customers' machines

**RUST-15. A headless server is a plain binary, no Tauri.** `bins/server` builds
without GUI dependencies. _Checked by: review._

- **CLI (SERVER-8):** `clap` subcommands. `serve` runs the server. Admin tasks
  (pairing, devices, backups, settings) are subcommands that build the same services
  as `serve` and call their methods (LAYER-2). No admin logic lives in the CLI code.
- **OS service:** it runs under systemd and launchd as a normal foreground
  process, and as a Windows service through a small adapter (`windows-service`).
  Logs go to stdout/stderr or the OS log, never only to a file next to the binary.
- **Data folder:** one per installation, from the platform's conventions
  (`directories`), overridable with a CLI flag. The config crate (RUST-10) reads the
  config file from there.
- **Self-update** (if offered) only installs signed builds (LAN-11).

**RUST-16. `lan` in Rust.** _Checked by: test, review._

- **TLS:** `rustls`, with the self-signed certificate generated by `rcgen`
  (LAN-4).
- **`crates/lib/lan-pairing/`:** one lib crate with both halves (LIB-5): pairing
  (`spake2`), request signing and verification (`hmac`, `sha2`, constant-time
  compare with `subtle`), the nonce cache, and a `rustls` certificate verifier
  that pins a fingerprint for clients. Servers and native clients (a Tauri client
  app, a CLI) use the same crate, so both sides can't drift.
- **Admin API:** a separate `admin-api` crate with its own `Router`. It depends on
  `services` like `api` does.
- **Listeners:** the LAN listener serves `api` over TLS on the configured address.
  Browser admin (LAN-10) adds a second listener bound to `127.0.0.1` / `::1` that
  serves `admin-api` and the admin SPA's build output, behind `Host` and `Origin`
  check layers. A Tauri server app has no admin listener; it reaches `admin-api`
  in-process (TAURI-8).
- Signature checks are a `tower` layer on the LAN router, so a handler can't
  forget them. The layer puts the verified device into request extensions for the
  auth extractor (RUST-8).

## Logging

**RUST-17. Logging (§11):** `tracing` with a JSON `tracing-subscriber` in
production. `tower-http`'s request-ID layers create and return the ID (LOG-2), and a
span per request carries it, with the principal's ID added by the auth extractor.
Never `println!` outside the CLI's own output. _Checked by: lint, review._
