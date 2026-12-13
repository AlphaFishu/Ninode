# Navigation: top bar, push and back, tab bar

## Real behaviour

Source: Apple Human Interface Guidelines and Material 3, from known guidance; not re-read against iOS 27 on 2026-12-06. Check before relying on an exact value.

- **Push.** A detail screen slides in over its parent (iOS: from the right with parallax; Android:
  shared-axis). It has a top bar with a back control; the system back gesture works (iOS left
  edge; Android either edge).
- **Continuation (`chrome.continues: "<group>"`).** Steps of one task that share the same top bar
  (a booking's Travellers, Seats, Extras, Review: the same trip line and step row) are one page
  continuing, not new pages. Next and Back between them do not slide: the bar stays where it is
  and the content changes in place with a short cross-fade, the same placeholder filled anew. Give
  every such step the same group name; a page whose top bar differs (Flight results before them)
  still pushes. Never: a right-to-left slide between pages whose bars are drawn the same (owner,
  2026-12-10).
- **Modal (`chrome.presentation: "modal"`).** Focused task flows rise vertically from the bottom
  (iOS cover sheet; Android Material 3 vertical modal) and show a close (`×`) button in
  `NavHeader` instead of a back chevron. Dismissing slides vertically back down.
- **Search expand (`chrome.presentation: "expand"`).** The tapped search bar
  (`data-expand-origin`) grows into a card over a frosted copy of the screen behind (it stays
  visible, blurred and lightened; never a solid white takeover). Open (420 ms, decelerating):
  the frost fades in, then the card (`data-expand-target`) grows from the bar's outline by a clip
  and a move, laid out once at full size; its field row (`data-expand-anchor`) copies the bar's
  build so the bar seems to become the card. `data-expand-fade` parts settle in late, the bottom
  bar rises, and `data-expand-autofocus` is focused when the motion ends. Close reverses it: parts
  fade, the card shrinks back into the bar while the frost clears, then fades into the real bar. The page fills only the space
  above its bottom bar; the card scrolls inside itself. The screen behind is its own layer, so its
  tab bar never draws over the overlay with the keyboard down. Never: solid white takeover, floating
  gradient bottom bars, ghost copies of the bar, width/height animation (content reflows every
  frame) (owner, 2026-12-07).
- **Collapsing large title (`chrome.collapsingHeader: true`).** Root screens with a large heading
  (`Profile`, `Trips`, `Wishlists`, `Messages`) reserve a solid status-bar cap and receive a live
  `--app-header-collapse` (`0` → `1`) scroll progress variable so their sticky header scales down
  cleanly and reveals a hairline border instead of scrolling text under the status bar.
- **Top bar.** iOS 26: 54 pt bar (44 before iOS 26), Back and actions in 44 pt circles 16 pt
  from the edge, title centred; a large title collapses into it on scroll; a
  hairline and material appear only once content scrolls under it. Android Material 3: 64 dp
  bar, 48 dp icon buttons 4 dp from the edge, title left-aligned by default; on scroll the bar changes container colour, no hairline.
  iOS 26/27 draws bar buttons as Liquid Glass; the behaviour is the same.
- **Title.** A detail screen is titled with its subject: the contact in a chat, the item on a
  detail page.
- **Tab bar.** Only on root destinations. Its fill runs down through the home-indicator area.
  iOS keeps it on pushed screens by default; apps hide it for focused tasks (chat, checkout,
  full-screen media). Android 15 is edge to edge: the navigation bar fill also runs under the
  gesture bar.
- **Tab bar size (measured 2026-12-10).** iOS: the system tab bar is 49 pt above a 34 pt
  home-indicator strip, 83 in all. The iOS 26.3 simulator's floating Liquid Glass bar is a 62 pt
  pill, 16 pt off the bottom and 19 pt off each side, 78 pt from its top to the screen edge.
  Android: Material 3 Expressive navigation bar 64 dp (the older baseline 80 dp) above the 24 dp
  gesture inset. iPhone SE has no strip (home button).

## The platform does

- Gives every design system's NavHeader `--app-nav-height` (iOS 54, Android 64), `--app-nav-button`
  (44, 48) and `--app-nav-inset` (16, 4); a NavHeader uses them and never sizes itself.
- Gives every design system's TabBar its height as `--app-tab-bar-height` (iOS 49, Android 64) and
  puts the phone's own bottom strip under it (`DeviceDef.safeBottom`: Face ID iPhones 34, SE 0,
  Android 24). A TabBar sets `height: var(--app-tab-bar-height)` and never sizes itself.
- Routes in `rootScreens` show the tab bar; pushed routes hide it and get `NavHeader` with back
  plus the system back gesture. Routes with `chrome.presentation: "modal"` rise vertically from the
  bottom and pass `canClose` (`×`) to `NavHeader` instead of `canBack`.
- `usePageTitle(() => name)` (`src/platform/app/usePagePresentation.ts`) titles the top bar from
  live data until the next navigation.
- The keyboard covers the tab bar while it is up.

## A screen does

- A detail view (thread, item, settings page) is its own pushed route, entered with
  `studio.navigate(id, true)` from a pack action, never an in-page toggle on a tab.
- Title it with `usePageTitle` when the subject is data.

## Never

- A back button, header or avatar row drawn inside the page content: the top bar owns them.
- A tab bar inside a page, or a page that hides/shows the platform tab bar itself.

## Not built yet

- Android left-aligned title: design systems draw one centred header for both platforms.
- A route that keeps the tab bar when pushed.

## Recheck only when

Routing, `NavHeader` or tab bar placement in `DevicePreview.vue` changes.
