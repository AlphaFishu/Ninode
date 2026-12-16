# Conditions, and what is showing

How the Test panel's choices are kept and read, and how a page reports what is on screen.
Code: `engine/scenarios/` (`useScenePlanner.ts`, `planModel.ts`), `engine/data/validation.ts`,
`engine/presentation/pagePolicy.ts`, `device/PageStateLayer.vue`, `app/usePagePresentation.ts`,
`engine/usePrototypeStudio.ts`. Rules: [../workbench/journey-state-data.md](../workbench/journey-state-data.md).

## Where a choice is kept

`scenePlan` holds every condition as one object (`ScenePlan`, `app/types.ts`): `journeys`
(scope → outcome id), `pages` (route → page state id), `sections` (route → slot → state id).
Only choices that differ from the default are stored. Choosing the default deletes the entry
(`useScenePlanner.ts`); every change builds a new plan (`cloneScenePlan`). The choices come from
the pack's `scenarios`: `journeyChoices(scope)`, `pageStates(route)`, `sectionSlots(route)`; the
first of each list is the default. A page can have more than one journey condition set:
`conditionSets(scope)` names further scopes shown under the main one, each with its own single
pick, read with `studio.conditionIn(scope)`; with more than one set, each is drawn with a line down
its left.

| Member | Value |
| --- | --- |
| `sceneScope` | The scope of the page in front (see below) |
| `sceneJourney` | The stored outcome for that scope if the pack still offers it, else the first choice, else `happy` |
| `pageScene` | The stored state for the route if still offered, else the first state, else `ready` |
| `sectionScenes` | Every slot the route declares, with its stored state or `ready` |

The workbench writes them: `chooseJourney(outcomeId, scope?)` (Journey tab),
`choosePage(stateId, route?)` (State tab, the "Reset state" button in `StudioShell.vue`),
`setSectionScene(slot, stateId, route?)` (`SectionStateControls.vue`). Each ignores an id outside
the pack's list. A page or section change cancels work in flight; every change calls the project
layer's `onDataChanged`.

## Scope: the page that lists a set, and the pick that holds

