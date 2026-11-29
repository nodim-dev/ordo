/** How content is addressed on the site (CORE-7: by path or slug). */

export function getDocumentRoute(path: string): string {
  if (path === "ZSORG.md") return "/";
  const extension = /^ext\/([^/]+)\.md$/.exec(path);
  if (extension) return `/ext/${extension[1]}`;
  if (path === "templates/README.md") return "/templates";
  if (path === "bootstrap/SKILL.md") return "/bootstrap";
  return `/${path.replace(/\.md$/, "")}`;
}

export function getSourceRoute(path: string): string {
  return `/source/${path}`;
}

export function getCoreSectionRoute(slug: string): string {
  return `/core/${slug}`;
}

export function getRuleAnchor(ruleId: string): string {
  return ruleId.toLowerCase();
}

export function getDocumentId(path: string): string {
  if (path === "ZSORG.md") return "core";
  return path.replace(/\.md$/, "");
}
