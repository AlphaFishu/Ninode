export { readAtPath } from "../../platform/app/dataPath";

/**
 * Writes `value` at a dotted path ("guest.name") inside the test data, making the objects on the
 * way. Shared by the Console's Data tab, the profile values and the Inspector.
 *
 * A path naming `__proto__`, `constructor` or `prototype` is refused: it would reach the shared
 * prototype every object inherits from rather than the data (GitHub's code scan, 2026-12-13).
 */
export function setAtPath(root: Record<string, unknown>, dotted: string, value: unknown): boolean {
  const parts = dotted.split(".");
  for (const part of parts) {
    if (part === "__proto__" || part === "constructor" || part === "prototype") return false;
  }
  let target = root;
  for (const part of parts.slice(0, -1)) {
    const next = target[part];
    if (!next || typeof next !== "object") target[part] = {};
    target = target[part] as Record<string, unknown>;
  }
  target[parts[parts.length - 1]] = value;
  return true;
}
