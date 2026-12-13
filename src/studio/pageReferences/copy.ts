/** Copy only the exact page reference: source, project, page and case (no labels, URLs, or JSON). */
export async function copyPageReference(reference: string | null): Promise<boolean> {
  if (!reference || !/^[0-9A-F]{4}-(?:MASTER|[0-9A-F]{6})-[0-9A-F]{4}-[0-9A-Z]{6}$/.test(reference)) return false;
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(reference);
      return true;
    } catch {
      // Fall through to legacy selection copy below.
    }
  }
  if (typeof document !== "undefined") {
    const input = document.createElement("textarea");
    input.value = reference;
    input.setAttribute("readonly", "");
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.appendChild(input);
    input.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(input);
    return ok;
  }
  return false;
}
