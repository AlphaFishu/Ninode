# Ninode flowchart rules

Local architecture contract for `src/studio/flows/chart/layout.ts` and `src/studio/flows/chart/FlowChart.vue`.
Design reference: Nino's NiNode component (`<NINODE_FIGMA_URL>`, read-only).

## Cards

- 196 px wide, mono type; row height 22 px; header padding 8 px; minimum card height 47 px when there are no rows.
- Header shows page name (or step label) with description underneath. With >1 exit (returns included), list one row per way out.
- Only title is ruled across the full card; row dividers start at text indent in a lighter line.
- Step kinds: `screen`, `decision`, `event`, `result`, `boundary`, `gap`.

## Arrows and grouping

1. Ports leave middle of row (or header for single exit) on right edge, enter middle of target header on left edge with open arrowhead.
2. Always left to right: any step reached from its own column moves one column right.
3. No line crosses a card: straight, single jog in gap, or free band above target row.
4. First lane is 24 px from card; lanes are 8 px apart; drop lane 26 px left of target; corner radius 8 px.
5. Every vertical stretch to a different target gets its own lane; gaps widen to fit (minimum 104 px).
6. Rows of one card sort by target row (upper first, returns last); lanes allocate outwards so lines from one card never cross.
7. Fan-in merges into one shared stem; same-column same-direction arrows to one target share a lane; one forward line and one return line per band (18 px apart); identical labels merge; doubled lines fail `tests/flow-chart-layout.test.mjs`.
8. Draw order: returns, negative, muted, normal, positive last.
9. Cut text shows in full immediately in a custom tooltip (never browser `title` delay).

## Highlight

- Step focus lights ancestors, own return, and onward path; arrow focus lights itself, ancestors of its source, and onward path from target.
- Multiple non-failing branches from a step light to their first step with dashed lines and a short dashed continuation stub, then stop.
- One highlight language: soft transparent accent tint; unfocused chart fades to ~30%.

## Deliberately not adopted

Sub-headers, indent levels, vertical pass chains inside one card, and dark/developer alternate themes.

## Recheck only when

The flow model gains a structure cards do not express, `tests/flow-chart-layout.test.mjs` fails, or someone reports a doubled line, card crossing, or premature highlight stop.
