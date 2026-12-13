# Motion and transitions

How anything moves on the phone, and who decides it. Code: `device/DevicePreview.vue` (page
transitions, toast), `engine/navigation/router.ts` (which transition), `engine/usePrototypeStudio.ts`
(`transitionName`), `app/AppSheet.vue` (sheet), `os/OsKeyboard.vue` (keyboard),
`engine/previewData.ts` (motion paused during a data edit).

## The rule

The OS decides how a page arrives and leaves; a design system never does. A design system sets
only the **speed and curve of its own components** through contract tokens. A page never writes a
page transition, a sheet animation or a keyboard animation.

## How a page change is animated

1. Navigation sets one word, the transition: `router.ts` writes `transitionName` on every move.
   `navigate(route)` gives `push`; `navigate(route, false)` (replace) gives `none`; `back()`,
   `returnToRoute()`, `closeTo()` and Previous step give `pop`; Run from start and Clear cache give `none`.
2. The engine refines it by how the page is presented (`AppChrome.presentation` on the route:
   `"push"` by default, `"modal"`, or `"expand"`): opening a modal page gives `modal-open` and
   leaving it `modal-close`; an expand page gives `expand-open` / `expand-close`. A push or pop
   between two pages with the same `AppChrome.continues` group gives `continue`: steps that share
   one top bar change in place (`.md/os-patterns/navigation.md`, Continuation).
3. The phone turns the word into the OS's own motion (`pageTransitionName` in `DevicePreview.vue`):
   `nav-ios-…` on iOS, `nav-md-…` on Android. Anything that is not a push, pop or modal is a `tab` change.

| Move | iOS | Android |
| --- | --- | --- |
| Push | New page slides in from the right over 350 ms; the old one slides 28% left and dims | Slides with a fade over 320 ms (shared axis) |
| Pop (back) | The reverse, 320 ms | The reverse |
| Tab change, replace | 120 ms cross-fade | Fade-through |
| Continue (steps sharing one top bar) | 120 ms cross-fade, the bar still; forward and back | Fade-through |
| Modal open / close | Rises from the bottom, 360 ms, and falls back | Its own rise and fall |
| Expand open / close | The page grows out of the bar that was tapped (`data-expand-target`, `data-expand-anchor`); driven by script, not CSS, and the screen underneath stays mounted | Same |

- The curves are fixed per OS in `DevicePreview.vue` (iOS `cubic-bezier(0.32, 0.72, 0, 1)`,
  Android emphasized `cubic-bezier(0.05, 0.7, 0.1, 1)`). They are not tokens and not themable.
- **Reduced motion:** with the system setting on, every page transition and the toast collapse to an
  instant change (`prefers-reduced-motion` blocks in `DevicePreview.vue`).
- Leaving a page for a deeper one remembers its scroll; coming back restores it (see
  [navigation.md](navigation.md)).

## Other motion the OS owns

- **Sheet** (`AppSheet.vue`): snaps between its heights in 400 ms on one curve, follows the finger
  while dragged, and is not animated while it is first placed. Rules: [../os-patterns/sheet.md](../os-patterns/sheet.md).
- **Keyboard** (`OsKeyboard.vue`): slides up in 280 ms and the page's bottom padding moves with it
  in the same time, so content and keyboard travel together. Rules: [../os-patterns/keyboard.md](../os-patterns/keyboard.md).
- **Toast** (`DevicePreview.vue`): rises in about 240 ms, fades out over 420 ms; it never just
  disappears. Rules: [../os-patterns/feedback.md](../os-patterns/feedback.md).
- **Data edits do not animate.** `editPreviewData` pauses transition motion for the frames of the
  update and puts every scroll position back, so changing data from the workbench never makes the
  phone jump or slide.

## What a design system sets

- `duration` in `foundations.json` (for example `fast` 140, `base` 200, `slow` 320 in the Meridian
  reference) becomes `--app-duration-<name>`; easing becomes `--app-ease-<name>`. A component uses
  them: `transition: transform var(--app-duration-base) var(--app-ease-standard);`
- Where a design system is silent the platform fills in `fast` 120, `base` 240, `slow` 360 and its own easing set, and says so. Durations are milliseconds from 0 to 2000 and must step up (`fast` ≤ `base` ≤ `slow`); `foundations.ts` refuses or warns otherwise.
- These are for the component's own change (a pressed button, a tab underline, a card that opens),
  never for a page, a sheet or the keyboard.
- No `:hover` motion on phone surfaces: a phone has no pointer (`AGENTS.md`).

## Recheck only when

A transition word, a presentation kind, an OS timing, or the motion tokens of the contract change.
