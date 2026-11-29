# ZSORG extension: `riposte`

**Version 0.1 (draft), for ZSORG 0.1** · Kind: library · Requires: ZSORG core (client half);
[`ts`](ts.md) for the server half

Riposte is the API client and fetch/cache layer that CLNT-4 asks for, plus server
helpers for the SERV-2 handler contract. The client half works against **any**
server that follows SERV-2's wire format, including a Rust one. The server half is
TS only.

Reference: the Riposte README, next to the library's source.

---

## Client

**RP-1. One wiring module (CLNT-6).** `client/src/riposte.ts` creates the client
with `createRiposteClient({ onError, onUnexpectedError })` and exports `riposte`,
`createFetcher` and `createMutator`. The rest of the app imports from there.
*Checked by: review.*

**RP-2. Fetchers and mutators live in `client/src/state/<domain>/` (CLNT-4).**
*Checked by: review.*
- Fetchers are named as stores (`$widgets`). The cache key is the request (path +
  query). A fetcher waits while any query value is empty.
- A mutator states its target (`"PATCH /api/widgets/:widgetId"`), which cache it
  updates (`cache`), and how: `optimistic` (rolled back on failure) and/or
  `confirmed`.
- Revalidation is explicit (CLNT-4): on mount, after mutations, or `refetch()`.

**RP-3. Requests are strings:** `"METHOD /path/:param"`, or a bare path for `GET`.
`:param` segments are filled from `input` and checked at compile time. The other
fields become the JSON body, or the query string for `GET` and `DELETE`.
*Checked by: type.*

**RP-4. Schemas come from `core` (CORE-3).** The request schema is `expects` and the
response schema is `returns`. Codecs (Zod `z.codec`) turn wire JSON into app types
such as `Temporal.PlainDate`. Schemas live in `core/src/<domain>/`, not under
`server/api`. *Checked by: type.*

## Server (requires `ts`)

**RP-5. Handlers use the helpers:** `checkFields(data, Schema)` returns the data or
an error `Response`, and `success(data, schema?)` / `error(status, body)` return a
`Response`. The handler shape is SERV-2: `withAuth` → `checkFields` → access check
→ services → `success`. *Checked by: review.*

## Wire format

**RP-6. SERV-2's format:** the HTTP status plus a JSON resource on success; on
error, `{ code, message?, fields? }`. There's no envelope, and the client derives
success UX itself. *Checked by: type, test.*

## Gaps in Riposte today

Riposte doesn't fully meet this extension yet. These are open items for the
library:

- **No `code` in error bodies.** `RiposteErrorBody` has `message` and `fields`, but
  SERV-2 and CLNT-5 need a stable `code` so the client can map errors to copy.
  Add `code`, and make `message` a developer message only.
- **The transport isn't pluggable.** Riposte calls the global `fetch`. The Tauri
  bridge (TAURI-2) needs a `fetch` option on `createRiposteClient`.
