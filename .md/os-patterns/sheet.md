# Sheet (half and full)

## Real behaviour

Source: Apple Human Interface Guidelines, WWDC25 (iOS 26 Liquid Glass sheets) and Material 3,
from known guidance; not re-read against iOS 27 on 2026-12-06. Check before relying on an exact
value.

- **iOS 26/27**: rises from the bottom over a dimmed screen; snaps to detents (medium ≈ half,
  large); grabber 36 × 5 just under the top edge. Below full height the sheet floats inset from
  the screen edges with corners concentric to the display; at full height it attaches to the
  sides and bottom and stops just under the status bar. Drag between detents, drag down to
  dismiss; dragging the content first expands the sheet to its largest detent, then scrolls.
  The keyboard pushes the sheet up; a half-height sheet whose field takes the keyboard rises to
  full height. Without a design system's own dim, the screen behind dims 20% black (measured,
  iOS 26.3). An edge swipe does not close a sheet.
- **Android** (Material 3 bottom sheet): edge-attached, drag handle 32 × 4 in a 48 dp band, scrim,
  swipe down or system back dismisses. Default scrim 32% black.
- Action buttons sit in a footer pinned to the sheet's bottom, above the home indicator, in the
  sheet's fill; content scrolls above the footer.

## The platform does

`src/platform/app/AppSheet.vue`, with open sheets tracked in `src/platform/app/sheetStack.ts`:

- Renders inside the phone (`device-sheet-host`) over the tab bar; the screen behind is inert.
- `detents`: `"content"` (fits its content, default), `"medium"`, `"large"`; opens at the
  smallest. Drag from the grabber, header or content with velocity snap; drag down, scrim tap,
  Escape or Android back (also on a first screen) dismisses unless `dismissible` is false.
- iOS inset vs attached shape: partial/half-sheets float `8px` from left/right and `8px` above the screen bottom, the Home Indicator drawn dark over the sheet's foot (iOS 26.3 simulator, measured 2026-12-11; the earlier 23 px gap with a light indicator below the card was not the real shape); at full height (`large`), the sheet attaches edge-to-edge to `bottom: 0` with dark Home Indicator clearance inside its bottom safe area. Android uses the Material 3 handle and edge-attached shape; scrim fades with height.
- The sheet is measured and placed below the screen before it animates, so even its first opening
  rises in its final shape (no inset or height flicker; owner, 2026-12-07).
- A sideways drag inside a sheet goes to the rail under it, not the sheet.
- Footer slot pinned at the bottom. Home-indicator clearance and the design system's own bottom
  padding overlap (the larger wins), so a design's bottom spacing is kept and never sits under
  the home indicator.
- The sheet area ends at the keyboard's top edge.
- Fill, top radius, scrim and shadow come from the design contract (`surface`, `radius.sheet`,
  `scrim`, `shadow.overlay`, `line-strong` for the grabber).

## A design system does

Its `Sheet` wraps `AppSheet` and draws only its header and content (its own spacing and type);
it passes `detents` through. The close button (`×`) always sits on the right side of the sheet
header for every kind of sheet (owner, 2026-12-08). `SheetActions` goes in the footer slot.

## A screen does

Use the design system's `Sheet`; pick `detents` (`['large']` for a full-screen task such as
filters); put actions in the footer slot. Never a sheet of its own.

## Never

- A sheet drawn as a page element with `position: fixed`; safe-area padding inside sheet
  content; actions in the scroll flow of a sheet.
- Scaling the screen behind into a card at full height: the owner judged it wrong (it reads as
  the app being dragged away to the home screen; 2026-12-06).

## Not built yet

Nested sheets (a sheet over a sheet) are tracked but not styled as a stack; checked only one at a
time. A keyboard inside a sheet is wired (the sheet area ends at the keyboard) but no shipped
sheet has a text field, so it is not yet seen working.


## Content inside a sheet (owner, 2026-12-10)

A design system's sheet pads its own body: left and right by the screen margin
(`--app-screen-margin`), as the two reference systems do in their `Sheet.vue`. So anything placed
inside a sheet sets **no left or right padding of its own**; it keeps only its top and bottom
spacing. Padding twice squeezes the content narrower than the page behind it.

## Recheck only when

`AppSheet.vue`, `sheetStack.ts`, a design system's `Sheet` or `SheetActions`, or
`device-sheet-host` changes.
