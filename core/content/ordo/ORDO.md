# Ordo: Zsolt’s Grimoire of Coding

**Version 0.2 (draft)** · © 2026 Zsolt Nagy ·
[MIT License](https://github.com/nodim-dev/ordo/blob/main/LICENSE)

An opinionated layout and rule set for apps with a web-technology UI (browser, or
a desktop/mobile webview), usually with a server in any language. Projects
without a server, such as client-only apps and content sites, are covered too
(see "Project shapes" in §2).

The client side is fixed: TypeScript, React and the stack in §9. The server side is
language-agnostic, and **extensions** bind the core rules to a specific language or
platform.

**How to use this document**

- **With an agent:** ask it to follow [`bootstrap/SKILL.md`](bootstrap/SKILL.md)
  in the target repository. It works for new projects and existing codebases.
- **New project:** start from [`templates/`](templates/README.md): an `AGENTS.md`
  skeleton, starter rule files, a release checklist and other skeletons. Use the
  project's real names, not the placeholders used here.
- **Existing project:** follow [Adopting Ordo in an existing codebase](#16-adopting-ordo-in-an-existing-codebase).
- **Agents:** every rule has an ID (`LAYER-1`, `SERVER-3`, …). In core, the
  prefix names the section (`LAYER`, `CORE`, `LIB`, `SERVER`, `CLIENT`,
  `MODULE`, `STACK`, `TEST`, `LOG`, `SECURITY`, `REPO`, `AGENT`), and the
  principles in §1 are Ordo's own (`ORDO-1`, `ORDO-2`, …). For an extension, the
  prefix is the extension's name in uppercase (`ts` → `TS-4`, `rust` →
  `RUST-12`). A rule file may say "follows Ordo LAYER-1 to LAYER-4" and only
  list the project-specific parts.

Rules use **must** for hard boundaries. Everything else is a default you can break
when you have a reason, and you write that reason down.

**Checked by.** Every rule ends its first paragraph with how a project checks it:

| Check    | A violation…                                                                                           |
| -------- | ------------------------------------------------------------------------------------------------------ |
| `lint`   | fails the linter or the build (Biome, clippy, crate dependencies)                                      |
| `type`   | fails the type checker                                                                                 |
| `check`  | fails a check script or a drift check in CI                                                            |
| `test`   | fails the tests that §10 asks for                                                                      |
| `review` | is in the part no tool catches: the agent checks it before finishing, and the reviewer checks it again |

- A rule with only automatic checks is fully covered. A rule that also lists
  `review` is covered in part, and the rest is checked by hand.
- The checks describe a project set up from [`templates/`](templates/README.md),
  which holds the lint config and check scripts. Until a project gets there (§16,
  step 6), treat every rule as `review`.
- Nothing catches the `review` part for you. Before you finish a task, go
  through the rules that list `review` for the layers you touched (AGENT-7).

> **Opinion** callouts explain why Ordo makes a choice where reasonable projects
> differ, and what the choice costs. Read them before you break the rule.

**Extensions**

| Extension                   | Kind            | Requires                         | Covers                                                                  |
| --------------------------- | --------------- | -------------------------------- | ----------------------------------------------------------------------- |
| [`ts`](ext/ts.md)           | server language | —                                | TypeScript servers: Hono, runtimes, direct `core` sharing               |
| [`rust`](ext/rust.md)       | server language | —                                | Rust servers: crates per layer, traits, contract generation             |
| [`tauri`](ext/tauri.md)     | platform        | `rust`                           | Tauri 2 desktop apps: client, server and standalone apps                |
| [`lan`](ext/lan.md)         | capability      | —                                | servers on a local network: pinned TLS, pairing, signed requests, admin |
| [`riposte`](ext/riposte.md) | library         | client; `ts` for the server half | the Riposte API client and server helpers                               |

- A project declares what it follows in `AGENTS.md`, as one token with no
  spaces: `ordo@<major.minor>`, then `+<extension>` for each extension, in
  alphabetical order. For example `ordo@0.2+riposte+ts` or
  `ordo@0.2+lan+rust+tauri`. Agents load exactly those files. Extensions share
  core's version, so the one version covers them all.
- An extension's name is its file name (`ext/rust.md` is `rust`): one lowercase
  word, letters only, and not one of core's prefixes. Its rules use the name in
  uppercase as their prefix (`RUST-1`).
- An extension **binds** core rules to idioms ("MODULE-1 in Rust: …") and may add
  rules with its own prefix (`TS-1`, `RUST-1`, `TAURI-1`). It may tighten a core rule,
  but never contradicts one. If an extension needs to contradict core, core is wrong
  or too specific, and core gets fixed.
- An extension lists what it requires. Opinion callouts work the same way as here.
- When an extension grows a sub-topic large enough to stand alone (for example
  a client library), that sub-topic becomes its own extension.
- **Clients are online.** Ordo 0.2 doesn't cover offline use: no local copy of
  server data, no outgoing queue, no conflict handling. Every write goes to the
  server when the user makes it, and fails visibly when the server can't be
  reached.

---

## 1. Principles

1. **Dependencies point inward.** Edges (UI, HTTP, vendors) depend on the domain.
   The domain never depends on them.
2. **Each concept lives in one place.** A shape, rule or name is defined once and
   imported everywhere else. You don't keep parallel copies "for this caller".
3. **Keep edges thin.** Transport handlers, routes and views translate and delegate.
   They don't decide anything.
4. **Wire things in one place.** Env, secrets, vendor choice and object graphs are put
   together in the server's composition root, and in one wiring module per lib on
   the client. Env is server-only and secret by default. Only the server config
   module reads it.
5. **Portable code really is portable.** Anything in a `lib/` could be published as a
   package tomorrow.
6. **Use fewer files until a second need appears.** Extract when a second caller or
   second provider shows up, not before.
7. **The server is the authority.** The client checks things only to give a better
   UX. Authorization and invariants are enforced on the server and in the DB.
8. **Show the structure in the file tree.** Someone (human or agent) should be able
   to guess where something lives before searching for it.
9. **SPA + API, no meta-framework.** The UI is a single-page app talking to the
   server over a plain API. As it grows, split it with lazily loaded routes and
   components, not server rendering.

> **Opinion (ORDO-6): an unexported helper is a contained helper.** Splitting
> code into more files doesn't prevent merge conflicts; it spreads them out, and it
> adds exports you then have to trace. A helper that stays unexported in the one
> file that uses it visibly has no other callers. If it breaks, you know the damage
> stays in that file. _Cost:_ files get longer. Split when a second caller appears,
> or when a file holds clearly separate concepts (MODULE-9). Generic utilities are
> the exception: one caller means inline (MODULE-10).

> **Opinion (ORDO-9): SPAs are fine, and they're fast.** Meta-frameworks like
> Next.js add a lot of weight and moving parts. They blur the line between server
> and client (`"use client"` boundaries, confusing errors when you forget one).
> Server functions also push you away from a proper REST API that other clients,
> agents and tests can use. A lazily split SPA has a much smaller bundle, a simpler
> mental model, and keeps the client/server boundary (§3) explicit. _Cost:_ no
> server rendering. SEO-critical pages (marketing, docs) live in a separate static
> site.

---

## 2. Layout

```
.agents/                    # agent-facing rules, skills, scripts (tool-neutral)
  rules/                    #   one concern per file; other tools refer to it (AGENT-2)
  skills/
docs/                       # human-facing docs, also good for agents to ingest
  architecture/             #   layering, data flow, integrations
  operations/               #   deploy, migrations, runbooks
  ...
client/                     # code that runs in the user agent
  src/
    views/                  # pages + routing, mirroring the route hierarchy
      index.tsx             #   the root view (Home)
      settings/
        index.tsx
        billing.tsx
    components/             # domain UI, grouped by domain
      auth/
        sign-in/
          form.tsx          #   export function AuthSignInForm
    state/                  # reactive state + data fetching, grouped by domain
      user/
        index.ts            #   stores + useX hooks
        dialog.ts           #   UI-only state (dialog open, selection, …)
    ui/                     # generic, domain-free components (shadcn, wrappers)
    lib/                    # self-contained client-only modules (see lib rules)
    app.tsx                 # app entry: providers + router
    config.ts               # public config values (never env)
    <lib-name>.ts           # one wiring module per lib (auth.ts, api.ts, …)
  ...                       # client build tooling and config
core/                       # code and contracts shared by client and server
  src/
    <domain>/
      entity.ts             #   entities, enums (as const + union), schemas
      <logic>.ts            #   pure domain logic named after what it does
    lib/                    #   libs with both a client and a server half
  copy/                     # user-facing text as data files, not code (CLIENT-5)
    <locale>/
      <domain>.ftl
  content/                  # optional: documents as Markdown (CORE-7)
    <collection>/
      <slug>.md
  ...                       # core build tooling (contract and copy codegen)
server/                     # code that runs on the server
  src/
    api/                    # transport (HTTP/WS/RPC): routes + handlers, grouped by domain
    services/               # application logic + integrations, grouped by domain
      <domain>/
        index.ts            #   export function create<Domain>Service(deps)
      index.ts              #   composition root: builds the service graph
    repos/                  # data access per aggregate, returns core entities
    db/                     # schema, migrations, connection, low-level DB helpers
    lib/                    # self-contained server-only modules
    config.ts               # the only reader of env, returns typed AppConfig
    cli/                    # operator CLI: one file per command (SERVER-8)
    main.ts / worker.ts     # process entry points (fetch, queue, cron, …)
  ...                       # server build tooling and config
tools/                      # dev tools: codegen, checks, scaffolding (no product data)
AGENTS.md                   # agent entry point (CLAUDE.md imports it, AGENT-2)
README.md                   # human entry point
```

Notes:

- The server tree is shown with TypeScript file names. Each server language
  extension maps it to its own idiom; the Rust extension, for example, uses a cargo
  workspace with one crate per layer.
- `client/`, `core/` and `server/` can be workspace packages or just top-level
  `src/` folders in a single package. The boundaries matter more than the packaging.
- Folder names are part of the convention: `views`, `components`, `state`, `ui`,
  `lib`, `api`, `services`, `repos`, `db`. Don't rename them per project. These
  names don't depend on any framework, because Ordo avoids meta-frameworks that
  dictate a folder structure (ORDO-9). Every Ordo project looks the same.
- **Project shapes.** A full-stack project has `client/`, `core/` and `server/`.
  A project can also leave out `server/`:
  - **Client-only:** an app with no server of its own, or one that only uses
    third-party APIs. There's no env at all, only public config (LAYER-3), and
    nothing is secret. The client is the authority over nothing but the user's own
    local data (ORDO-7). `core/` still holds the domain, contracts and logic.
  - **Content site:** a client-only project whose main job is to present
    documents from `core/content/` (CORE-7), for example documentation. Pages may be
    pre-rendered **at build time** for search engines. That isn't server rendering
    (ORDO-9), because no server runs when someone visits.
  - _Caveat for content sites:_ static site generators give you search,
    pre-rendering, navigation and themes for free, but they bring their own folder
    conventions. Following Ordo means building those yourself, on top of a `core`
    that parses the content. That's worth it when the content has structure the code
    should understand (IDs, references, rules), or when the site should look and
    work like your other projects. When it doesn't, use a generator and apply only
    what fits: the toolchain (STACK-3, STACK-7), module shape (§8), tests (§10),
    repository practices (§13) and agent docs (§15).
- **More than one UI.** A product with several apps (a customer app and an admin
  app, or a client and a server desktop app) gets one client tree per app:
  `client/<app>/src/…`, each with the layout above. Code used by more than one app
  goes to `client/shared/src/` (`components`, `state`, `ui`, `lib`, but no `views`
  and no `app.tsx`). Apps import `shared`, never each other. All apps use the same
  `core` and talk to the server only through its API.
- Domain folder names (`user`, `billing`, `subscription`) are **the same in every
  layer**. `client/src/state/billing`, `core/src/billing`,
  `server/src/services/billing` all refer to the same concept.

> **Opinion: layers first, not features first.** Ordo is designed around data
> flow. Each layer is a place where data rests or changes shape: entity, DB row,
> repo, service, API, client state, component, view.
>
> - **Building:** with the layers as top-level folders, a new feature is a walk
>   through every stop. You can't forget to design the model or the access check,
>   because each one has a folder you visit.
> - **Maintaining:** a bug in one layer is often a bug in the whole layer, such as a
>   missing ownership check or a wrong cache update. Looking at the layer finds and
>   fixes every instance, not just the one that was reported.
>
> _Cost:_ one feature is spread across several folders. Identical domain folder
> names in every layer keep that easy to navigate.

---

## 3. Layers and dependency direction

The diagram gives an overview. The table is the rule. Arrows mean "may import".

```
client                                server
views                                 entry points (main.ts, worker.ts)
  ↓                                     ↓
components ──→ ui                     api
  ↓       ↘                             ↓
state ──→ wiring (<lib>.ts,           services ←── services/index.ts (root)
           config.ts)                   ↓                ↓
                                      repos ──→ db     config.ts ←── env

          core and lib sit below all of these (see the table for who may use them)
```

| Layer                                   | May import                                             | Must not import                    |
| --------------------------------------- | ------------------------------------------------------ | ---------------------------------- |
| `lib/*`                                 | packages, utility libs                                 | any app code, other product libs   |
| `core`                                  | packages, utility libs                                 | `client`, `server`, product libs   |
| `client/ui`                             | packages, `lib`, other `ui`                            | `core` and all other client layers |
| client wiring (`<lib>.ts`, `config.ts`) | `lib`, `core`                                          | `state`, `components`, `views`     |
| `client/state`                          | wiring, `core`, `lib`                                  | `components`, `views`, `ui`        |
| `client/components`                     | `state`, wiring, `ui`, `core`, `lib`, other components | `views`                            |
| `client/views`                          | all client layers                                      | —                                  |
| `client/shared/<layer>` (several apps)  | as the same layer in an app                            | any `client/<app>`                 |
| `client/<app>` (several apps)           | its own layers, `client/shared`                        | other apps                         |
| `server/config.ts`                      | env, `core`, `lib`                                     | all other server layers            |
| `server/db`                             | packages, `lib`                                        | `repos`, `services`, `api`         |
| `server/repos`                          | `db`, `core`, `lib`                                    | `services`, `api`                  |
| `server/services/<domain>`              | other services, `repos`, `core`, `lib`, `config` types | `api`, env                         |
| `server/services/index.ts` (root)       | `config`, `db`, `repos`, services, `lib`               | `api`                              |
| `server/api`                            | the services accessor, `core`, `lib`                   | `repos`, `db`, `config`            |
| server entry points (incl. `cli/`)      | `api`, the root, `config`                              | —                                  |
| `tools/`                                | packages, `core`, `lib`                                | `client`, `server`                 |

**LAYER-1.** Imports **must** follow the table. If you need an upward import, the
code is in the wrong layer. Move it down (usually into `core` or `lib`).
_Checked by: lint._

**LAYER-2. Edges are thin.** A handler authenticates, validates, checks access,
calls services and maps the result to a response. _Checked by: review._

- It may call more than one service. You don't need a wrapper service whose only
  job is to glue two others together.
- It holds no business rules. If the sequence needs a transaction or has rules of
  its own, or if a second entry point needs it (queue, cron, agent tool, CLI), make
  it a service method.

A view reads params, composes components and handles navigation.

**LAYER-3. Env is server-only and secret by default.** Only `server/src/config.ts`
reads env. It returns a typed `AppConfig`, and everything else gets a narrow slice
injected (in TS, `Pick<AppConfig, "stripeKey">`). _Checked by: lint._

The client never reads env. It gets **public config**: non-secret values such as
the base URL, analytics IDs and feature flags. These come from a committed file per
environment, injected at build time through `client/src/config.ts`, or are served
at runtime by an API endpoint. Avoid bundler env prefixes (`VITE_*`,
`NEXT_PUBLIC_*`). They read the same `.env` files as the secrets, so a typo can ship
a secret. Assume everything in the client bundle is public.

**LAYER-4.** Services never import `api`. When a lib needs product behavior (the
current user, what to do after a webhook), the service that builds the lib passes in
callbacks that call other services. _Checked by: lint._

---

## 4. `core/`: the shared domain

**CORE-1.** `core` is pure: no I/O, no env, no framework, no clock reads hidden in
helpers (pass `now` in). It runs the same on client and server.
_Checked by: lint, review._

**CORE-2.** Entities and enums live in `core/<domain>/entity.*`. An enum is defined
once and gives you both the runtime list of values and the type (in TS, an
`as const` array plus a derived union, never an `enum`; see STACK-5).
_Checked by: review._

**CORE-3. One source of truth per contract.** Wire contracts (request and response
shapes, error codes) are defined once, and every other side uses that definition
or code generated from it. Don't restate the same shape by hand on the other side.
_Checked by: type, check._

- With a TS server, contracts are Zod schemas in `core`, imported directly by both
  sides.
- With a server in another language, the server language extension picks the
  direction. Either the server types are the source and TS is generated from them
  (the Rust extension does this), or a schema (JSON Schema, OpenAPI, protobuf) is
  the source and both sides are generated.
- Generated code is never edited by hand, and is either committed or rebuilt in CI.

**CORE-4.** Domain values get real types. Convert at the edges only.
_Checked by: review._

- **Time:** instants, calendar dates and zoned date-times are separate types
  (Temporal, or the server language's equivalent). Store points in time as
  instants. Do calendar arithmetic (add a month, find the billing day) only on
  calendar types, never on timestamps.
- **Money:** integer minor units or a decimal type.
- **IDs:** branded or nominal types where the language allows it.

**CORE-5.** Logic needed by both sides (defaults, calculations, status derivation)
goes in `core`. Logic needed by one side still goes in `core` if it is pure domain
logic. That keeps it testable and keeps services thin. _Checked by: review._

**CORE-6. Shared logic across languages.** When the server
isn't TS, `core/` on the client side holds TS domain logic and the generated
contracts, and the server has its own core layer. _Checked by: review._

For logic that has to run on
both sides, pick one option per function and record the choice:

- write it twice, with shared test vectors (input/expected-output files that both
  test suites run), or
- keep it on the server only, behind an API.

**CORE-7. Documents are content, in `core/content/`** (optional). Content is
long-form text that a user reads as a page: documentation, help articles, legal
terms, release notes. _Checked by: check, review._

|                | Copy (CLIENT-5)                        | Content (CORE-7)                               |
| -------------- | -------------------------------------- | ---------------------------------------------- |
| What it is     | text that fills a slot in the UI       | the page itself                                |
| Referenced by  | a message ID, from code                | a path or slug; code only lists and renders it |
| Size and shape | short, with arguments and plurals      | long, with headings, lists, links, images      |
| Format         | Fluent, one file per domain and locale | Markdown, one file per document                |

If code names a specific piece of text, it's copy. If a person edits it as a
document, and code only finds and renders it, it's content. The headings and
buttons of the app around a content page are still copy.

- **Layout:** `core/content/<collection>/<slug>.md`. Translated content adds the
  locale: `core/content/<locale>/<collection>/<slug>.md`.
- **Plain Markdown** (CommonMark with GitHub extensions). No components or
  framework syntax inside, so a document renders anywhere (GitHub, any renderer,
  an agent reading the raw file). Metadata goes in frontmatter, validated by a
  schema in `core`.
- **`core` parses it** (CORE-1): text in, structured data out. The client build, or
  the server at runtime, loads content through that parser. Components never
  fetch raw files on their own.
- **Links are checked at build time.** A link to a document, heading or ID that
  doesn't exist fails the build.
- Content is edited in the repository and reviewed like code. If people outside
  the team need to edit it, that's a CMS decision, outside Ordo.

---

## 5. `lib/`: portable modules

**LIB-1.** A lib **must** import only packages and other libs, never app code.
Treat it as a separate package with its own README. _Checked by: lint._

**LIB-2.** _Checked by: review._ There are two kinds of lib:

- **Utility libs**: small building blocks (`ndjson`, `intl`). Any lib may import
  them.
- **Product libs**: app-facing systems with a contract (an API client, a payments
  integration, an AI agent). A product lib may depend on another product lib only when it is
  really built on it, such as a plugin for it, and then only through its public
  contract. It never reaches into another product lib for a small helper or type.
  If it needs one, that part belongs in its own utility lib, so extract it.

> **Opinion: extract instead of reaching in.** Importing a small helper from a much
> larger product lib couples the two at a point neither one designed as an
> interface. It usually means part of the big lib has outgrown it and should become
> a utility lib that both can use. _Cost:_ more, smaller libs.

**LIB-3.** A product lib has **one sealed factory with a plain config**. It's shown
here in TS; server language extensions give the equivalent. _Checked by: review._

```ts
createX({
  // values:     secrets, URLs, basePath
  // adapters:   interfaces the app (or a bundled impl) fulfils, e.g. database
  // resolvers:  getUserId(request), resolveContext(...)
  // extension:  callbacks: { onX }, plugins: [...]
}) → { handler(request), ...capabilities }
```

- The lib owns its HTTP routes through `handler(request)`. The app's router only
  delegates to it.
- Vendors sit behind an adapter interface when more than one vendor is plausible.
  Bundled implementations go in a subfolder (`<lib>/adapters/`, `<lib>/drizzle-adapter/`).
- The lib ships a client half if it needs one (`<lib>/client/`), mirroring the
  server half. The app adds UI and user-facing text.
- Small defaults owned by the lib are fine. Vendor and environment values (keys,
  model IDs, limits) are always passed in.
- The lib's README documents its endpoints. Mounting a lib adds a line to the app's
  list of mounted libs (in `AGENTS.md` or next to the router).

> **Opinion: the lib owns its routes.** You have to document endpoints either way.
> Letting the lib own its routes removes the plumbing that would map each one to
> the app's router, and it keeps the lib and its endpoints versioned together.
> These are mostly internal endpoints that only the lib's own client calls, so the
> app rarely cares what they look like. If it does, a configurable `basePath` or
> path option covers it. _Cost:_ the app's router file doesn't list every endpoint,
> which is why the mounted libs are listed.

**LIB-4.** Libs never contain product concepts: no tenant IDs, product copy, routes
or pricing rules. If one creeps in, it should be a callback or a config value.
_Checked by: review._

**LIB-5.** _Checked by: lint._ Location:

- `client/src/lib/`: only runs in the browser
- `server/src/lib/`: only runs on the server
- `core/src/lib/`: has halves for both runtimes, split by subpath
  (`<lib>/server.ts`, `<lib>/client/`). Each side imports only its own half.

---

## 6. `server/`

**SERVER-1. Composition root.** `services/index.ts` builds the service graph once
per process or isolate (DI container or plain function) from `config`, `db` and
`repos`. _Checked by: review._

- Integrations are services too. `services/<concern>/` builds its lib once with
  `createX(...)` and passes in callbacks that call other injected services.
- Nothing is built at import time.
- **Locate at the edges, inject inside.** Only edges (API handlers, queue and cron
  entry points) call the accessor (`getServices()`), inside the handler, and never
  destructure it at module top level. Services, repos and libs never call it. They
  get every dependency through their factory, so their dependencies stay visible
  and fakeable (TEST-4).
- Tests set up the root with fakes, using the same accessor.

> **Opinion: a locator only at the edge.** Passing services into every handler
> factory is plumbing without much payoff, because handlers are thin (LAYER-2) and
> tested from request to response anyway. A service locator deeper inside hides
> dependencies, and hidden dependencies are what make code hard to test and
> refactor. Allowing the locator at the edges only gets the convenience without
> that cost. _Cost:_ a handler's dependencies are visible only by reading it.

**SERVER-2. API handlers** follow one contract, used for every endpoint. **The
transport's own standard is the source of truth.** It's described here for HTTP;
other transports (WebSocket, IPC, RPC) follow their own standard, with the same
steps and the same stable error codes. _Checked by: test, review._

1. `withAuth` (or equivalent) resolves the principal from the request.
2. Validate input against the `core` schema and return a 4xx on failure.
3. Check that the principal may access the target resource, using dedicated
   checker functions (`checkUserHasXAccess`). If they can't, respond as if the
   resource doesn't exist (404), so IDs can't be probed. Use 403 only when the
   caller already knows the resource exists, for example it's listed to them but
   read-only.
4. Call services (LAYER-2) and return the resource. **The HTTP status is the source
   of truth.** Don't wrap responses in a `{ success: boolean }` envelope. Error
   bodies carry a stable **code** plus a developer message.

> **Opinion: use the standard.** `Request`/`Response` and HTTP status codes are
> the web standard, and clients, proxies, caches, logs and monitoring already
> understand them. An envelope is a second protocol on top of the first. You have
> to maintain it, document it and keep it in sync, and it pulls attention away from
> the domain. Other transports follow their own standard (WebSocket close codes,
> JSON-RPC error objects) rather than a shared custom envelope. _Cost:_ each
> transport maps errors on its own, through the same stable codes.

**SERVER-3. Services** hold application logic: orchestration, cross-entity rules,
transactions, side effects (email, queues). Each one is built by a constructor
function (MODULE-1) that takes repos, other services and a config slice as its
dependencies. _Checked by: review._

**SERVER-4. Repos** are per aggregate and return `core` entities, not raw rows.
Query building, joins and mapping stay inside. Encryption and hashing of fields
happens at this layer or below it, never in services. _Checked by: review._

**SERVER-5. DB.** The schema has **one source of truth**.
_Checked by: check, review._

- **Preferred: schema in code.** Migrations are generated from the schema by the
  tool, and bespoke SQL goes through the tool's "custom migration" command.
- **Allowed where the language has no good generator: SQL first.** Ordered SQL
  migrations are the source of truth. Every query is checked against them, either
  at build time or by repo tests that run every query against the migrated
  schema. The language extension says which applies.

For generated migrations:

- Editing the generated SQL is fine when the tool got it wrong, for example a
  rename it turned into drop + add. Call out the edit for review.
- Never edit the tool's metadata (journal, snapshots). That's how the tool keeps
  track of what it has generated.
- Applying migrations and deploying are operator steps (AGENT-6).

> **Opinion: generate first, edit by exception.** A generator keeps schema and
> migrations in sync and catches the changes you forgot. Editing its output by hand
> now and then is normal. If you're doing it all the time, the generator is the
> problem, not the rule.

**Expand, then contract.** Migrating and deploying are separate steps, so for a
while old code runs against the new schema, or new code against the old one.
Every migration must work with both the deployed code and the new code:

1. Expand: add new columns and tables, nullable or with defaults.
2. Deploy the code that uses them.
3. Contract: drop or tighten the old ones in a later release.

A rename becomes add, backfill and drop, spread across releases.

**SERVER-6. Invariants go in the DB** when the DB can express them (unique, FK,
check, triggers), and are also documented in `AGENTS.md`. Service checks are there
for good error messages. They don't replace the DB guarantees.
_Checked by: test, review._

- Most databases treat two `NULL`s as different in a `UNIQUE` constraint, so a
  constraint over a nullable column still lets duplicates in. Use partial unique
  indexes (`... WHERE column IS NULL` / `IS NOT NULL`) or a non-null natural key
  instead.
- Use the database's strict typing where it has it (SQLite `STRICT` tables), and
  `CHECK` constraints for enums and date formats.

> **Opinion: data at rest guards its own shape.** Data outlives the code that writes
> it, and more than one writer touches it over time: services, queues, scripts,
> migrations, manual fixes. The DB is the only place all of them pass through.
> Serverless databases such as Cloudflare D1 also have no interactive transactions.
> Batches are atomic, but they can't branch on what an earlier statement read. So
> the application can't keep a multi-step invariant safe on its own, and a trigger
> can. _Cost:_ some logic lives in SQL, and moving to another database means
> porting it. That's a rare, expensive project anyway.

**SERVER-7. Background work** (queues, cron) has its own entry point that
initializes env and services the same way the request entry point does. Delivery is
at least once, so every handler **must be idempotent**, using dedupe keys, upserts
or a processed-message log. Each delivery is explicitly acked or retried exactly
once. Errors are never swallowed. _Checked by: test, review._

**SERVER-8. Operator commands are a server entry point.** Commands that act on
product data (delete a user, purge test data, sync a catalog, decrypt a field for
support) live in `server/src/cli/`, one file per command. _Checked by: review._

- The CLI's entry point builds the **same services** through the same root
  (SERVER-1). Only the adapters may differ, for example a DB driver that reaches a
  remote database from an operator's machine.
- **Commands are thin edges (LAYER-2):** parse arguments, confirm, call a service
  method, print the result. The rules (what deleting a user removes) are service
  methods, so an API endpoint or a queue job can reuse them.
- Destructive commands support a dry run, run one first, and name the target
  environment before they change anything (AGENT-6).
- **Dev tools are not operator commands.** Code generation, drift checks and
  scaffolding only touch files in the repository. They live in `tools/` and
  import only `core` and `lib` (§3).

---

## 7. `client/`

**CLIENT-1. Views** mirror the route tree. Redirects, guards and layouts belong to
the router and views. Guards only improve UX; the API still enforces access.
_Checked by: review._

**CLIENT-2. Components** are grouped by domain and named by the path-mirrored naming
rule (MODULE-4): `components/subscription/drawer/header.tsx` →
`SubscriptionDrawerHeader`. _Checked by: check._

**CLIENT-3. `ui/`** contains generic primitives with no domain imports. If a
primitive needs domain knowledge, wrap it in `components/`. _Checked by: lint._

**CLIENT-4. State is grouped by domain.** _Checked by: review._

- Server data goes through **one** fetch/cache layer (fetchers + mutators with
  explicit cache updates, either optimistic or confirmed). Don't add a parallel
  ad-hoc cache.
- UI state (dialog open, selection) lives in small dedicated stores
  (`state/<domain>/dialog.ts`).
- Stores have a recognisable prefix (`$user`), and components reach them through
  `useX` hooks.
- Refetching is explicit by default: on mount, after a mutation, on a user action.
  Refetching on focus, reconnect or a timer is opt-in, per fetcher, where it's
  visible in the code. Use it when stale data is a real problem (for example a
  long-lived tab showing balances).

> **Opinion: explicit over hidden behavior.** When automatic revalidation is on
> by default, requests fire that nobody wrote, and the bugs they cause are timing
> bugs: an optimistic update overwritten by a focus refetch, or a request storm when
> the connection comes back. Starting explicit keeps the data flow readable, and
> opting in is cheap. _Cost:_ you have to remember where stale data matters.

**CLIENT-5. User-facing text is data in `core/copy/`**, one file per locale and
domain (`core/copy/en/billing.ftl`), not code. _Checked by: type, check._

- **Format: Project Fluent (`.ftl`).** It has mature libraries for both TS
  (`@fluent/bundle`) and Rust (`fluent-bundle`), and handles plurals, gender and
  arguments. So every server language reads the same files.
- **Message IDs are stable codes**, prefixed with the domain
  (`billing-plan-upgraded`). Error codes map to messages by convention
  (`error-<code>`).
- **APIs and libs return codes and structured data, never prose.** The client
  maps codes to messages.
- Long-form documents are content (CORE-7), not copy.
- **Server-originated channels** (email, push, PDFs) render the same files, in
  the recipient's locale.
- **Typed access:** a build step generates TS accessors (message IDs + argument
  types) into `core/src/generated/`. Other server languages check the IDs they use
  in the same build step (for example, the Rust extension in a test).
- **Completeness is checked in CI:** every locale has every message, with the
  same arguments, and the default locale is the fallback.

**CLIENT-6.** One wiring module per lib (`client/src/auth.ts`, `client/src/api.ts`).
It creates the lib's client instance, and the rest of the app imports from there.
_Checked by: review._

---

## 8. Module shape

**MODULE-1. Constructor functions, no inheritance.** A stateful module (service,
repo, lib) is built by one constructor function that takes all its dependencies as
arguments and returns its public capabilities. _Checked by: lint, review._

- State and helpers stay private.
- No inheritance hierarchies. Shared behavior comes from composition, or from a
  contract (an interface, in the general sense) that more than one
  implementation fulfils (adapters, fakes).
- Each language binds this to its idiom: factories with closures in TS (STACK-5), a
  struct with `new(deps)` in Rust.

> **Opinion: match the ecosystem, and keep dependencies visible.** A constructor
> function that receives everything it needs makes dependencies explicit, so they
> are easy to fake (TEST-4). Inheritance hides behavior in parent classes and
> couples unrelated code. Which idiom to use follows the language's ecosystem, so
> the app doesn't have two ways to build the same kind of thing. _Cost:_ some
> languages (Java, C#) need more boilerplate to build things this way than with
> their usual class hierarchies.

**MODULE-2. Return capabilities, not wiring.** Results don't expose keys, model IDs
or bindings. A capability keeps **the same name** at every layer, and you don't add
pass-through wrappers that do nothing. _Checked by: review._

**MODULE-3. No barrel files.** Import from the module's real path. A folder's
`index.*` is that module's entry point, not a re-export hub. A published package
lists its public entry points in its manifest (`exports` in `package.json`), not in
a barrel. _Checked by: lint._

> **Opinion: clear surfaces and smaller bundles.**
>
> - A barrel puts unrelated concepts of a module into one import line, which blurs
>   what the module's API actually is. A subpath import (`@/lib/ai-agent/tools`)
>   says which part you depend on.
> - Barrels make tree-shaking harder: importing one symbol can pull in, or force
>   the bundler to evaluate, everything the barrel re-exports. Having to patch a
>   dependency only to make it tree-shake is a typical symptom.
> - Barrels also make circular imports more likely.
>
> _Cost:_ without a manifest, any internal file can be imported. Inside the app,
> review and lint rules guard that boundary instead.

**MODULE-4. Paths and names both mirror the concept.** A concept is defined by its
domain, the thing itself and its role. The path spells that out as folders, and the
exported name spells it out as `<Domain><Thing><Role>`. The layer folder
(`components`, `services`, `state`, …) adds a role prefix or suffix to the name, not
a segment. You can work out the name from the path, and the path from the name.
The examples are TS; in languages where module paths are namespaces at the call
site (Rust), the extension binds this rule to the language's conventions.
_Checked by: lint, check._

| Path                                                   | Export                                   |
| ------------------------------------------------------ | ---------------------------------------- |
| `client/src/components/auth/sign-in/form.tsx`          | `AuthSignInForm`                         |
| `client/src/components/subscription/drawer/header.tsx` | `SubscriptionDrawerHeader`               |
| `client/src/state/user/index.ts`                       | `$user`, `useUser`                       |
| `core/src/user/entity.ts`                              | `UserEntity`                             |
| `server/src/services/stripe-billing/feature-plans.ts`  | `createStripeBillingFeaturePlansService` |
| `server/src/repos/subscription.ts`                     | `createSubscriptionRepo`                 |
| `lib/ai-agent/gate.ts`                                 | `createAiAgentGate`                      |

- Use named exports only, so the name is the same at every import site.
- An `index.*` file adds no segment (`services/billing/index.ts` →
  `createBillingService`).
- Don't add words the path doesn't have, and don't drop path segments to shorten
  a name. If a name gets too long, the folder nesting is too deep.
- Unexported helpers inside a module are named locally (`isActive`, `toRow`).
- `tools/check-names.ts` checks the names that drift most: components, stores
  and hooks, and the factories of services, repos and libs (STACK-7). A file
  that deviates says so in an `ordo-ignore` comment (STACK-7):
  `// ordo-ignore MODULE-4: <reason>`.

> **Opinion: the concept comes first.** The path and the name are two spellings of
> the same thing. Because of that, a symbol only moves when its domain, thing or
> role changes. When that happens, the name is wrong anyway and has to change with
> it. Greppable, unambiguous names also mean an import list or a stack trace shows
> what each thing is without opening the file. _Cost:_ names get long in deep
> trees. That's intentional pressure to keep nesting shallow.

**MODULE-5. One definition, one file.** A tool's schema and its description, or an
endpoint's input and output, live together. Group families of handlers or tools by
domain (`<concern>/<domain>/index.ts` exports an array) and spread them at the
composition root. _Checked by: review._

**MODULE-6. Types** _Checked by: review._

- Lib contracts go in `<lib>/types.ts`. Domain types go in `core/<domain>/entity.ts`.
  Schema-derived types are inferred next to the schema, not restated.
- Config types are plain objects. Use a generic only when it carries a type from
  one place to another that callers would otherwise lose.
- Prefer one discriminated union over separately exported `Success` / `Failure`
  aliases.
- The same concept has the same field name in every layer.

**MODULE-7. Code is written in English.** This covers identifiers, comments, file
and folder names, DB schema names (tables, columns, enum values), error codes, log
messages, and agent-facing docs. The only exceptions are user-facing copy in
`core/copy/` (CLIENT-5) and content in `core/content/` (CORE-7), which are in
whatever languages the product supports. _Checked by: review._

- Official domain terms with no real English equivalent (a national ID scheme, an
  authority's name, a legal category) stay as proper nouns, written in ASCII, and
  are explained in a glossary in `docs/`.

> **Opinion: one language for code.** Code is read by people from anywhere, by
> agents, and alongside libraries, frameworks and SQL that are all in English.
> Mixing languages breaks naming consistency (MODULE-4): the same concept ends up
> with one name in the code and another in a library, or two names in two layers.
> Keeping prose for users in `copy/` also means translating the product never
> touches the code. _Cost:_ domain experts read the code in their second language,
> which is what the glossary is for.

**MODULE-8. Modules are named for what they are, not what they do.** A file or
folder name is a noun: the thing, or the role it plays (`parser`, `pricing`,
`entity`, `router`). Its exports say what it does (`core/src/invoice/parser.ts`
exports `parseInvoice`). _Checked by: check, review._

- A verb names an activity, and an activity has no edges: `parse.ts` collects
  everything that has anything to do with parsing.
- No grab-bag names: `utils`, `helpers`, `common`, `misc`. They say where code was
  put, not what it is (ORDO-8). `tools/check-names.ts` flags them. A generated
  file you keep under its generator's name (shadcn's `ui/utils.ts`) is a
  deviation: `// ordo-ignore MODULE-8: <reason>`.

**MODULE-9. A module that outgrows one concern becomes a folder.** When a file holds
several sub-concerns (a parser that also resolves links and builds previews), it
becomes a folder with the same name. _Checked by: review._

- `index.*` is the entry point and keeps the module's public exports (MODULE-3).
  Code outside the folder imports only from it.
- Each sub-concern gets its own file, named for what it is (MODULE-8):
  `parser/index.ts`, `parser/links.ts`, `parser/rules.ts`.
- Length is the signal, not the reason. Past about 300 lines, look for the
  sub-concerns. A long file with one concern stays one file.

**MODULE-10. No single-use utilities.** A generic utility (string, path, collection
or date handling that isn't about the module's concept) with one caller is written
inline where it's used. _Checked by: review._

- Before writing one, check the language, the platform and the dependencies you
  already have.
- When a second caller appears, it moves to the narrowest `lib/` that fits (§14),
  named for what it is (MODULE-8). Never to a `utils` file.
- Unexported helpers that name a step of the module's own job (`readChecks`,
  `splitSections`) are fine (ORDO-6). They are about the concept, not generic.

> **Opinion: a one-caller utility is indirection without reuse.** `capitalize()`
> or `joinPath()` at the bottom of a file makes the reader jump away to read
> two lines, and hides that nothing else uses them. Nobody finds them later
> either, so the next caller writes a second, slightly different copy (ORDO-2).
> Written inline, the code says exactly what it does where it does it.
> _Cost:_ some call sites get a few lines longer.

---

## 9. Stack and TypeScript

Every Ordo project has a TypeScript client, so this section applies to all TS code,
wherever it runs. TS server specifics are in the [`ts` extension](ext/ts.md).

**STACK-1. Client stack:** React, React Router (SPA routing, ORDO-9), Tailwind
CSS, shadcn/ui (in `ui/`), and Nanostores (state, CLIENT-4). _Checked by: review._

**STACK-2. Shared stack:** Zod for schemas and validation, and Temporal for dates
and times (CORE-4), with a polyfill until it's native everywhere you run.
_Checked by: review._

**STACK-3. Bun is the toolchain:** package manager, script runner and JS runtime on
developer machines and in CI. _Checked by: review._

- `bun.lock` is committed and is the source of truth for dependencies.
- Commands in docs and agent rules use `bun run <script>`, `bun add` and
  `bun remove`.
- Node.js-based tools (Vite, Vitest) run on Bun's runtime (`bun --bun vite`,
  `bun --bun vitest`), so Node.js doesn't need to be installed.
- Node.js, npm, pnpm and yarn are not supported as toolchains.

> **Opinion: one toolchain.** Supporting several package managers and runtimes
> means every doc, script and agent rule exists in several variants, and bugs that
> only show up on one of them. Bun does all of it in one binary: it installs fast,
> runs TypeScript directly, and is compatible enough with Node.js that the Vite and
> Vitest ecosystem runs on it. _Cost:_ the rare tool that only works on Node.js
> needs a workaround, or a different tool.

**STACK-4. Build and test tooling:** _Checked by: review._

- Vite builds the client. In development it serves the SPA and proxies `/api` to
  the server.
- Vitest runs tests, with **happy-dom** for UI tests (TEST-5). jsdom doesn't run on
  Bun's runtime.
- Tests run in a plain (no-DOM) environment by default. Only UI tests get the DOM,
  through a separate Vitest project (for example `client/**/*.test.tsx`).
- TypeScript runs in strict mode. Typechecking is part of every check (AGENT-5).

**STACK-5. TypeScript idioms** _Checked by: lint, type, review._

- **MODULE-1 in TS: factories.** `createX(deps)` returns an object of capabilities.
  Private state and helpers are closures, and the type is
  `ReturnType<typeof createX>`.
- **Enums (CORE-2):** an `as const` array, plus a union type derived from it:
  `export const USER_ROLES = ["admin", "member"] as const;` and
  `export type UserRole = (typeof USER_ROLES)[number];`. Zod takes the array
  directly (`z.enum(USER_ROLES)`), so the list, the type and the schema share one
  definition (CORE-3). Never the `enum` keyword.
- **Object shapes are `type` aliases**, not `interface`: most types are aliases
  anyway (`z.infer`, `ReturnType<typeof createX>`, unions), so every type has
  one form. A `type` can't merge with a second declaration of the same name, and
  it's assignable to `Record<string, …>`, which an `interface` isn't. Use
  `interface` only to augment a library's types (`declare module`), with a
  `biome-ignore` comment. Biome's `useConsistentTypeDefinitions` checks it.
- **Only erasable TS syntax.** No `enum`, `namespace` or other TS syntax that
  compiles to runtime code, so the code runs wherever types are only stripped
  (Node's built-in TS support, for example). `tsconfig.json` sets
  `erasableSyntaxOnly`, and Biome's `noEnum` gives a clearer message for enums.
- **Schema types:** `z.infer<typeof Schema>`, inferred next to the schema, never
  restated.
- **Named exports only** (MODULE-4).
- **Imports name the file, with its extension** (MODULE-3): `./entity.ts`,
  `@/core/user/entity.ts`, `@/client/state/user/index.ts`. Plain ESM, Bun and
  Vite's native config loader resolve the path as written. `tsconfig.json` sets
  `allowImportingTsExtensions`, because the project only typechecks; a lib that's
  compiled for publishing sets `rewriteRelativeImportExtensions` instead. Biome's
  `useImportExtensions` enforces it and adds missing extensions.

> **Opinion: factories match the ecosystem.** The JS/TS libraries the app builds on
> already use factories: `drizzle(...)`, `betterAuth(...)`, `createStore`,
> `createApp`. Mixing in classes would give the codebase two ways to build the same
> kind of thing. Factories also return plain objects, so a method can be
> destructured or passed as a callback without `this` binding bugs
> (`const { getUser } = services.user`). _Cost:_ each instance gets new closures
> instead of sharing prototype methods. That doesn't matter for services and repos,
> which are built once.

**STACK-6. Function style:** `function` declarations at module level, arrow
functions for inner scopes and callbacks. _Checked by: lint._

> **Opinion: make function boundaries easy to see.**
> `export async function getUser(id: string): Promise<User> {` reads as a function
> from its first word. `export const getUser = async (id: string): Promise<User> => {`
> looks like a variable until you reach the arrow. At module level, where you scan
> for boundaries, the declaration wins. Inside a function you're already within a
> clear boundary, so short arrows are fine there. _Cost:_ function declarations are
> hoisted, so you can call one before the line that defines it.

**STACK-7. Biome formats and lints all TS, JS, JSON and CSS.** One tool, one
`biome.jsonc` at the root (JSON with comments, so every override and every rule
turned off can say why). ESLint and Prettier aren't used. _Checked by: lint._

- The formatter's output is never debated. Editors format on save, and CI runs
  `biome ci`, which fails on any formatting difference or lint warning.
- Start from the recommended rules. Turn a rule off only with a comment in
  `biome.jsonc` saying why. A deviation in code is a `biome-ignore` comment that
  names the rule ID and the reason. Ordo's own check scripts read the same
  shape, with Ordo's rule ID: `// ordo-ignore MODULE-8: <reason>`. Each script
  acts only on the rules it checks.
- **The §3 table is enforced by Biome:** path aliases (`@/client`, `@/core`,
  `@/server`), and an `overrides` entry per layer with `noRestrictedImports` for
  what that layer must not import. Cross-layer imports use the aliases.
- **What Biome has no rule for is a GritQL plugin** in `tools/biome/`: no classes
  (MODULE-1), module-level function declarations (STACK-6), env access (LAYER-3),
  core's clock and randomness (CORE-1), and fakes and fixtures only in tests
  (TEST-6).
- A boundary neither can express gets a small check script that runs in CI, such
  as `tools/check-names.ts` for MODULE-4 and TEST-6.
- Start from `templates/biome.jsonc` and `templates/tools/`.
- Tailwind classes are sorted by Biome's `useTailwindSortedClasses` (still in the
  nursery group, so enable it explicitly).
- Type errors are caught by `tsc --noEmit`, not by the linter. Both run in every
  check (AGENT-5).
- Every language keeps one formatter and one linter in CI. Rust uses rustfmt and
  clippy (RUST-12).

> **Opinion: one tool, few plugins.** ESLint and Prettier are two tools with two
> configs, and their plugins often lag behind major versions, which turns routine
> upgrades into migrations. Biome formats and lints in one fast binary with its
> rules built in, so there's little to break when it updates. _Cost:_ Biome has
> fewer rules than the ESLint ecosystem, and its type-aware rules are still young,
> so a few checks that ESLint plugins offer aren't available. Strict TypeScript
> covers most of that gap.

---

## 10. Tests

Tests are the default, not an extra. The layering exists partly to make them cheap:
`core` is pure, and factories take their dependencies as arguments, so most code can
be tested without a framework, a network or a database.

**TEST-1. Behavior changes ship with tests.** New logic gets tests in the same
change. A bug fix starts with a test that reproduces the bug and fails before the
fix. _Checked by: review._

**TEST-2. Test what each layer is responsible for:** _Checked by: review._

| Layer                         | What to test                                                           | How                                                                      |
| ----------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `core`                        | every rule, calculation, edge case (dates, money, statuses)            | plain unit tests, table-driven                                           |
| `lib`                         | the public contract of the factory                                     | through `createX(config)` with fake adapters                             |
| `server/services`             | orchestration, cross-entity rules, side effects                        | fake repos/vendors via deps, or a real test DB                           |
| `server/repos` + `db`         | queries, mapping, DB invariants (unique, triggers)                     | real test DB (in-memory or local)                                        |
| `server/api`                  | auth, validation, ownership checks, status codes                       | request in → response out against the handler                            |
| `client/state`                | fetcher/mutator cache updates, derived state                           | unit tests against the stores                                            |
| `client/components` + `views` | interaction logic that a smoke check would miss                        | simulated DOM (happy-dom), queries by role/text, API faked; no snapshots |
| end-to-end (optional)         | what a simulated DOM can't show: layout, real navigation, focus/scroll | a few browser tests against a local stack, separate suite                |

**TEST-3. Test through the public surface.** Call the exported factory, function or
endpoint, and assert on results and observable effects. Don't reach into internals
or assert on how something was done. _Checked by: review._

**TEST-4. Build reusable fakes and fixtures, not per-test mocks.**
_Checked by: review._

- A **fake** is a working, lightweight implementation of a contract, such as an
  in-memory repo, a fake email sender that records what it sent, or a fixed clock.
  It behaves like the real thing, so tests assert on outcomes.
- A **fixture** is test data built by a function with sensible defaults and
  overrides (`buildSubscription({ status: "cancelled" })`). Tests state only the
  fields they care about.
- A **mock** is a per-test stub that is told what to return or asserts which calls
  were made, including module patching. Mocks tie tests to implementation details
  and get rewritten for every test. Use one only when no fake exists yet, and
  treat that as a sign that a fake is missing.
- Write a fake once for each contract and reuse it everywhere. When a lib defines an
  adapter interface, run the same contract tests against the real implementation
  and the fake, so the fake can't drift.
- If something is hard to fake, inject that dependency.

**TEST-5. The default suite is deterministic, fast and offline.**
_Checked by: review._

- Inject the clock, random sources and IDs (CORE-1). No real network and no sleeps.
- UI tests run in a simulated DOM (happy-dom) with the API layer faked, so they need
  no browser.
- The suite runs in seconds, so it runs on every change.

Browser end-to-end tests, if you have any, are a separate, small suite that runs in
CI or before releases.

**TEST-6. Tests, fakes and fixtures live next to the code they belong to**,
and a suffix names their role: `<file>.test.*`, `<file>.fake.*` and
`<file>.fixture.*`. There are no test folders. _Checked by: lint, check, review._

- **Tests** sit next to the code they test: `core/src/user/logic.test.ts`. Test
  names describe behavior (`"skips cancelled subscriptions"`).
- **Fakes** sit next to the contract they implement and export
  `createFake<Thing>`: `server/src/repos/subscription.fake.ts` is the in-memory
  `createFakeSubscriptionRepo`. A lib ships fakes for its own adapters
  (`<lib>/database.fake.ts`).
- **Fixtures** sit next to the entity they build and export `build<Entity>`:
  `core/src/subscription/entity.fixture.ts` exports `buildSubscription`.
- Other modules import fakes and fixtures from there. Don't copy them into the
  module that uses them. Only tests, fakes and fixtures import them, so they never
  reach production code: `tools/biome/test-support.grit` checks the imports, and
  `tools/check-names.ts` checks the `createFake` and `build` prefixes.
- Editors can fold these files under the one they belong to, for example with
  VS Code's file nesting:
  `"*.ts": "${capture}.test.ts, ${capture}.fake.ts, ${capture}.fixture.ts"`.

> **Opinion: a suffix, not a folder.** A test folder (`test/`, `__tests__/`)
> puts the test away from its code, so a rename has to move two files in two
> places, and small modules grow a folder for one file. With a suffix, the path
> says what a file is for and the suffix says its role, the way MODULE-4 names
> things: the fake for `subscription.ts` is `subscription.fake.ts`. _Cost:_ a
> folder holds more files, which editors can fold, and keeping fakes out of
> production code takes a lint rule instead of a folder boundary.

**TEST-7. Coverage follows risk, not a number.** Aim for complete coverage of
`core`, lib contracts and authz checks. Elsewhere, test the behavior that matters
and skip trivial pass-through code. _Checked by: review._

---

## 11. Logging and errors

**LOG-1. Logs are structured.** One JSON object per line, or the platform's
structured logging. _Checked by: review._

- Every entry has: time, level, an event name, a short message in English
  (MODULE-7), the request or job ID (LOG-2) and the principal's ID when there is
  one.
- **Levels have fixed meanings:**
  - `error`: something failed and a human should look at it
  - `warn`: unexpected, but handled
  - `info`: lifecycle (start, stop, migrations) and notable business events
  - `debug`: details for development, off in production

**LOG-2. Every request and job has an ID.** _Checked by: test, review._

- The edge creates it, or takes it from a trusted proxy header, and returns it in
  a response header (`X-Request-Id`). Background work (SERVER-7) gets a job ID.
- It reaches every log entry through the language's context mechanism (spans, or
  async-local storage), not as an argument to every function.
