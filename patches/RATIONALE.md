# Dependency patches

Every file in `patches/`, and every version override (`overrides` in
`package.json`), is listed here (REPO-2). Check the removal criterion every time
the dependency is updated. Never drop a patch without checking it.

## ws override

- **Override:** `"ws": "^8.23.0"` in `package.json` `overrides`
- **Why:** `miniflare`, which `wrangler` uses for `wrangler dev`, pins
  `ws@8.21.0` exactly. That version has a high-severity advisory: unbounded
  automatic pong responses can exhaust memory. Only the local dev server is
  affected; nothing from `ws` ships with the site. 8.21 to 8.23 is a minor
  update.
- **Upstream:** https://github.com/advisories/GHSA-37g9-w4hg-h9qr
- **Remove when:** a `wrangler` update brings a `miniflare` that no longer pins
  `ws` below 8.23.0 (`bun info miniflare@latest dependencies.ws`), and
  `bun run audit` is clean without the override.