`sceneScope` is `pack.scenarios.journeyScope(route)`, or `page:<route>` when that returns nothing.
A set is listed only on the page whose own code acts on it, never on the pages leading there
(owner, 2026-12-12; [../workbench/journey-state-data.md](../workbench/journey-state-data.md)):
`check-packs.mjs` refuses a page whose file never reads the set it lists. `pageConditionSets` is
the list the Test panel shows: the declared set and its `conditionSets`, or, for a page a project
adds, the sets its code reads (`conditionReads.ts`, through the project hook `pageConditions`;
that page's `sceneScope` is the first of them). The pick itself is kept
per scope for the whole session, so a choice made (or set by a flow's start) before the page is
reached still holds there. An action asks for its own scope's outcome through `getOutcome`
(`operations.ts`). The outcome is **happy** when it is the scope's first choice, and **pending**
when it is not happy and its id starts with `pending` ([actions-and-data.md](actions-and-data.md)).

**In effect, not just picked.** `usePrototypeStudio.ts` resolves every read (`sceneJourney`,
`conditionIn`, `getOutcome`, the page ID) through `inEffect`: a picked choice whose `needs(studio)`
is unmet is replaced by the first choice of its set that can act. The stored pick is unchanged, so
it takes effect as soon as the data allows.

## What a page state does to the page

`resolvePagePolicy(pageScene)` (`pagePolicy.ts`) gives `surface`, `blocksContent` and
`hidesContent`. `DevicePreview.vue` hides the page (`v-show`) when content is hidden, draws
`PageStateLayer` in the page for `page`, over the phone for `sheet`, and makes the app inert
while a blocking sheet shows.

| State | Covers | Content visible | Blocks |
| --- | --- | --- | --- |
| `ready` | nothing | yes | no |
| `skeleton`, `loading`, `offline`, `load-error`, `maintenance`, `permission-denied`, `force-update` | page | no | yes |
| `empty`, `no-results` | page | no | no |
| `offline-sheet`, `load-error-sheet`, `update-required` | sheet | yes | yes |
| any other id ending in `-sheet` | sheet | yes | yes |
| any other id | page | no | yes |

`PageStateLayer.vue` mounts the design system's part: `skeleton` draws `Skeleton` (five lines,
or `FullscreenLoading` if the design system has none); `loading` draws `FullscreenLoading`;
every other state draws `ErrorPresentation` with the state id as `kind`. Its retry chooses
`ready` and remounts the page (`refreshPage`); its close chooses `ready` only.

## A section failing on its own

The platform only stores the state and hands it over as `sectionScenes[slot]`. The page passes
it to its own section wrapper and calls `setSectionScene(slot, "ready")` on retry
(`samples/farnest/app/pages/TripsPage.vue`). The Sections control (`SectionStateControls.vue`)
offers `ready`, `loading`, `load-error`, `maintenance`.

## Resetting and restoring

`resetSceneTab("journey")` forgets the current scope's outcome; `resetSceneTab("state")` forgets
the current route's page state and section states; `"data"` changes nothing. `restoreScenePlan`
replaces the whole plan from a saved setup (`useProjects.ts`) after `validateScenePlan` checks it
against the pack and the known routes; on an error it returns `{ ok: false, error }` and keeps
the current plan. Bounds and `SLOT_PATTERN` are in the contract page.

## A popup the page reports

`pagePresentation` names what the page shows now (`normal`, or a dialog or error id). A page
sets it with `usePagePresentation(read, { ownsHomeIndicator })`, which calls
`publishPagePresentation(value, owns)` whenever the read value changes, and publishes `normal`
on unmount. Navigation resets it to `normal`; each checkpoint records it. It never navigates.

`pageReference`, the page ID, encodes the route, the starting-data preset, `pageScene`,
`sceneJourney`, `pagePresentation` and the previous page through the pack's `pageReferences`
model (`pageReferences/model.ts`). An id with no code counts as 0; a route the model does not
list gives `null` ("This page has no page ID", `StudioShell.vue`).

## Who owns the home indicator

`pageOwnsHomeIndicator` is true when the page draws its own lower safe area: `DevicePreview.vue`
then pads the scroll area 14 px instead of the safe bottom and drops the 22 px spacer under the
tab bar. Navigation sets it back to false.

## A title from live data

`setPageTitle(title)` puts a title in the top bar in place of the route's own (`routeTitle`).
Pages use `usePageTitle(read)`, as `samples/farnest/app/pages/MessageThreadPage.vue` does with
the host's name. An empty title falls back to the route's. The next navigation clears it; unmount
does not, because the leaving page unmounts after the new one mounts.

## Two toasts: the app's and the workbench's

| | `showToast(title, tone?)` | `showStudioToast(title, { detail?, duration? })` |
| --- | --- | --- |
| Is | The app's message to its user | The workbench's message to the designer |
| Held in | `toast` | `studioToast` |
| Drawn | Inside the phone, the design system's `Toast` (`DevicePreview.vue`) | Outside the phone (`StudioShell.vue`): a bold title, an optional second line (`detail`), a close button and a bar that drains over its time |
| Lasts | `TOAST_MS`, 4000 ms | 3500 ms, or `duration` (a copied prompt: 8000 ms) |
| Tone | `success`, or none | none |
| Cleared by | its time, a newer toast, `dismissToast()` | its time, a newer one, `dismissStudioToast()` (its close button) |

A design-system part's `toast` action also calls `showToast`. **Never use `showToast` to tell the
designer about the test**: the app would not say it ([../os-patterns/feedback.md](../os-patterns/feedback.md)).

## A page's arrival: what fires when the app lands on it

Some pages arrive with something the user sees: Boarded comes with the airline's push and a
welcome toast. What fires is declared **once**, on the route: `AppFlowRoute.arrival(studio)`
returns `{ notification?: { title, body }, toast?: { title, tone? } }`, its text read from the
data and session when it fires (`ArrivalEffects`, `app/types.ts`). Code: `app/arrival.ts`.

- The real flow opens such a page with `arrive(studio, route)`: it navigates, then fires the push
  (`sendOsNotification`, so it shows only when notifications are allowed and Do Not Disturb is off)
  and the toast. A page or trigger never sends that push or toast itself, and a page never fires
  its arrival from `onMounted`.
- `replayArrival(studio)` plays it again on the page in front: the page remounts with its forward
  transition (`replayMotion` tells the phone which), and the same declaration fires. Data, history
  and the page stay as they are. The Journey tab's "Play Animation Again" calls it.
- `arrivalOf(studio, route)` reads the declaration now; null when there is none or it fires nothing.

Declared today: Meridian's Ticket issued (push and success toast), Boarded (push and toast) and
Scan confirmed (toast); Farnest's Reservation confirmed (push).

`designNotice` is a workbench warning (`StudioShell.vue`), set with a studio toast when a part
sends an action nothing handles (`No action mapped for "<id>"`); the next navigation clears it.

## Recheck only when

The `ScenePlan` shape, how a scope or default is chosen, a page state's policy, what
`PageStateLayer` mounts, a toast's duration or slot, or what navigation clears changes.
