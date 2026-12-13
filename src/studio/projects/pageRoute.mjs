const slugPattern = /^[a-z0-9][a-z0-9-]*$/;
const pagePattern = /^pages\/(new|forks)\/([a-z0-9][a-z0-9-]*)\.vue$/;

/** @param {string} slug @param {unknown} filename */
export function projectPageRoute(slug, filename) {
  if (!slugPattern.test(slug) || typeof filename !== "string") return null;
  const match = pagePattern.exec(filename);
  if (!match) return null;
  const [, folder, name] = match;
  const kind = folder === "new" ? "new" : "fork";
  const id = kind === "new" ? `p.${slug}.${name}` : name;
  return { kind, id, name };
}
