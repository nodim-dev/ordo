# Release checklist

Followed for every release of ZSORG and its site (REPO-5). Deploying needs the
operator's explicit approval for each run (AGENT-6).

Version: <x.y.z> · Date: <YYYY-MM-DD>

## Prepare

- [ ] The version is bumped in `package.json` and in `ZSORG.md`'s header (and in
      the extensions that changed).
- [ ] `CHANGELOG.md`: `Unreleased` moved to the new version.
- [ ] `bun run check` passes on the release commit.

## Release

- [ ] `bun run build`, then deploy `dist/` to the static host (operator approval).
      `client/public/_headers` and `_redirects` set the security headers (SEC-4) and
      the SPA fallback.
- [ ] Smoke check: the introduction, a core section, an extension, a rule link
      with its preview, search, and a template file.
- [ ] Tagged: `v<x.y.z>`.
