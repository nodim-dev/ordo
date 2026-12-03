# Ordo extension: `tauri` (Tauri 2 desktop apps)

**Version 0.2 (draft), for Ordo 0.2** · Kind: platform · Requires: Ordo core + [`rust`](rust.md) ·
Works with [`lan`](lan.md) (required for client apps that talk to a LAN server, and for server apps)

A Tauri app is an Ordo app whose client runs in a webview and whose backend is
Rust from the `rust` extension. Most rules come from core and `rust`. This
extension covers what changes when the backend runs inside the app, and when apps
talk to a server. The protocol between a client app and a LAN server is in `lan`.

---

## App roles

**TAURI-1. Every app has exactly one role.** _Checked by: lint, review._

| Role               | Its UI is for                                                     | Its Rust backend                                                                      | Network                                         |
| ------------------ | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------- |
| **Client app**     | working with the product                                          | a thin gateway: forwards API calls to a server, holds credentials, does native things | outgoing only, never listens                    |
| **Server app**     | operating the server: status, pairing, devices, backups, settings | the services, the database and the API                                                | serves the API on the LAN (a LAN server, LAN-2) |
| **Standalone app** | working with the product, on one machine                          | the services, the database and the API, in-process                                    | none                                            |

- **An app is never both a client and a server.** A client app has no services, no
  database and no listening port. A server app never connects to another server.
  Each app does one thing, so each can be secured, updated and reasoned about on
  its own.
- **A server app's UI operates the server.** Working with the product's data is
  the client app's job. Someone who needs both on one machine runs both apps
  there, and the client connects to the server like any other client.
- **The server is the authority (ORDO-7).** A client app's backend makes no
  business decisions: it adds transport, credentials and native features, nothing
  more.
- A client app connects through a **connection profile**: which server (a LAN
  server in any shape, LAN-2, or an internet server in any language), its address,
  and the pinned certificate (LAN-9) or the auth method. Profiles are user config
  in the app's data folder, never env, and never built into the binary.
- A product can ship any combination of roles, for example a client app and a
  server app. Each one is its own Tauri app with its own UI.

## Layout

```
client/                     # one client tree per app (core §2)
  <client-app>/             #   the client app's SPA
  <server-app>/             #   the server app's SPA (admin UI)
  shared/                   #   UI code used by more than one app
core/
server/                     # rust workspace (rust ext)
  crates/api/               #   the product API (served on the LAN)
  crates/admin-api/         #   the admin API, never on the network (RUST-16)
  crates/lib/lan-pairing/   #   pairing + request signing, both sides (RUST-16)
  bins/server/              #   optional headless server (RUST-15)
desktop/                    # one Tauri app crate per app (Tauri's "src-tauri")
  <client-app>/
    src/
      main.rs               #   config → gateway → Tauri builder
      bridge.rs             #   api_request: the webview's single API command
      remote.rs             #   TLS, pinning, signing, credentials (LAN-4 to LAN-9)
      commands/<domain>.rs  #   native-only commands (TAURI-4)
    capabilities/
    tauri.conf.json         #   frontendDist → the client app's build output
  <server-app>/
    src/
      main.rs               #   config → services → serve api on the LAN (RUST-16) → Tauri builder
      bridge.rs             #   api_request → admin-api in-process
      commands/<domain>.rs
    capabilities/
    tauri.conf.json
```

- `desktop/` instead of `src-tauri/` keeps the Ordo names. The Tauri CLI finds
  `tauri.conf.json` itself.
- The cargo workspace moves to the repository root (`Cargo.toml` with members
  `server/crates/*`, `server/bins/*` and `desktop/*`), because the app crates
  depend on server crates. RUST-1's crate layout is unchanged otherwise.
- **Dependencies follow the roles.** A client app crate depends on `core`,
  `lan-pairing` and other libs, never on `services`, `repos` or `db`. A server app
  crate depends on what `bins/server` does, plus `admin-api`. The compiler then
  enforces TAURI-1 (RUST-1).
- A standalone app is one crate whose bridge calls `api` in-process, and which
  opens no port.

## One API, behind one bridge

**TAURI-2. The webview calls one bridge command.** _Checked by: review._ The
webview sends every API call through a single IPC command,
`api_request({ method, path, headers, body })`, and gets back
`{ status, headers, body }`. The Rust bridge routes it by role:

