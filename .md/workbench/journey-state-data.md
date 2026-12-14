# Journey, State and Data contract

Local architecture contract for `src/studio/scenarios/**` and product `scenarios` models.

## Three independent dimensions

1. **JOURNEY** (`Test › 1 Journey`): pins the outcome of the next real operation (by scope) and exposes external **Next steps** triggers. Selecting an outcome never navigates or mutates data; the app's real action consumes it.
2. **STATE** (`Test › 2 State`): whole-page availability/loading states and independently composable section states. Never navigates, never remounts inputs, never replaces data; cancels stale work.
3. **DATA** (`Test › 3 Data` & `Settings`): who the user is and what they have. Consent, onboarding, eligibility, and zero values are DATA, never error states. Edits apply to the single shared data object via `editPreviewData`.

## Triggers, sheet previews, and conditions (Journey vs State)

- **Triggers (in `1 Journey`)** are outside or system-initiated events that push the phone forward or show a system interruption. A route may declare one group or an array of groups in `scenarios.branches[route]`, and a product may declare app-wide interruptions (e.g. a push notification tapped from any screen) in `scenarios.appTriggers`. Every trigger carries a `triggerKind` (or group `kind`):
  - **Next page trigger (`next-page`, default):** moves to another page; the phone draws a dashed arrow to the card.
  - **Page update trigger (`page-update`):** updates the current screen in place (for example, a live gate/status update or scanner readout).
  - **System popup trigger (`system-sheet`):** a half-sheet, notice, alarm, or promotional sheet triggered by the system rather than by a user tap (owner, 2026-12-14).
  - **Timer trigger (`timer`)** and **External return (`external-return`)**: timed expiry/countdown events and returns from external apps (3DS, Apple Pay, deep link).
  - **App-wide trigger (`app-wide`):** available across routes via `scenarios.appTriggers`, rendered at the bottom of `1 Journey` below the current page's own triggers and conditions so screen-specific controls always come first.
- **User-tappable sheet previews belong in `2 State`, not `1 Journey` (owner, 2026-12-14):** sheets a user opens directly on the page (a filter sheet, airport picker, or price breakdown) are declared in `scenarios.sheetPreviews[route]` and shown under `2 State › Sheet previews`, never mixed with Journey triggers.
- **Page condition groups (`kind: "condition"`):** change how the current page behaves without leaving it: no arrow, no Trigger badge, and the active option carries a check via `active()`.
- **Async triggers use `studio.waitFor(ms)`:** `ScenarioBranches.vue` awaits real trigger completion (plus a short paint settle) rather than a fixed timeout race, and cancels cleanly if the user navigates away. Raw `setTimeout` / `setInterval` in `scenarios.ts` is refused by `npm run check:packs`.

## A trigger always answers (owner, 2026-12-10)

Pressing a trigger never ends in silence. The platform guarantees it in two layers, so it does not depend on how well one product was written:

- **Before the click (the product declares):** a trigger that acts on something the user may not have (a flight, a pending request, a saved card) sets `needs(studio)`. While it returns `{ reason, ways }` the card shows the reason in place of its target ("Needs a flight in Trips"), is not runnable, and lists the ways to get it under one **Fix** menu. It is a menu because the ways vary; give both kinds whenever both exist: `{ label, run }` supplies it now **without leaving the page** ("Add a flight now", shown as "Now, on this page"), and `{ label, goTo }` opens the page of the app where a user would get it ("Book one in the app", shown as "Opens Home"). Getting what a trigger needs must never depend on another trigger that navigates away.
- **After the click (the workbench watches):** every run is watched on the phone itself, whatever the product. A run after which nothing changed is reported on the card as "Nothing happened on the phone"; a "Next page trigger" that opened no page as "No page opened"; a run that threw as "Failed: …". The report clears when the page changes or the trigger runs again.
- **So, when writing triggers:** never `return` early without a `needs` that covers the same case; never use an app message (`showToast`) to explain a test precondition, since the app would not say it and the designer may not see it. A report from the workbench on a card is a defect in that product's triggers: add the missing `needs`.
- A group's `when` still hides a whole group that makes no sense on the page; `needs` is for one trigger that is right for the page but lacks something now.

## A jump arrives the way the path arrives (owner, 2026-12-13)

A designer can open any step from a map, the overview, Go to screen or a flow's first screen,
whatever test data is loaded. A page that needs something to show (Check-in needs a flight in
Trips) must never then sit blank with no trigger to move on.

- **The page says what it needs:** on its route, `needs(studio)` returns the missing thing in the
  designer's words ("a flight in Trips"), reading only the test data; `arrive(studio)` does what the
  steps before it do on the way (Trips picks the flight), only picking from the data.
- **The studio arrives** (`platform/app/pageNeeds.ts`, `studio/flows/openStep.ts`): with what it
  needs at hand the test stays; otherwise it opens the page the way a flow that leads there opens
  (the flow shown, then other flows with the page, Master's first on Master, then each starting
  data), runs `arrive`, and says in a workbench toast what it changed and why.
- **When nothing gives it:** the step is greyed in the map with "Can't open: needs …", and a page
  that still draws nothing gets a studio notice in the phone naming what it needs and the data in
  use (`src/platform/device/EmptyPageNotice.vue`): never a silent blank.
