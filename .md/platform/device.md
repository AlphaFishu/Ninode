# The device

The phone you see and touch in the studio. Code: `device/DevicePreview.vue` with
`device-preview.css`, `device/PageStateLayer.vue`, `device/previewScale.ts`,
`device/usePhoneScale.ts`, `device/usePhoneDragScroll.ts`, `device/usePhoneKeyboard.ts`,
`device/useStatusBarContrast.ts`, `device/useTabRouteMemory.ts`, `device/useEdgeBackGesture.ts`,
`device/useEndAnchoredScroll.ts`, `device/useExpandPresentation.ts`, `device/phoneBody.ts`,
`device/device-screen.css`, `device/FollowingPhone.vue`, `app/devices.ts`.

## One phone draws everything

`DevicePreview.vue` is the whole phone: the status bar, the app's page with the OS transition
between pages ([motion.md](motion.md)), the tab bar on root pages, the toast, the keyboard, the
home bar, and whichever OS surface is in front (home screen, Settings, app switcher, a permission
dialog, a notification banner: [os-system.md](os-system.md)). `PageStateLayer.vue` draws a page
state over the page (skeleton, offline, an error sheet…).

Rule that follows: a sheet, an overlay or a loader is mounted **inside** the phone, so it is
scaled and clipped by the rounded screen with everything else. Nothing an app shows may escape to
the browser window.

A page always fills the screen's height (`device-screen.css`), so an empty state or a chat can push
content down. The fill never stretches a grid page's rows: rows stay their own height at the top,
or a filter that shows fewer items would share the spare height out to the title and chips
(owner's bug report, 2026-12-13). A page that wants the space asks for it: a `1fr` row, or its
own `align-content`.

## Frames

`app/devices.ts` lists the frames by their real logical sizes and corner radius: four iPhones
(SE 375×667 to 16 Pro Max 440×956) and four Android phones (Galaxy S24 360×780 to Pixel 9 Pro XL
448×998). The default is iPhone 15 / 16 (393×852); switching OS picks that OS's default (Galaxy
S24 on Android) or the frame last used on it. A design system may supply its own list and default.
`device`, `devices`, `setDevice(id)`.

A page must work at every width in the list: lay out with the contract's spacing and let content
wrap, never to one frame's pixels.

## Size on screen

The display keeps its true logical size; only the scale changes (`previewScale.ts`). The body
(metal band and glass border) reaches 12 px past the display on each side.

| Mode (`previewScaleMode`) | Scale |
| --- | --- |
| fit | As large as the space allows, never above 100% |
| actual | 100% |
| height | A chosen height (`previewHeight`, 320 to 1600 px); the canvas scrolls if needed |

`phoneScale` is the result. Judge a design at 100%: a fitted phone is a thumbnail.

`pageNameOnTop` (set by `usePhoneScale.ts`): the page name sits level in a row above the phone only
while Auto-fit would still show the phone at 100% with that row taken (`PAGE_NAME_ROW`, 20px more than
the upright name leaves); otherwise it stands upright at the stage's left edge, read top to bottom like
the side labels, page tag first, so a small screen gives the phone that height (owner, 2026-12-13).
The test is measured the same way from either layout, so it cannot flip back and forth.

When the fitted phone does not fill the height (at its 100% limit, or held smaller by the width),
`usePhoneScale.ts` splits the spare height evenly above and below the phone: `--phone-centre`, the
stage grid's top padding, which leaves the grid's own box (and so the measure) unchanged. The console
moves with the phone; the page name, level or upright, stays fixed at the top (owner, 2026-12-13).

## Text size

`textSize` and `setTextSize(id)` step through the sizes the design system declares
(`textSizeSteps`, for example Regular, L, XL). With none declared the control does nothing. A page
that breaks at a larger step is a layout defect, not a reason to cap the size.

## The mouse is a finger