- The client shows it in error UI, so a user can quote it to support.

**LOG-3. No personal data or secrets in logs.** _Checked by: type, review._

- Never log request or response bodies, tokens, cookies, passwords or keys.
- Never log personal data: names, emails, addresses, phone numbers, health or
  payment data. Log IDs instead.
- Secrets use wrapper types that can't be printed. Errors from third
  parties are scrubbed before logging, since they often echo the input back.
- The same applies to error trackers and analytics: scrub before sending.
- Logs have a bounded retention.

**LOG-4. An error is logged once, where it's handled.** _Checked by: review._

- The edge's error mapping logs unexpected errors (5xx) with their cause, as
  `error`.
- Expected outcomes with a stable code (4xx: validation, not found, conflict) are
  part of the contract (SERVER-2), not errors. Log them at `debug`, or not at all.
- Don't log and rethrow. Add context to the error instead, and let the edge log
  it.

---

## 12. Security baseline

These apply to every server reachable over a network, and to every client.
Authentication and access checks are part of the handler contract (SERVER-2).

**SECURITY-1. Limits.** Request body size, header-read and request timeouts, concurrent
requests and open connections are set explicitly, never left at defaults. Auth
endpoints (sign-in, sign-up, password reset, codes) and expensive endpoints are
rate-limited, per IP and per account. _Checked by: review._

