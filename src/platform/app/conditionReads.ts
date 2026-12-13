/**
 * Which event condition sets a page's own code acts on, read from its source (owner, 2026-12-12:
 * a condition is listed only on the page it changes, in every app).
 *
 * - `sets`: the sets it names, through `studio.conditionIn("set")` or an operation's
 *   `scope: "set"` (the outcome is read when its action runs).
 * - `ownSet`: it reads `studio.sceneJourney`, the set of the page it is or stands in for.
 *
 * The Test panel lists these on a page a project adds, which no product can declare, and
 * `check:packs` holds a product's declared pages to the same reading.
 */
export function conditionReads(source: string): { sets: string[]; ownSet: boolean } {
  const sets: string[] = [];
  const add = (set: string) => {
    if (!sets.includes(set)) sets.push(set);
  };
  for (const m of source.matchAll(/\bconditionIn\(\s*["'`]([a-z0-9][a-z0-9:-]*)["'`]\s*\)/g)) add(m[1]);
  for (const m of source.matchAll(/\bscope:\s*["'`]([a-z0-9][a-z0-9:-]*)["'`]/g)) add(m[1]);
  return { sets, ownSet: /\bsceneJourney\b/.test(source) };
}
