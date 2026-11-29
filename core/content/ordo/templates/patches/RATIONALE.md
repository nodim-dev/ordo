# Dependency patches

Every file in `patches/` is listed here (REPO-2). Check the removal criterion
every time the patched package is updated. Never drop a patch without checking it.

## <package>@<version>

- **File:** `patches/<package>@<version>.patch`
- **Changes:** <what the patch does, in one or two sentences>
- **Why:** <the bug or gap it works around, and what breaks without it>
- **Upstream:** <issue or PR link>
- **Remove when:** <a checkable condition, for example "upstream releases the fix
  from <PR>, and <test> passes without the patch">
