# Ordo extension: `riposte`

**Version 0.3 (draft), for Ordo 0.3** · Kind: library ·
Works with any server language extension (the server half needs [`ts`](ts.md)),
and with [`tauri`](tauri.md)

Riposte is the API client and fetch/cache layer that CLIENT-4 asks for, plus server
helpers for the SERVER-2 handler contract. The client half works against **any**
server that follows SERVER-2's wire format, including a Rust one. The server half is
TS only.

Reference: the Riposte README, next to the library's source.

---

## Client

**RIPOSTE-1. One wiring module (CLIENT-6).** `client/src/riposte.ts` creates the client
with `createRiposteClient({ fetch?, onError, onUnexpectedError })` and exports
`riposte`, `createFetcher` and `createMutator`. The rest of the app imports from
there. *Checked by: review.*
- `fetch` is the transport: any `(url, init) => Promise<Response>`, the global
  `fetch` by default. In a Tauri app it is the fetch-compatible adapter on the
  `api_request` command (TAURI-2). An adapter that can't cancel its call still
  rejects once `init.signal` aborts, with the signal's reason. Tests pass a fake
  `fetch` here (TEST-4) instead of stubbing the global.
- `onError` receives a `RiposteError` (`status`, `code`, `body`) for a failed
  request with an RIPOSTE-6 error body; the UI picks its text by `code` (CLIENT-5).
  `onUnexpectedError` receives everything else: network failures, error
  responses without a `code`, decoding errors.

**RIPOSTE-2. Fetchers and mutators live in `client/src/state/<domain>/` (CLIENT-4).**
*Checked by: review.*
- Fetchers are named as stores (`$widgets`). The cache key is the request (path +
  query). A fetcher waits while any query value is empty.
- A mutator states its target (`"PATCH /api/widgets/:widgetId"`), which cache it
  updates (`cache`), and how: `optimistic` (rolled back on failure) and/or
  `confirmed`.
- Revalidation is explicit (CLIENT-4): on mount, after mutations, or `refetch()`.

**RIPOSTE-3. Requests are strings:** `"METHOD /path/:param"`, or a bare path for `GET`.
`:param` segments are filled from `input` and checked at compile time. The other
fields become the JSON body, or the query string for `GET` and `DELETE`.
*Checked by: type.*

**RIPOSTE-4. Schemas come from `core` (CORE-3).** The request schema is `expects` and the
response schema is `returns`. Codecs (Zod `z.codec`) turn wire JSON into app types
such as `Temporal.PlainDate`. Schemas live in `core/src/<domain>/`, not under
`server/api`. *Checked by: type.*

## Server (with `ts`)

These rules apply when the server is TypeScript. A server in another language
follows RIPOSTE-6's wire format instead.

**RIPOSTE-5. Handlers use the helpers** from one server wiring module that calls
`createRiposte<ApiErrorCode>()`. *Checked by: type, review.*
- `ApiErrorCode` is the union of the API's error codes, an `as const` enum in
  `core` (CORE-2), so a mistyped code fails the type check.
- `error(status, code, message?)` or `error(status, { code, message?, fields? })`
  and `success(data, schema?)` return a `Response`.
- `checkFields(data, Schema)` returns the parsed data, or a `400` with code
  `invalid_fields` and `fields` (RIPOSTE-6). A custom check names its field code with
  `params: { code }` (for example `refine(isFree, { params: { code: "name_taken" } })`).
- The handler shape is SERVER-2: `withAuth` → `checkFields` → access check →
  services → `success`.

## Wire format

**RIPOSTE-6. SERVER-2's format.** *Checked by: type, test.*
- On success: the HTTP status plus the JSON resource (`204` without a body).
  There's no envelope, and the client derives success UX itself.
- On error: a non-2xx status and `{ code, message?, fields? }`.
- `code` (required) is stable and machine readable; the client picks the
  user-facing text by it (CLIENT-5).
- `message` (optional) is English detail for developers (logs, devtools, bug
  reports), never shown to users as is.
- `fields` comes with `invalid_fields`: per invalid field, keyed by its dotted
  path (`_root` for the whole input), `{ code, params? }`. The `code` is a Zod
  issue code (`too_small`, `invalid_format`, …) or the app's own code from a
  custom check. `params` holds only what copy needs to word it, from an allow
  list (`minimum`, `maximum`, `format`, `values`, …), so the contract changes only
  on purpose. Only a field's first problem is sent, and the user's input is never
  echoed (LOG-3).
- An error response without a `code` (a proxy's page, a crash) is not an API
  error: the client reports it as unexpected.

Any server can speak this format; a non-TS server writes the same JSON (RUST-5).
