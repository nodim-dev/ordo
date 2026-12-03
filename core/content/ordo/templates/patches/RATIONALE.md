# Dependency patches

Every file in `patches/`, and every version override (`overrides` in
`package.json`, `[patch]` in `Cargo.toml`), is listed here (REPO-2). Check the removal criterion
every time the patched package is updated. Never drop a patch without checking it.

## <package>@<version>

- **File:** `patches/<package>@<version>.patch`
- **Changes:** <what the patch does, in one or two sentences>
- **Why:** <the bug or gap it works around, and what breaks without it>
- **Upstream:** <issue or PR link>
- **Remove when:** <a checkable condition, for example "upstream releases the fix
  from <PR>, and <test> passes without the patch">

## <package> override

- **Override:** `"<package>": "<range>"` in `package.json` `overrides`
- **Why:** <which dependency pins which version, and what's wrong with it>
- **Upstream:** <advisory, issue or PR link>
- **Remove when:** <a checkable condition, for example "<dependency> no longer
  pins <package> below <version>, and `bun run audit` is clean without it">
