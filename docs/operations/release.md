# Release checklist

Followed for every release of Ordo and its site (REPO-5). Deploying needs the
operator's explicit approval for each run (AGENT-6).

Version: <x.y.z> · Date: <YYYY-MM-DD>

## Prepare

- [ ] The version is bumped in `package.json` and in `ORDO.md`'s header (and in
      the extensions that changed).
- [ ] `CHANGELOG.md`: `Unreleased` moved to the new version.
- [ ] `bun run check` passes on the release commit.
- [ ] `bun run audit` reports no vulnerabilities, or each one is fixed or written
      down with why it can wait (REPO-1).

## Release

- [ ] `bun run deploy` (operator approval): builds, then uploads `dist/` to the
      `ordo` Cloudflare Worker (`wrangler.jsonc`). Needs `wrangler login` once.
      `client/public/_headers` sets the security headers (SECURITY-4); the Worker
      serves `index.html` for unknown paths. A bad deploy is undone with
      `wrangler rollback`.
- [ ] Smoke check on https://ordo.nodim.hu: the introduction, a core section, an extension, a rule link
      with its preview, search, and a template file.
- [ ] Tagged: `v<x.y.z>`.
