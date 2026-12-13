/**
 * What to tell the designer after a trigger ran, judged by what the phone did, whatever product
 * the trigger belongs to. Nothing when the phone did what the card promised.
 *
 * - `opensPage`: the card sits under "Next page trigger".
 * - `moved`: the phone is on another page than before the run.
 * - `touched`: anything at all changed on the phone's screen.
 */
export function triggerReport(opensPage: boolean, moved: boolean, touched: boolean): string | null {
  if (moved) return null;
  if (!touched) return "Nothing happened on the phone";
  return opensPage ? "No page opened" : null;
}
