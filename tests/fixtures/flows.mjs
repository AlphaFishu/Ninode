// Abstract flows for the chart rules. They carry no product meaning: each one
// exists to exercise a rule of the Ninode layout.
const n = (id, label, kind, column, lane = 0, options = {}) => ({
  id,
  label,
  kind,
  column,
  lane,
  status: kind === "gap" ? "gap" : kind === "boundary" ? "bounded" : "implemented",
  ...options,
});
const e = (from, to, label, tone = "normal", condition) => ({ from, to, label, tone, condition });
const flow = (id, title, nodes, edges) => ({
  id,
  title,
  summary: "",
  entryConditions: [],
  nodes,
  edges,
  sourceFeature: "fixture",
});

export const fixtureFlows = [
  // A single way forward: straight lines, labels on the line.
  flow(
    "linear",
    "Three steps in a line",
    [n("a", "Step A", "screen", 0), n("b", "Step B", "screen", 1), n("c", "Step C", "result", 2)],
    [e("a", "b", "Continue"), e("b", "c", "Done", "positive")],
  ),
  // More than one way out: one row per way, ordered by where the arrows go.
  flow(
    "branch",
    "One step, three ways out",
    [
      n("start", "Start", "screen", 0, 1),
      n("ok", "Accepted", "result", 1, 0),
      n("wait", "Waiting", "result", 1, 1),
      n("no", "Refused", "result", 1, 2),
    ],
    [
      e("start", "ok", "Accepted", "positive"),
      e("start", "wait", "Pending"),
      e("start", "no", "Refused", "negative"),
    ],
  ),
  // Arrows into one step join one stem; the same text is written once.
  flow(
    "fan-in",
    "Three ways into one step",
    [
      n("a", "Entry A", "screen", 0, 0),
      n("b", "Entry B", "screen", 0, 1),
      n("c", "Entry C", "screen", 0, 2),
      n("join", "Shared step", "screen", 1, 1),
      n("end", "End", "result", 2, 1),
    ],
    [
      e("a", "join", "Open"),
      e("b", "join", "Open"),
      e("c", "join", "Open"),
      e("join", "end", "Finish", "positive"),
    ],
  ),
  // A step in the way: the arrow travels in the band above the target's row.
  flow(
    "blocked",
    "An arrow with a step in its way",
    [
      n("a", "Start", "screen", 0, 0),
      n("b", "Middle", "screen", 1, 0),
      n("c", "End", "result", 2, 0),
      n("d", "Side", "screen", 1, 1),
    ],
    [
      e("a", "b", "Next"),
      e("b", "c", "Next", "positive"),
      e("a", "c", "Skip", "muted"),
      e("a", "d", "Detour"),
      e("d", "c", "Rejoin"),
    ],
  ),
  // Returns: dotted, quiet, one return line per target.
  flow(
    "returns",
    "Retry and start over",
    [
      n("form", "Form", "screen", 0, 0),
      n("check", "Check", "decision", 1, 0),
      n("done", "Done", "result", 2, 0),
      n("error", "Error", "screen", 2, 1),
    ],
    [
      e("form", "check", "Submit"),
      e("check", "done", "Valid", "positive"),
      e("check", "error", "Invalid", "negative"),
      e("error", "form", "Try again"),
      e("done", "form", "Start over"),
    ],
  ),
  // A step reached from its own column moves right: arrows never point sideways.
  flow(
    "same-column",
    "A step reached from its own column",
    [
      n("a", "Start", "screen", 0, 0),
      n("b", "Choice", "decision", 1, 0),
      n("c", "Detail", "screen", 1, 1),
      n("d", "End", "result", 2, 0),
    ],
    [e("a", "b"), e("b", "c", "More"), e("b", "d", "Finish", "positive"), e("c", "d", "Finish")],
  ),
  // Everything at once, with every step kind, a taken slot and long text.
  flow(
    "dense",
    "Branches, an outside party, a gap, returns and fan-in together",
    [
      n("entry", "Entry", "screen", 0, 1),
      n("choose", "Choose a path", "decision", 1, 1),
      n("path-a", "Path A with a name long enough to wrap onto two lines", "screen", 2, 0),
      n("path-b", "Path B", "screen", 2, 1, { detail: "Longer explanation kept out of the card." }),
      n("path-c", "Outside party", "boundary", 2, 2),
      n("review", "Review", "screen", 3, 1),
      n("submit", "Submit", "event", 4, 1),
      n("ok", "Accepted", "result", 5, 0),
      n("pending", "Waiting", "result", 5, 1),
      n("failed", "Refused", "result", 5, 2),
      n("cancel", "Left", "result", 3, 3),
      n("missing", "Not specified", "gap", 4, 3),
    ],
    [
      e("entry", "choose"),
      e("choose", "path-a", "Option A"),
      e("choose", "path-b", "Option B"),
      e("choose", "path-c", "Handled elsewhere", "muted"),
      e("path-a", "review", "Continue"),
      e("path-b", "review", "Continue"),
      e("path-c", "review", "Returned"),
      e("review", "submit", "Confirm"),
      e("submit", "ok", "Accepted", "positive"),
      e("submit", "pending", "Waiting"),
      e("submit", "failed", "Refused", "negative"),
      e("failed", "review", "Try again"),
      e("pending", "ok", "Resolved", "positive"),
      e("review", "cancel", "Leave", "muted"),
      e("cancel", "missing", "What happens next is not specified"),
    ],
  ),
];
