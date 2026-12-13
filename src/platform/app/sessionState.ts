/**
 * An app's picks outside its test data (the flight opened, the listing picked), as the studio
 * needs them: cleared on a fresh start, and kept per branch so Master and each project come back
 * with their own (owner, 2026-12-13). Give it the app's reactive session object and its clear.
 */
export function sessionStateOf<T extends object>(session: T, clear: () => void) {
  return {
    clear,
    save: (): unknown => JSON.parse(JSON.stringify(session)),
    restore(saved: unknown) {
      clear();
      if (saved && typeof saved === "object") Object.assign(session, saved);
    },
  };
}