- **The check:** `npm run check:packs` refuses a page whose template can draw nothing (all of it
  under `v-if` or `v-for`) without `needs`, and walks every flow, Master's and every project's: a
  step whose page needs something its flow's opening (or, for a flow with no opening, any starting
  data) does not give fails, naming the flow, the step and the need. A project's step on a Master
  page borrows that page: viewing it outside the flow's opening is allowed, so the check notes it
  instead of failing, and only the designer decides to cut it.

## Each branch keeps its own test (owner, 2026-12-13)

Master and each project are branches, and each keeps its own test: the test data with its
starting data and profile, the start page, the conditions, the app's own picks (the flight opened)
and the flow picked in the pane. Leaving a branch keeps its test exactly as left; coming back
restores it; nothing of one ever shows in another. A branch never opened starts from what is saved
for it, or the app's defaults.

- **Master's side of a project is the Master branch:** leaving Master calls `keepBranch("master")`, and Master's row, its arrow and its flows' list bring Master's own test, never what a project flow left (`studio/projects/useProjects.ts`). Crossing any branch calls `studio.clearTransientState()` so open sheets, toasts, banners, prompts, keyboard, and in-flight operations never bleed across.
- **Bounded RAM (owner, 2026-12-14):** in-memory branch snapshots cap at 6 (LRU, always retaining `"master"` and the active branch), scroll memory caps at 32 entries, and dynamic added-page condition reads cap at 64 entries.
- **"Show original" is not a way across:** it compares one moment of the project on both phones,
  so it keeps the project's test.
- **Kept where it was kept before:** Master's in this browser, a project's in its `setup.json`
  (written the moment the project is left); the app's picks for the session, through
  `sessionState.save`/`restore` (`platform/app/sessionState.ts`). A `?nosave` browser keeps
  every branch's test for the session only.
- **The safety net is separate:** a jump that still lacks something arrives as above; it never
  stands in for a branch that came back with another branch's test.

## Event conditions vs World & context (owner, 2026-12-12; split 2026-12-14)

Condition scopes declared in `scenarios.journeyScope(route)` (or multi-scope `scenarios.journeyScopes(route)`) split cleanly by `scenarios.conditionMode(scope)` into two distinct sections in `1 Journey`:

- **Event conditions (`mode: "outcome"`, default):** passive pre-conditions that change what happens *after* the user taps an action on the page ("Card declined", "Fare sold out", "Unreadable code"). Selecting one never mutates the screen immediately; the app's action consumes it.
- **World & context (`mode: "context"`):** live screen-context conditions that change what the current screen shows right away ("Flight today: Boarding now", "Camera permission state").

Both kinds follow the same two platform rules:

- **Listed only on the page it changes.** A condition set appears on the page whose own code acts
  on the pick: the page that runs the operation reading it ("Fare sold out / Card declined" on
  Review and pay, where Pay is pressed) or draws from it (Home's travel-day card). Never on the
  pages leading there: Select flight and Seats list nothing. The pick is kept for the whole session
  (and a flow can set it at its start), so it still holds when that page is reached. The product
  says which page in `scenarios.journeyScope(route)`; `npm run check:packs` refuses a page that
  lists a set its code never reads (`studio.conditionIn`, `studio.sceneJourney`, or an operation
  with that `scope`). A page a project adds is unknown to the product, so the studio reads its code
  the same way (`platform/app/conditionReads.ts`) and lists what it acts on; one that reads
  `sceneJourney` gets the set of the tab it stands in for. Its picks are the same picks as Master's.
- **A condition always shows its effect.** A condition drawn from something the test data may
  lack ("Boarding: a flight today" with no flight booked) declares `needs(studio)` on its choice,
  as a trigger does: while unmet, its row is greyed with the reason under its name ("Needs a flight
  today") and the ways to get it under one **Fix** menu ("Add today's flight now"); taking a way
  also picks it. While it cannot act it is never in effect: the first condition of its set that can
  act is, and carries the check, so the panel, the page, the operations and the page ID agree with
  what the phone shows.

## Play Animation Again (owner, 2026-12-11; named 2026-12-12)

A page whose arrival fires something the user sees (an OS push, a toast, or both; declared on the
route, [../platform/conditions-and-presentation.md](../platform/conditions-and-presentation.md))
gets a **Replaying Animation** entry at the top of Journey: "Play Animation Again", with what plays
under it ("Load animation: Push notification, toast"). Each press plays the arrival again, the page coming in with its
normal transition and the push and toast firing as in the real flow, from the same declaration.
It never changes data or leaves the page. When the phone will not show the push (notifications
off, or Do Not Disturb on), the entry says so in one line ("Notifications are off on this phone,
so the push will not show; the toast still plays"). Code: `ArrivalReplay.vue`,
`scenarios/arrivalSummary.ts`. A page with no arrival, triggers or conditions keeps the empty card.

## Popups & presentation identity

- Pages with popup previews include a `Default` group first (no connector) dismissing the popup in place without losing data.
- Visible dialogs and errors are published via `usePagePresentation` with permanent presentation codes.

## ScenePlan bounds

- Maps capped at 250 entries; max 20 section slots per route; slot names match `^[a-z][a-z-]{0,39}$`. Validated against the active pack's declared ids.

> **Core architecture.** This note describes how the platform works for every app, not one app or
> sample. Change it only when the owner re-architects it, and then update its rules and their
> reasons in the same change, so the next agent reads why, not only what.

## Recheck only when

A new presentation surface, operation outcome model, ScenePlan validation rule, or a change to how a trigger reports is introduced.
