import type { ContentFile } from "./entity";

/** A small but complete content folder: core with two sections, and two extensions. */
export function buildContentFiles(overrides: Record<string, string> = {}): ContentFile[] {
  const files: Record<string, string> = {
    "ZSORG.md": `# ZSORG: test

**Version 0.1 (draft)**

Intro text.

| Extension | Kind |
|---|---|
| [\`alpha\`](ext/alpha.md) | language |
| [\`beta\`](ext/beta.md) | platform |

---

## 1. Principles

1. **Dependencies point inward.** The domain never depends on edges.
2. **Each concept lives in one place.** Defined once.

> **Opinion (PRIN-2): one place is enough.** Copies drift.

---

## 2. Layers

**LAYER-1.** Imports **must** follow the table. See PRIN-1 and §1. *Checked by: lint.*

**LAYER-2. Edges are thin.** Handlers delegate (LAYER-1). P-256 and D1 are not rules.
*Checked by: review.*

- a list item
- another one

> **Opinion: thin edges are testable.** Logic in services is easier to test.

See [the alpha extension](ext/alpha.md#alpha-1) and [principles](#1-principles).
`,
    "ext/alpha.md": `# ZSORG extension: \`alpha\`

**Version 0.1 (draft), for ZSORG 0.1** · Kind: language · Requires: ZSORG core ·
Works with [\`beta\`](beta.md)

---

## Basics

**ALPHA-1. Alpha binds LAYER-1.** Follow LAYER-2 too. *Checked by: lint, review.*
`,
    "ext/beta.md": `# ZSORG extension: \`beta\`

**Version 0.1 (draft), for ZSORG 0.1** · Kind: platform · Requires: ZSORG core + [\`alpha\`](alpha.md)

## Use

**BETA-1. Beta needs alpha.** See ALPHA-1. *Checked by: review.*
`,
    "templates/README.md": "# Templates\n\nCopy [AGENTS.md](AGENTS.md).\n",
    "templates/AGENTS.md": "# AGENTS.md\n\n<placeholder>\n",
    "templates/.agents/rules/layers.mdc":
      "---\ndescription: Layers\n---\n# Layers\n\nFollow LAYER-1 (§2).\n",
    ...overrides,
  };
  return Object.entries(files).map(([path, text]) => ({ path, text }));
}
