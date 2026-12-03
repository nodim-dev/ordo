declare module "virtual:ordo/spec" {
  const spec: import("@/core/spec/entity").SpecIndex;
  export default spec;
  /** Page bodies by route, each in a chunk of its own. */
  export const bodies: Record<string, () => Promise<{ default: import("hast").Root }>>;
  /** Source file texts by route, each in a chunk of its own. */
  export const sourceTexts: Record<string, () => Promise<{ default: string }>>;
}
