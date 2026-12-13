# Navigation

How the phone moves between pages and remembers where it has been. Code: `engine/navigation/`
(`router.ts`, `checkpoints.ts`, `returnBoundary.ts`, `scrollMemory.ts`), `engine/packs.ts` (which
pages exist), `engine/usePrototypeStudio.ts` (wires them into the context).

## Which pages exist

`createPackRouteRegistry` (`packs.ts`) reads one product pack: its `rootScreens` are the tabs
(`isRoot` is true on them; the tab bar shows only there), then every route of every `domain`. A
project's own pages are added while it is open. `allRoutes` lists them all; `routeTitle`,
`routeChrome` and `activeComponent` describe the page in front. `resolveActivePack` picks the
product and its design system (the `starter` one if the named one is missing).

A route's `chrome` says how the OS dresses it (status bar light or dark, header that sticks or
collapses, `presentation` push / modal / expand). `setPageChrome` lets a page change its status bar
while it shows (a dark variant); it never outlives the page.

## Moving

One page is in front (`route`), on top of a stack of where it came from (`history`);
`previousRoute` is the one before.

| Call | What happens | Animation |
| --- | --- | --- |
| `navigate(route)` | Pushes the page on the stack | push |
| `navigate(route, false)` | Replaces the page in front (tab changes, redirects) | none |
| `back()` | Pops one page. On a page opened alone (a link, Go to screen, a refresh) it goes to Home instead; on Home it does nothing and returns false | pop |
| `returnToRoute(route)` | Drops everything above that page in the stack; if it is not in the stack, goes there fresh | pop |
| `captureReturn(name)` then `closeTo(name)` | Remembers where a multi-step flow was entered, then returns there in one move, discarding the flow's steps (a Close button). With nothing captured, `closeTo` goes Home | pop |
| `dispatchAction(action)` | What a page or a design-system part emits instead of calling the router: `navigate`, `back`, `close`, `toast` are handled here; any other id goes to the product's own `actions`, and one nothing handles is reported to the designer ([product-pack.md](product-pack.md)) | as above |

- An unknown route falls back to the product's home page; it never throws.
- Asking for the page already in front does nothing.
- `markStepCompleted(key)` / `isStepCompleted(key)` let a page remember that a step was done, for
  the session; Clear cache (all) forgets them.

## The address

With `syncHash`, the page in front is the address's hash (`#/<route>`): a push adds a browser
history entry, everything else replaces it. Typing or following an address navigates to it. A
project page named in the address before the project had loaded is opened once it exists
(`syncFromHash`). The address also carries the product, the view and the open project
([../workbench/shell.md](../workbench/shell.md), "A refresh keeps the place").

## What each move also does

Every move, before it happens (`onBeforeNavigate`): cancels work in flight (the request counter
goes up, see [actions-and-data.md](actions-and-data.md)) and records a **checkpoint**. After it
(`onNavigate`): the page's popup state returns to `normal`, and its custom title, home-indicator
claim and design notice are cleared.

- **Checkpoints** (`checkpoints.ts`): the last 100 places (page, stack, popup showing).
  `previousStep()` goes back one checkpoint, and `canPreviousStep` says whether there is one. It
  restores **where** you were, never data, and never replays an action.
- **Scroll memory** (`scrollMemory.ts`, used by `DevicePreview.vue`): leaving a page for a deeper
  one remembers its scroll and that of every scroller inside it; coming back restores them. A page
  is mounted afresh when returned to, so inner scrollers are found again by position.

## Sessions

`runFromStart()` goes to the start page with data and conditions intact. `refreshPage()` remounts
the page in front. `clearCache(scope)` also resets navigation to the start page. Each raises
`runRevision`, which is part of every screen's key, so the page is built again from nothing.
`startRoute` / `setStartRoute` choose the start page (a project's setup can set it). What each
reset clears: [../workbench/profiles-and-resets.md](../workbench/profiles-and-resets.md).

## Recheck only when

A navigation call, the checkpoint or scroll rule, or how the address is written changes.