**SECURITY-2. Cookies and tokens.** _Checked by: test._

- Session cookies are `HttpOnly`, `Secure`, `SameSite=Lax` (or `Strict` where
  cross-site navigation isn't needed), with the `__Host-` prefix.
- Tokens are never stored in `localStorage` or anything else scripts can read.

**SECURITY-3. CSRF.** _Checked by: test._ With cookie auth:

- `GET` and `HEAD` never change state.
- Every state-changing request is checked: its `Origin` (or `Sec-Fetch-Site`) must
  be an allowed origin.
- Write endpoints accept only their declared content type (JSON), so a plain HTML
  form can't reach them.

**SECURITY-4. Headers.** _Checked by: test._

- A strict CSP for the SPA: `default-src 'self'`, no `'unsafe-inline'` scripts,
  no `'unsafe-eval'`, every other origin listed explicitly, and
  `frame-ancestors 'none'`.
- `Strict-Transport-Security` on HTTPS origins, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`.
- CORS is off: the SPA and the API share an origin (ORDO-9). If another origin
  really needs access, list it explicitly. Never `*` with credentials.

**SECURITY-5. Untrusted input.** _Checked by: lint, review._

- Validated at the edge (SERVER-2). Queries are parameterized; SQL is never built
  from strings with user input in them.
- The client never renders data as raw HTML unless it's sanitized first. URLs from
  data are checked for their scheme (`https:`, `mailto:`), so `javascript:` can't
  get in.
- When the server fetches a URL that a user provided, it checks it against an
  allowlist, and never reaches internal addresses (SSRF).

**SECURITY-6. Secrets** live only in env or a secret store (LAYER-3): never committed,
never in the client, never logged (LOG-3). `.env.example` lists the names, without
values. A leaked secret is rotated, not just removed from history. Passwords, if the
product stores any, are hashed with a modern KDF (Argon2id), usually through the
auth library. _Checked by: review._

---

## 13. Repository

**REPO-1. Dependencies.** _Checked by: check, review._

- Lockfiles are committed (`bun.lock`, `Cargo.lock`), and toolchains are pinned.
- **A new dependency is a decision.** Prefer the platform, the standard library
  and what's already installed. When you add one, say why in the change, and
  check that it's maintained, its size and its license.
- Updates happen regularly, in their own commits. Security fixes go in promptly.
  CI runs a vulnerability audit (`bun audit`, `cargo audit`).
- A major upgrade is its own change. Read its release notes first.

**REPO-2. Patches to dependencies** live in `patches/`, and
`patches/RATIONALE.md` lists each one: what it changes, why, a link to the upstream
issue, and **when it can be removed**. Check that criterion on every update of the
patched package. Never drop a patch without checking it. _Checked by: review._

- A version override is a patch too, without a file: `overrides` in
  `package.json`, or `[patch]` in `Cargo.toml`. It gets an entry in
  `patches/RATIONALE.md` the same way, typically to pull a security fix into a
  dependency that pins an older version.

**REPO-3. Versions follow semver**, for every artifact that's released: apps,
servers and libs. _Checked by: review._

- For an app or a server, **major** means the user or operator has to do
  something: a config change, a manual migration, or the end of support for an
  older client or protocol.
- Each artifact has its version in one place. Releases are tagged `v1.2.3`, or
  `<artifact>@1.2.3` in a repo with several artifacts.

**REPO-4. A changelog per artifact**, `CHANGELOG.md` in the
[Keep a Changelog](https://keepachangelog.com) format. Its `Unreleased` section
is updated in the same change as the code (AGENT-3). It's written for users and
operators, not as a commit log. _Checked by: review._

**REPO-5. Every production release follows a checklist.** _Checked by: review._

It lives in `docs/operations/release.md` (AGENT-6) and covers:

- version bumped, changelog moved from `Unreleased` to the version
- migrations reviewed, including the expand/contract phase (SERVER-5)
- config and env changes listed, and in place before the deploy
- backup taken, rollback plan written down
- deploy, smoke check, tag

**REPO-6. Git.** _Checked by: review._

- Commit subjects are imperative, start with a capital letter and have no period
  ("Add reminder snooze"), 72 characters at most. The body explains why.
- One concern per commit. Formatting and pure refactors are separate from
  behavior changes.
- Branches are named by purpose (`fix/reminder-timezone`, `add/reminder-snooze`).
  The main branch is always releasable.
- Never commit secrets or build output. Generated contracts and copy accessors are
  the exception (CORE-3, CLIENT-5), because CI checks them for drift.

---

## 14. Where does it go?

| I need…                                                  | Put it in                                                                                                    |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| A new page                                               | `client/src/views/...` + a route                                                                             |
| A domain widget                                          | `client/src/components/<domain>/...`                                                                         |
| A reusable primitive                                     | `client/src/ui/`                                                                                             |
| Data fetching or a mutation                              | `client/src/state/<domain>/`                                                                                 |
| An entity, enum or wire schema                           | `core/src/<domain>/entity.*`                                                                                 |
| A calculation used anywhere                              | `core/src/<domain>/<logic>.*`                                                                                |
| A new endpoint                                           | `server/src/api/<domain>/` → a service method                                                                |
| A business rule involving several entities or I/O        | `server/src/services/<domain>/`                                                                              |
| A new query                                              | `server/src/repos/<aggregate>`                                                                               |
| A new column or table                                    | `server/src/db/schema/` + generated migration, or a new SQL migration (SERVER-5, per the language extension) |
| A vendor integration                                     | `lib/<vendor-or-concern>/` + `server/src/services/<concern>/` + thin route                                   |
| User-facing text                                         | `core/copy/<locale>/<domain>.ftl`                                                                            |
| A document users read as a page (docs, help, legal text) | `core/content/<collection>/<slug>.md`                                                                        |
| A public client setting                                  | `client/src/config.ts` (never env)                                                                           |
| A generic helper                                         | inline if it has one caller; otherwise the narrowest `lib/` that fits, as a utility lib (MODULE-10)          |
| An operator command on product data                      | `server/src/cli/<command>.ts` → a service method (SERVER-8)                                                  |
| A codegen step, check or scaffolding script              | `tools/`                                                                                                     |

If nothing fits, the concept is probably missing from `core`.

---

## 15. Agent-facing docs

**AGENT-1.** `AGENTS.md` is the entry point: the project goal, a map of the layers
with real paths, critical invariants, commands, and the things agents must never do.
Point to code and rules instead of repeating them. _Checked by: review._

- Ordo itself is vendored in `docs/ordo/`: `ORDO.md` and the declared
  extensions only, at the declared version. Rule files cite Ordo rule IDs and add
  only what's specific to the project.

**AGENT-2.** `.agents/rules/` holds one concern per file, with frontmatter that
scopes it (`globs`, `alwaysApply`). Always-on rules stay short. Path-scoped rules
can go deeper. It's the only copy of the rules: other tools get an entry point
that refers to it. _Checked by: review._

- **`AGENTS.md` lists the path-scoped rules** with the paths they cover, so every
  tool that reads `AGENTS.md` finds them.
- **A tool with imports imports them.** `CLAUDE.md` is `@AGENTS.md` plus one
  `@.agents/rules/<file>.mdc` line per always-on rule. A new always-on rule is
  added there too.
- **A tool that needs its own rules folder gets stubs:** one short file per rule,
  in the tool's own format and frontmatter, saying which `.agents/rules/` file to
  follow. Stubs hold no rules themselves.
- **No symlinks and no copies.** Git checks symlinks out as plain text files on
  Windows unless Developer Mode and `core.symlinks` are on, and tools differ in
  file extension and frontmatter (`globs` or `paths`), so a linked folder often
  doesn't load anyway. A copy drifts.

**AGENT-3.** Keep docs in sync. Any change to behavior, architecture or workflow
updates `AGENTS.md`, rules, skills and `docs/` in the same change. Each task ends
with a one-line sync note saying what was updated, or why nothing needed updating
(part of the report, AGENT-7). _Checked by: review._

**AGENT-4. Scope discipline.** Make the smallest change that solves the task, reuse
existing patterns, and don't mix in opportunistic refactors. Mention extra cleanup
as a follow-up instead. _Checked by: review._

**AGENT-5. Verification.** Every change gets lint, a typecheck and the relevant
tests (§10), plus a smoke check of the affected flow. A change that adds or changes
behavior comes with tests for it (TEST-1). Writing those tests is part of the task,
not scope creep. Never delete, skip or weaken a failing test to get green; fix the
code or explain why the test is wrong. If a check was skipped, say so.
_Checked by: review._

**AGENT-6. Guardrails.** Deploying, applying migrations and running destructive
tooling are operator actions. An agent may run one only with explicit approval in
the current conversation. _Checked by: review._

- Before asking, the agent states what will happen and what it implies: which
  environment, whether it can be undone, what the migration changes, and whether
  the change is still in the expand phase or already contracting (SERVER-5).
- Approval covers that one run only.
- Production releases follow the release checklist (REPO-5), with extra care.
  The operator must understand the implications before approving.
- Destructive tools run as a dry run first.

**AGENT-7. Every task ends with a short report.** It cites rules only where a rule
made a difference. Listing every rule that applied is noise. _Checked by: review._

- **Verified:** what ran, and what was skipped (AGENT-5).
- **Docs:** the sync note (AGENT-3).
- **Rules:** the rules that decided a choice that wasn't obvious, by ID ("in
  `core` because of CORE-5").
- **Deviations:** every rule the change breaks, with the reason. The reason is also
  written where the deviation lives: the change, `AGENTS.md`, or a comment at the
  spot (`// Deviates from SERVER-6: …`). Code comments cite rules only at
  deviations.
- **Gaps:** situations no rule covered, or where two rules pulled in different
  directions. These also go on the open-questions list in
  `docs/ordo-adoption.md` (§16), so they reach the next Ordo version. A project
  that started on Ordo creates the file the first time it has a gap.

> **Opinion: cite what decided, not what applied.** A report that lists every rule
> it touched reads like compliance, and agents fill it with IDs whether they
> mattered or not. The useful signals are the decisions that could have gone
> another way, the places where the project breaks the rules, and the places the
> rules don't reach. Gaps are how Ordo learns from the projects that use it.
> _Cost:_ a reviewer can't tell from the report which rules the agent checked and
> found fine.

---

## 16. Adopting Ordo in an existing codebase

Go in order. Each step can ship on its own.

1. **Write the map first.** Create `AGENTS.md` from the template, describing the
   current structure honestly. Declare the Ordo version and the extensions the
   project follows, and list the differences in `docs/ordo-adoption.md`.
2. **Add the rules as "new code only".** New code follows Ordo, tests included
   (TEST-1). Old code moves when you touch it for a real reason.
   - Before refactoring old code, pin its current behavior with tests at its
     public surface. Then move it.
3. **Centralize config (LAYER-3).** One env reader, with typed config injected
   everywhere. This change is low-risk and makes everything after it easier.
4. **Extract `core`.** Move entities, enums and pure logic out of components and
   handlers. Delete the duplicates as you go.
5. **Thin the edges (LAYER-2).** Move logic from handlers and views into services
   and `core`, one endpoint or view at a time.
6. **Lock it in.** Turn the dependency table (§3), including the lib boundary
   (LIB-1), into lint rules or compiler-enforced boundaries, so violations fail CI
   instead of depending on code review. Start from the templates: `biome.jsonc`,
   `tools/biome/` and `tools/check-names.ts`, plus `clippy.toml` and the
   workspace `Cargo.toml` for a Rust server. Turn checks on one at a time, and
   fix or list what each one finds. From then on, the "Checked by" labels hold.
