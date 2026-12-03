# Ordo extension: `lan` (servers on a local network)

**Version 0.2 (draft), for Ordo 0.2** · Kind: capability · Requires: Ordo core ·
Works with any server language extension, and with [`tauri`](tauri.md)

For products whose server runs on a machine in the customer's own network (an
office, a shop, a practice) instead of on the internet. These servers don't have a
CA-signed certificate or a public domain, so this extension defines how clients
trust them, how they trust clients, and how they're administered.

The rules here don't depend on the server language. Each server language
extension says how to build them (for Rust: RUST-15 and RUST-16).

---

## Shape

**LAN-1. LAN clients are native apps.** A client that talks to a LAN server over
the network is a native program, such as a Tauri client app (TAURI-1) or a CLI.
Never a browser page. _Checked by: review._

- A browser can't pin a self-signed certificate (LAN-4), so it can't tell the real
  server from a fake one.
- Signing requests (LAN-6) in page JavaScript would expose the device key to any
  script on the page.
- A browser UI is allowed only on loopback, for administration (LAN-10). A browser
  UI reachable across the network needs a CA certificate, which means the
  internet setup in core, not this extension.

**LAN-2. Three ways to run a LAN server, one codebase.** _Checked by: review._
All three serve the same product API over the same services. They differ only in
how the server is administered:

| Shape                | Admin through                                 | Typical use                                         |
| -------------------- | --------------------------------------------- | --------------------------------------------------- |
| **Headless**         | CLI subcommands                               | a machine without a desktop, run as an OS service   |
| **Browser admin**    | an admin SPA served on loopback only (LAN-10) | a desktop machine, no app install beyond the server |
| **Tauri server app** | its own webview UI, in-process (TAURI-8)      | a desktop machine, with tray and native dialogs     |

- **The admin API is never on the LAN.** It's a separate router, and only the
  admin channel of the chosen shape reaches it.
- Admin tasks (pairing, listing and revoking devices, backups, settings) are
  service methods, so every shape exposes the same ones (LAYER-2).
- **Discovery:** mDNS is optional. Entering the address by hand always works.

## Trust and identity

**LAN-3. Device trust and user identity are separate layers.** _Checked by: test._

- A client device is trusted after pairing (LAN-5).
- A user identifies on top of that, for example with a staff login or a PIN. The
  server checks both on every request (SERVER-2).
- User identity travels inside TLS, and the server validates it. PIN attempts are
  rate-limited, with a lockout.

## Protocol

**LAN-4. TLS with a pinned certificate.** _Checked by: test._

- On the LAN the server speaks **HTTPS only**. Plain HTTP is allowed only on
  loopback, behind an explicit dev flag, for tests.
- On first start, the server creates a self-signed certificate (ECDSA P-256) and
  stores it with its key in its data store. Its **fingerprint** is the SHA-256 of
  the certificate's DER encoding, as lowercase hex.
- The client pins that fingerprint during pairing. A different certificate means
  the connection is refused with a clear "server certificate changed" error.
  Re-pairing is the only way to accept a new certificate.
- Exactly one endpoint is public (unauthenticated). It returns only the program ID,
  the version and the protocol version (LAN-7).

**LAN-5. Pairing: the code never crosses the network.** _Checked by: test._

- The server shows a **pairing code** (in its admin UI or CLI): random, at least 60
  bits, from an alphabet without ambiguous characters (no `0/O`, `1/I`), grouped
  for typing (`ABCD-EFGH-JKMN`). It's masked in logs and console output by default.
- **Both sides prove they know the code.** The client sends a signed hello. The
  server answers with its fingerprint and a proof, `HMAC(K, "hello" ‖ nonce ‖ fp)`.
  The client checks that the fingerprint it saw in the TLS handshake equals `fp`,
  verifies the proof, and pins `fp`. A fake server that doesn't know the code
  can't produce the proof.
- **Use a PAKE (SPAKE2 or CPace) for the exchange.** With a plain HMAC, a fake
  server that receives one signed request can try every possible code offline. A
  PAKE allows only one online guess per attempt, so even a short code stays safe.
