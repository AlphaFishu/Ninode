# Screen: safe areas, fill, seams

## Real behaviour

- iOS and Android draw the status bar over the top of the app and the home indicator (or gesture
  bar) over the bottom. The app's surfaces run edge to edge under both; content and controls
  stay inside the safe area.
- A screen always fills the display. Short content does not leave the page colour floating.

## The platform does

- Status bar and home indicator from `src/platform/os/`; insets from the design system's
  `device.safeTop` / `device.safeBottom`.
- Normal root screens have no solid status-bar background cap: the scroll viewport starts at `top: 0` with `safeTop` top padding so content sits below the status bar at rest and scrolls seamlessly through underneath it. Root screens with a locked sticky top header declare `chrome: { stickyHeader: true }` so the status-bar area takes the sticky header's fill; pushed screens get the top bar with the status bar inset (`DevicePreview.vue`).
- Every page root fills the screen height (`.device-page-slot > :only-child` grows), so a page can
  push content down with flex (chat, empty states, a bottom-aligned button group).
- The phone screen itself never scrolls (`overflow: clip`); only the page scroll area does.
- The keyboard inset shrinks the app (border-box), it never pushes the app past the screen.
- Touch (`usePhoneDragScroll.ts`): the mouse acts as a finger. Press and drag scrolls whatever
  scrolls under the pointer, sideways rails included; the direction locks on the first move; a
  flick glides and slows like iOS (capped at a phone's top fling speed); a tap on a gliding list
  only stops it; a drag never counts as a tap. Any element with `overflow-x/y: auto` that
  overflows qualifies, so no per-screen marker is needed (`data-drag-scroll` is now redundant).
  Trackpad and wheel follow the same rule: one axis per gesture (a vertical flick never moves a
  sideways rail), scrolled on the main thread so a sticky header never wobbles against the
  content, and only what is under the pointer scrolls (owner, 2026-12-07).
- **Paged swipe.** A sideways rail with `scroll-snap-type: x mandatory` whose pages are at least
  70% of its width is a pager: a drag follows the finger, then lands on exactly the next or
  previous page (a short drag springs back). Pages may be narrower than the rail so the
  neighbours peek in at the edges; one page's travel is the distance between two pages
  (`usePhoneDragScroll.ts`). Reference: the Meridian v2 pass wallet (owner, 2026-12-08).
- **Toast.** `studio.showToast(title)` shows a short message above the bottom bar for its
  `duration` (4 s), then it fades away over a visible moment (420 ms); it never just disappears.
  The design system's `Toast` receives `title` and `duration` and may emit `dismiss` from a close
  button (`studio.dismissToast()`). Reference: Meridian v2 (rounded box, draining time bar, close
  button) (owner, 2026-12-08).
- **Camera in use.** While a screen shows the live camera it calls
  `studio.os.setCameraInUse(true)` (and `false` when it leaves): the status bar shows the OS
  camera dot, green, in the island on iOS and at the top right on Android (owner, 2026-12-08).

## A screen does

- One root element. Lay out with flex or grid inside it; to stack content at the bottom use
  `justify-content: flex-end` or give the spacer `flex: 1`.
- Use contract names only (`var(--app-screen-margin)`, `var(--app-space-*)`), see the design
  contract.
- A rail or carousel: `overflow-x: auto` and nothing else; touch drag comes with it. Mark an area
  that handles its own drags (a map pane) with `data-no-drag-scroll`.

## Never

- `min-height: 100%` / `100vh` on a page root (the slot already fills; percentages of a
  min-height parent do not resolve).
- `margin: auto` spacers on text elements: design-system resets win over them. Use a flex spacer.
- Padding for the status bar or home indicator inside a page; `position: fixed` anything.
- Two stacked surfaces of the same colour drawn separately (top bar + cap, bar + spacer): the
  fractional phone zoom shows a 1px seam between them. One surface per zone, extended under the
  inset.
- A light background on `.device-viewport`: its rounded clip blends that colour into the corner
  pixels, which showed as a 1px white rim over a scrim or dark status bar. It stays black, like a
  real display edge.
- Removing the display border ring (`.device-frame::after`, black, overlapping the screen by 2px).
  Content fills bled through the antialiased rounded clip at fractional zoom as a 1px light line
  even with a black viewport; the ring covers the seam whatever the cause (owner, 2026-12-07).
- A cut-out faked by painting a shape in the background colour (a dot for a ticket notch, a ring
  for a notch in a bar). It shows the moment the background is a photograph, a gradient or another
  screen. Cut the real shape with a mask, and use `filter: drop-shadow()` so the shadow follows it.
  Reference: the Meridian v2 boarding pass and pass wallet (owner, 2026-12-08).
- A toast that looks like a button (a pill in the action colour): a toast is a message box.
- A "camera on" or "live" label drawn inside the app: the OS camera dot already says it.
- Studio test choices drawn as app controls (for example a switch for what a scanner is pointed
  at): put them in the pack's journey conditions (`journeyChoices`) and read
  `studio.sceneJourney` (owner, 2026-12-08).
- `:hover` states anywhere inside the phone (design-system components, product screens, or mock OS
  surfaces): a phone is touch-only and has no hover — only pressed (`:active`) states (owner rule,
  2026-12-06). Keep `:hover` strictly for desktop workbench chrome.

## Not built yet

- Seam-free zoom: the phone renders at a fractional scale; seams between separately painted
  strips can still show at some zoom levels.

## Recheck only when

Device insets, the phone zoom, or the page slot in `DevicePreview.vue` change.

## The phone's body

- The body around the display is the Platform's (`src/platform/device/device-preview.css`): a metal
  band that catches the light, a black glass border, and side buttons where that platform has
  them (iPhone: action and two volume buttons left, side button right; Android: power and volume
  right). It is plain CSS, not device artwork, so it ships.
- The display never changes size. The body reaches `BODY_INSET` (12) past it on every side
  (`previewScale.ts`), and its corners follow the display's own roundness: `DeviceDef.radius`,
  set per device in `src/platform/app/devices.ts` (iPhone 15 / 16 is 55, Galaxy S24 is 32).
- A page never draws to the display's corners: content there is clipped by the rounded display,
  as on the phone. Keep to the safe areas (owner, 2026-12-10, replacing the earlier thick dark
  border: "instead of cheap phone").
