# Actions and data

How an app's action runs, waits and changes data, and how that data is held, edited and kept.
Code: `engine/operations.ts`, `engine/previewData.ts`, `engine/resets.ts`, `engine/storage.ts`,
`engine/data/validation.ts`, `engine/locale.ts`, `engine/config.ts`, `engine/scenarios/`
(`planModel.ts`, `useScenePlanner.ts`), `engine/presentation/pagePolicy.ts`.

## One data object

A product has one data object (`data`): who the user is and what they have. Every page reads it;
nothing keeps a private copy of the truth.

- It starts from a **starting-data preset** the pack defines (`startingData`,
  `applyStartingData(id)` builds a fresh one). A **profile** is applied on top (`profile`,
  `applyProfile`, `profileLibrary`, `saveProfile`): [../workbench/profiles-and-resets.md](../workbench/profiles-and-resets.md).
- `editPreviewData(mutate)` is the one way to change it outside an action (the workbench's Data
  tab, a trigger). It edits in place, stamps `updatedAt`, cancels work in flight, and keeps the
  phone still: every scroll position is put back and transition motion is paused for the update
  ([motion.md](motion.md)).
- The phone tells the engine which element scrolls (`setPreviewViewport`), which is how an edit can
  put every scroll position back. `suspendPreview` is offered beside it but nothing sets or reads
  it today.
- `exportData()` gives it as JSON; `importData(json)` replaces it after the pack's own `validate`
  accepts it, and reports the error otherwise. Imports are capped at 1 MB (`validation.ts`).

## An action that waits: `runOperation`

Anything a real app would send to a server (pay, book, send, save) runs through
`runOperation({ scope, capture, canApply?, apply, pending?, onResult?, latencyMs?, offlineOk? })`.
The steps are fixed, so every product waits, fails and recovers the same way:

1. **Offline gate.** Unless `offlineOk: true`, if `studio.os.isOffline` is true (Airplane Mode or
   both Wi-Fi and Cellular off), the operation blocks cleanly with `{ outcome: "offline", status: "blocked", reason: "You are offline. Turn off Airplane Mode or reconnect to continue." }`
   and mutates nothing (so even screens without custom offline checks show the real offline reason).
2. **Capture first.** `capture()` reads every input before any wait, so what is submitted cannot
   change while waiting.
3. **Wait.** `busy` is true for the delay: `latencyMs` if given, else the shared `latency` (600 ms
   by default, `config.ts`).
4. **Stale work stops silently.** Every navigation, data edit and reset raises `requestEpoch`. If
   it moved during the wait, the result is `cancelled`: no data change, no `onResult`.
5. **The outcome is the one chosen in the workbench** for this `scope` (Test › 1 Journey, see
   [../workbench/journey-state-data.md](../workbench/journey-state-data.md)), never random:
   - happy: `canApply(data, input)` is checked on the data as it is **now**; refused gives status
     `blocked` with its reason, else `apply` changes the data and the status is `applied`;
   - pending: nothing changes. The work is parked in `pendingOperations` with its captured input,
     status `pending`. `resolvePending(id, succeeded)` finishes it later, once, from what was
     captured (a trigger such as "host accepts");
   - any other outcome: status `failed`, nothing changes.
6. `onResult(outcome)` tells the page what happened; the page shows it.

### Cancellable delays (`waitFor`) and transient cleanup (`clearTransientState`)

- `waitFor(ms)` is the platform's epoch-bound timer for triggers and multi-step simulations (such as
  a scanner reading a code). It resolves `true` when the delay finishes on the same `requestEpoch`,
  or `false` immediately if navigation, a reset, a branch switch, or a force-quit bumps the epoch,
  clearing its timer with zero leaks. Raw `setTimeout` / `setInterval` in product `scenarios.ts` is
  refused by `npm run check:packs`.
- `clearTransientState()` closes all open sheets (`closeAllSheets()`), bumps `requestEpoch` (cancelling
  in-flight `runOperation` and `waitFor` timers), clears pending operations, dismisses app and studio
  toasts, and calls `os.dismissTransient()`. It runs automatically on branch crossings, cache resets,
  and OS force-quit ([cross-feature-invariants.md](cross-feature-invariants.md)).

`beginFullscreenLoading()` raises the full-screen loader and returns the function that lowers it;
`fullscreenLoading` is true while any is up. How loading should look: [../os-patterns/feedback.md](../os-patterns/feedback.md).

## Conditions are separate from data

Which outcome an action gets, which state a page shows (ready, skeleton, offline…) and which
section fails are **conditions** (`scenePlan`), never data. `pagePolicy.ts` says what each page
state does to the page: covers it as a whole page, as a sheet over it, or only one section, and
whether content stays visible. A state id ending in `-sheet` is a sheet. Bounds (250 entries, 20
section slots per route) are in `validation.ts`.

## Language

`t(text)` takes `{ en: "…", th: "…" }` and returns the string for the current language, else the
product's default language, else the first one given; a plain string comes back as it is. `locale`, `locales` and `setLanguage(id)` are the product's languages; the choice is kept
per product (`<product>:language`).

The language is the app's alone: the studio around the phone never changes with it. Studio code
names pages and choices with `studioText(text)`, the default language, never `t` (owner,
2026-12-12). The phone tools show no switch for one language, a pill of flags for two or three,
and a menu with flag and name for four or more (`LocaleDef.flag`, else the region in `lang`).

## What is kept, and where

Browser storage, through `storage.ts` only (`readStored` / `writeStored`). Every key is
`ninode-studio:v<storage version>:<install id>:<scope>`, and every value sits in an envelope with
its schema version, so a later version can migrate it (the old value is backed up first) and a
failed write is reported with the data to export rather than lost (`storageNotice`).

| Kept | Scope |
| --- | --- |
| Master's test setup (data, start page, conditions) | per product |
| A project's test setup | the project's `setup.json`, through the dev server |
| OS choice, permissions, environment | `<product>:os` |
| Language, custom profiles | per product |
| Last product, panel layout, device per OS | `workspace…` |
| The Journey pane's place | this tab only (session storage) |

A refresh brings all of it back. `snapshot()` is the whole test setup as one object;
`validateSavedProject` checks one before it is applied.

## Recheck only when

The steps of `runOperation`, what cancels work, how data is edited, or what is stored changes.
