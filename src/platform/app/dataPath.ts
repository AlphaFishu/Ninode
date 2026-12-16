/**
 * Reads a dotted path ("guest.name") from a plain data record.
 * Refuses prototype-chain keys (`__proto__`, `constructor`, `prototype`).
 */
export function readAtPath(obj: Record<string, unknown>, dotted: string): unknown {
  return dotted.split(".").reduce<unknown>((acc, key) => {
    if (key === "__proto__" || key === "constructor" || key === "prototype") return undefined;
    if (acc && typeof acc === "object" && Object.prototype.hasOwnProperty.call(acc, key)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}
