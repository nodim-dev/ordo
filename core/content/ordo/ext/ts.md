# Ordo extension: `ts` (TypeScript server)

**Version 0.2 (draft), for Ordo 0.2** · Kind: server language · Requires: Ordo core

Binds the core server rules to a TypeScript server. The TypeScript rules that apply
everywhere (stack, tooling, idioms) are in core §9 and apply here too. This
extension only adds what is specific to the server.

---

## Runtime and HTTP

**TS-1. Runtime:** Bun (STACK-3), or an edge runtime such as Cloudflare Workers. The
toolchain is Bun either way. Workers projects add Wrangler, run through
`bun run`. _Checked by: review._

**TS-2. HTTP: Hono.** Handlers take and return the web-standard `Request` and
`Response` (SERVER-2). _Checked by: review._

- `server/src/app.ts` builds the Hono app and mounts `api/<domain>` routers.
- Product libs are mounted with one delegating line each (LIB-3):
  `app.on(["GET", "POST"], "/api/auth/*", (c) => services.auth.handler(c.req.raw))`.
- No business logic in route files (LAYER-2).

> **Opinion: standards that run everywhere.** Hono is built on `Request`/`Response`,
> so handlers are plain web-standard functions (SERVER-2), and the same app runs on
> Bun, on edge runtimes such as Workers, and on any other standards-based runtime.
> You can change where it runs without rewriting the API layer. It's also small, and
> it doesn't impose a project structure of its own (ORDO-9).

## Sharing `core`

**TS-3. `core` is imported directly.** There's no code generation. Client and
server import the same `core/` modules through a path alias (`@/core/...`).
_Checked by: type._

**TS-4. Contracts are Zod schemas in `core` (CORE-3).** Request and response schemas
live in `core/src/<domain>/`. The server validates requests with them, and the
client types requests with them. A validation failure returns 400 with a stable
code and the field errors. _Checked by: type, test._

## Env, config and composition

**TS-5. Env (LAYER-3):** only `server/src/config.ts` reads env. _Checked by: lint._

- **Bun:** env (`Bun.env`) is read once at startup, and `config.ts` returns a
  typed, frozen `AppConfig`.
- **Workers:** env arrives with each event. Each entry handler (`fetch`,
  `scheduled`, `queue`) first calls `initEnv(env)`, and `config.ts` builds
  `AppConfig` from that. Never read env, or build anything from it, at module top
  level. Middleware does not call `initEnv` again.

**TS-6. Composition root (SERVER-1):** `server/src/services/index.ts` builds the
graph with a plain function or a DI container (for example Awilix). It's built
lazily on first use: once per process on Bun, and once per isolate after `initEnv`
on Workers. Handlers get it through `getServices()` inside the handler.
_Checked by: review._

## Database

**TS-7. Drizzle ORM, schema in code (SERVER-5, preferred path).**
_Checked by: lint, check._

- The schema lives in `server/src/db/schema/`, one file per table.
- Migrations are generated with `drizzle-kit generate`. Custom SQL (triggers,
  backfills) goes through `drizzle-kit generate --custom`.
- Repos (`server/src/repos/`) are the only place that builds queries. They return
  `core` entities.

> **Opinion: schema as typed code, migrations generated.** Drizzle's schema is
> plain TS, its queries read like SQL, and its generator is good enough that
> editing migrations by hand stays the exception (SERVER-5). It's also built from
> factories (`drizzle(...)`), which fits STACK-5.

## Tests

**TS-8. Server tests use Vitest (STACK-4):** _Checked by: review._

- **Services:** built with fakes through their factories (TEST-4).
- **Repos:** run against a real database. SQLite / D1 use an in-memory SQLite
  (`bun:sqlite` or `better-sqlite3`). Postgres uses PGlite or a local instance.
- **API:** go through the app itself (`app.request(...)` in Hono). A request goes
  in and a response comes out, covering auth, validation, access checks and status
  codes.

## Enforcement

**TS-9. STACK-7 on the server:** the server layers in §3 get their own Biome
`overrides` (for example, `server/src/api/**` must not import `@/server/repos` or
`@/server/db`). CI fails on violations. `templates/biome.jsonc` has them.
_Checked by: lint._

## Copy

**TS-10. CLIENT-5 on a TS server:** server-originated text is rendered with
`@fluent/bundle`, using the generated accessors in `core/src/generated/` (the same
ones the client uses), so message IDs and arguments are typechecked.
_Checked by: type._

## Logging

**TS-11. Logging (§11):** a small JSON logger over `console` (Workers collect
console output as structured logs). Hono's `requestId` middleware creates and
returns the ID (LOG-2), and `AsyncLocalStorage` carries it, with the principal, to
every log entry. _Checked by: review._