`usePhoneDragScroll.ts`: press and drag scrolls whatever scrolls under the pointer, sideways rails
included. The axis locks on the first move and a flick keeps going. It stays out of text fields,
the keyboard, the home bar, the app switcher and anything marked `data-no-drag-scroll`. An area
marked `data-drag-scroll-only="x"` only scrolls sideways (a sheet, which drags itself up and down).
So: no hover states, no scrollbars, and nothing that needs a wheel.

## Text fields and the keyboard

`usePhoneKeyboard.ts`: focusing a text field raises the OS keyboard with that field's type and
return key, and scrolls the field to the middle of the screen unless it sits in the page's bottom
bar (`data-page-bottom`). It knows the previous and next visible field. A page only sets the
field's attributes ([../os-patterns/keyboard.md](../os-patterns/keyboard.md)).

## Status bar colour

`useStatusBarContrast.ts`: as the page scrolls, the phone reads what sits under the time and the
battery. Over a plain light surface the bar is dark, over a plain dark one it is white. Over a
photo or a gradient, the page's own `setPageChrome({ light })` stands, because only the page
knows how dark its picture is.

## Compare: Master's phone beside the project's (owner, 2026-12-11)

Inside a project, **Show original** (the Journey pane's switch) puts `FollowingPhone.vue` to the left of the phone: Master's
version of the page on screen, which follows the phone you use and is never tapped (`inert`).

- It is one extra page render, not a second app: it reads the same studio, so the page, data,
  conditions, device, platform, text size, language and appearance are the same by construction.
  The scroll is copied across (same distance from the top).
- Its page is `masterScreen` (the engine): Master's page for the route, its top-bar settings and
  title. On unchanged or project-only pages, Show original stays on while the Master phone dims to
  40% with a centered Studio overlay (`No difference` on unchanged pages, or a plain white empty
  screen with `No Original Reference` on project-only pages), returning to 100% on modified pages;
  clicking Master in the Map panel turns Show original off with a toast (owner, 2026-12-15).
  Anything that measures "the phone" (console arrows, trigger checks) takes the
  project's phone, `.device-canvas:not(.device-canvas--following) .device-frame`, never Master's.
- Master's page runs against a copy of the studio whose page-facing calls stay in that phone
  (`setPageChrome`, `setPageTitle`, `publishPagePresentation`, `navigate`, `back`, `showToast`…).
  `FollowingPhoneKey` tells shared parts they are in it: `AppSheet` does not register its sheets,
  so they never block the phone you use.
- Both phones share the screen layout styles (`device-screen.css`, loaded as scoped styles by both)
  and the body measurements (`phoneBody.ts`). The two share the width: `usePhoneScale` halves it
  less `COMPARE_GAP` and leaves `COMPARE_LABEL` above each phone for its name, so at a narrow
  window with both panels open the phones are small; hiding a panel makes them bigger.
- `comparing` is the switch; `compareShown` is whether it shows now (a project open, its own pages
  showing). Picking Master in the Journey pane shows one phone. The address keeps it as
  `compare=1`, so a link reopens the same comparison.

- The two phones sit `COMPARE_GAP` (24px) apart; the page ID stands 8px to the right of the
  project's phone, not between them, so the phones take the room (owner, 2026-12-11).
- `compareCrowded` (set by `usePhoneScale.ts`): comparing, and the workbench's console beside the
  phones would make them smaller than the stage's height allows. The workbench then sets the console
  aside for a slim upright note, "Not enough space to show the console" (a light snackbar's look: white,
  the studio's text colour, no dark or accent weight, at the stage's right edge, the phones centred in the room left of it), without touching the
  designer's own Console switch; it comes back when there is room or the comparison ends (owner,
  2026-12-11). Worked out from the grid's width, which the console's going does not change, so it
  cannot flip back and forth.

## Recheck only when

A frame, a scale mode, what the phone draws itself, or how the mouse and fields behave changes.