- **Client app:** sends it over HTTPS to the server in the connection profile,
  through `remote.rs`: signed and pinned for a LAN server (LAN-4 to LAN-6), with
  user auth for an internet server.
- **Server app:** calls the `admin-api` `Router` in-process
  (`tower::ServiceExt::oneshot`).
- **Standalone app:** calls the `api` `Router` in-process. No port is opened.

The client wiring module (CLIENT-6) gives the API client library a fetch-compatible
transport built on this command, so app code never knows where the API runs.

> **Opinion: one API surface, not commands plus endpoints.** If every feature were
> both a Tauri command and an HTTP endpoint, each handler would exist twice and the
> two copies would drift. Sending the same HTTP-shaped request through the bridge
> keeps one set of handlers, one contract (SERVER-2) and one test suite, whether the
> router is in-process or on another machine. _Cost:_ in-process calls are
> serialized like HTTP. That is negligible for a UI.

**TAURI-3. The webview has no network access to the backend.** The CSP
`connect-src` allows only IPC (`ipc:`, and `http://ipc.localhost` on Windows). All
backend traffic goes through Rust, because that's where certificate pinning,
signing and credentials live (TAURI-7). If you need any other origin, such as
analytics, list it explicitly. _Checked by: review._

**TAURI-4. Native commands are only for native things:** windows, the updater, the
pairing flow, starting with the OS, file dialogs. They're thin edges (LAYER-2),
grouped by domain under `commands/`. In a server or standalone app they call
services; in a client app they call the gateway or native modules. Their types are
exported with `tauri-specta` (CORE-3). _Checked by: review._

**TAURI-5. Capabilities are least-privilege.** Each window, or group of windows, gets
a capability file listing only what it needs. The app's own commands are
allow-listed explicitly. _Checked by: review._

## Trust and identity

**TAURI-6. Trust by role.** _Checked by: review._

- **Client app, LAN server:** device pairing plus user identity (LAN-3, LAN-5).
- **Client app, internet server:** standard user auth (sessions or tokens) over
  CA-signed TLS. Device pairing isn't needed.
- **In-process** (a server app's admin UI, a standalone app): the backend trusts
  the OS user. Handlers still follow SERVER-2 with a local principal.

**TAURI-7. Credentials stay on the Rust side (LAN-9).** Device keys, pinned
fingerprints and session tokens are stored in the OS keychain (`keyring`) or
encrypted in the app's data store. **The webview never receives them.** It only
knows which server it's connected to and whether the connection is healthy.
_Checked by: review._

## Server apps

**TAURI-8. A server app is a LAN server (LAN-2) with a webview admin UI.**
_Checked by: review._

- It runs the same server code as the headless shape (RUST-15, RUST-16): the same
  `api` on the LAN listener, and `admin-api` reached in-process through the bridge
  instead of on loopback.
- It starts serving when it starts, keeps serving while its window is closed
  (tray), and can be set to start with the OS (LAN-11).

**TAURI-9. Config (LAYER-3) for desktop apps:** no env. _Checked by: review._

- User settings and connection profiles live in the app's data folder.
- The webview gets public build-time config, as in core.
- The binary is public, like a client bundle, so it holds no secrets. Anything
  secret lives on a server.

**TAURI-10. Data and migrations.** The app that owns the database (a server app
or a standalone app) follows LAN-11 and RUST-9: back up, migrate at startup, refuse a
newer schema. _Checked by: review._

**TAURI-11. Updates are always signed** (the Tauri updater, with the public key in
the config). The operator publishes update channels (AGENT-6). _Checked by: review._

## Tests

**TAURI-12. §10 for Tauri:** _Checked by: review._

- The API and the admin API are tested through their `Router`s (`oneshot`).
- The client app's gateway is tested against a test server: routing, signing,
  pinning and error mapping.
- The LAN protocol is covered by LAN-12, in the `lan-pairing` crate.
- UI tests run in happy-dom with a fake bridge transport (TEST-5).

## Connectivity

Client apps are online-only, as in core: every API call goes to the server when
it's made. If the connection drops, the UI says so and doesn't accept writes until
it's back. There's no local copy of server data and no queue of pending changes.