- **Pairing hands out a per-device credential** (a random 256-bit key, stored by
  the server per device ID). After pairing, the code isn't used for anything else.
  Each device can be revoked on its own, and a new code doesn't force every device
  to pair again.

**LAN-6. Every request is signed.** _Checked by: test._

- Headers carry a timestamp, a nonce (16 random bytes) and
  `HMAC-SHA256(key, METHOD \n PATH?QUERY \n TS \n NONCE \n hex(SHA256(body)))`.
- The server compares in constant time, and rejects requests whose clock skew is
  outside a window (10 minutes) and nonces it has already seen (remembered for the
  window, bounded in number).
- Every response carries the server's time. The client computes its clock offset
  from it and converts server-owned timestamps.

**LAN-7. Version skew is handled when connecting.** The public info endpoint
returns an integer `proto` and feature flags. If the client doesn't support the
server's protocol, it stops and says it needs updating. During a rollout, servers
support the current and the previous `proto`. API changes follow expand/contract
(SERVER-5): add endpoints and fields first, remove them once clients have updated.
_Checked by: test, review._

**LAN-8. The server sets explicit limits (SECURITY-1):** body size, concurrent requests,
open connections, header-read and request timeouts. After an authentication failure,
the connection isn't kept open. _Checked by: review._

## Clients

**LAN-9. Credentials stay in native code.** Device keys, pinned fingerprints and
user session tokens are stored in the OS keychain, or encrypted in the client's
data store. No UI layer (webview, JS) ever receives them (TAURI-7). Each saved
server is a **connection profile** (address, pinned fingerprint, device ID): user
config, never env, never built into the binary. _Checked by: review._

## Administration

**LAN-10. Browser admin is loopback-only, and still authenticated.**
_Checked by: test._

- **A separate listener bound to `127.0.0.1`** (and `::1`) serves the admin SPA and
  the admin API. It's not a route filter on the LAN listener, so a routing mistake
  can't expose admin to the network.
- **Check the `Host` header** against `localhost` / `127.0.0.1` / `[::1]` with the
  admin port. This blocks DNS rebinding, where a website makes the browser send
  requests to the loopback port under its own domain name.
- **Loopback isn't authentication.** Any local process, and any browser tab, can
  reach it. The admin signs in: with a one-time link from the CLI
  (`<server> admin-url`), or a password set on first run.
- **CSRF:** the admin session cookie is `HttpOnly` and `SameSite=Strict`, and
  state-changing requests must carry an `Origin` matching the admin origin.
- The admin SPA follows core's client rules (§7). It's one client tree,
  `client/<admin-app>/` (§2).

## Running on customers' machines

**LAN-11. The server is a long-running, self-updating service.**
_Checked by: review._

- It runs as an OS service (Windows service, systemd, launchd), or from the tray
  in a Tauri server app, and starts with the machine.
- It owns its database: it backs it up and applies migrations at startup, and
  refuses a schema newer than it knows (no downgrades). The server language
  extension says how (RUST-9).
- **Updates are signed.** The operator publishes update channels (AGENT-6). AGENT-6
  applies to publishing releases, not to customers' machines. LAN-7 covers servers
  and clients that update at different times.
- Config (LAYER-3): what isn't secret lives in a config file in the data folder;
  secrets the server generates itself (its certificate key, device keys) stay in
  its data store, never in config files or logs.

## Connectivity

LAN clients are online-only, as in core: every API call goes to the server when
it's made. If the connection drops, the client says so and doesn't accept writes
until it's back.

## Tests

**LAN-12. The protocol is security-critical (TEST-7), so it gets full coverage.**
_Checked by: review._

That includes the negative cases:

- wrong fingerprint, wrong pairing proof, wrong pairing code
- replayed nonce, clock skew outside the window, tampered body
- revoked device, unknown device
- admin API: unreachable from the LAN listener, wrong `Host`, missing or foreign
  `Origin`, no session
