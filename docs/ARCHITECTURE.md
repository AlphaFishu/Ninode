# Architecture

## Three parts, and the line between them

The studio is three things. Keeping them apart is what lets one phone run any app, and lets an
app be handed to someone else as one folder.

| Part | Where | What it is |
| --- | --- | --- |
| **Platform** | `src/platform/` | How the phone behaves, the same for every app. `app/` is the front door a Source may use (context, types, sheet, bottom bar, page presentation, device sizes, the token and icon contract). `os/` is OS state and OS parts (status bar, home bar, keyboard, permission dialog, notification banner, home screens, Settings, app switcher). `device/` is the phone frame, its gestures and scale. `engine/` runs a Source on the phone (packs, storage, navigation, preview data, resets, operations). |
| **Source** | one folder, `<home>/<id>/{app,design-system,assets,knowledge}`, where the home is `samples/` (ships with the studio) or `workspace/profiles/` (the designer's own product profiles); or the older split, `src/products/<id>/` with `src/design-systems/<id>/` | One app's own things: its look, screens, data, flows, pictures and notes. A Source never defines behaviour; it uses what the Platform offers. |
| **Workbench** | `src/studio/` | The tool around the phone: toolbar, journey panel, project switcher, catalog. It shows and edits the two above and owns no app truth. |

A Source in its own folder can be handed over, copied or removed as that one folder. Nothing else
spells where a Source lives: scripts ask `scripts/source-paths.mjs` by id, the two registries find
packs and adapters in both layouts, and pictures keep one address, `/assets/products/<id>/…`,
served from the Source's `assets/` by `scripts/source-assets-plugin.mjs`.

`workspace/` is the designer's own: never in the studio's repo, never in a release, kept by an
upgrade. It holds their product profiles (`workspace/profiles/<id>/`, the same shape as a sample),
their work on the author's samples (`workspace/author-samples/<sample>/`) and their preferences
(`workspace/USER_PREFERENCES.md`). A project is a designer's branch of a Source (setup, flow and
pages) and sits in the folder of what it branches, beside its archived projects and handoffs:
`<profile or author-sample folder>/{projects,archived,handoffs}/`. One slug is one project. The
dev server serves a profile's app, design system, pictures and notes, and only a project's
`pages/` and `assets/`; archived projects, handoffs and everything else stay private.
Knowledge (`.md/**`, `docs/**`) travels with the code it describes.

The line, enforced by `npm run check:layers` (`scripts/check-layers.mjs`):

1. A Source imports the Platform only through `src/platform/app/`, and never the Workbench.
2. The Platform and the Workbench reach Sources only through the two registries
   (`src/products/index.ts`, `src/design-systems/index.ts`) and never spell out one Source's
   name to treat it specially. What differs per app is declared by the Source (for example
   `ProductPack.appIcon`, `ProductPack.sample`, or `localOnly` for a Source kept for reference
   that must never be part of a release). The sole documented exception is
   `src/studio/projects/pages.ts`, which globs `*/projects/*/pages/*/*.vue` in dev so Vite can
   discover project branch pages without virtual modules.
3. The Platform does not import the Workbench. The scene planner and the page-reference format,
   which the engine needs, live in `src/platform/engine/` for that reason.

`src/runtime/` holds two forwarding files (`context.ts`, `types.ts`). They are the old address of
the front door, kept so projects saved before 2026-12-09 keep opening. New code never uses them.

### Watch these when touching the Platform

These broke before and were fixed by eye on the phone. Re-check them after any change in
`src/platform/`; the automatic checks do not see them.

- A sheet with the keyboard open: the sheet stays above the keyboard, its buttons reachable.
- The bottom bar: pinned above the home bar and above the keyboard, its fill carried to the edge.
- Home bar clearance: page content never sits under it; a floating half-sheet keeps its offset.
- Back swipe from the edge, and Back versus Close on a pushed page.
- Permissions: never-asked, denied once, blocked, and the happy start where all are allowed.
- A notification banner dropping over a page, a sheet and the home screen.
- Saved state: browser storage written by an older version still loads; saved projects open.
- iPhone and Android both, at the regular and the larger text sizes.

## Contracts

All boundaries live in `src/platform/app/types.ts` and `src/platform/app/flowTypes.ts`:
- `DesignSystemAdapter`: tokens (`--<id>-*` + `--app-*` bridge), device geometry, chrome (`StatusBar`, `HomeIndicator`, `NavHeader`, `TabBar`), presentation primitives (`Sheet`, `SheetActions`, `ErrorPresentation`, `FullscreenLoading`, `Toast`), icon roles, catalog navigation/shards/search, and knowledge path.
- `ProductPack`: locales, root screens, domains/routes, feature extension slots, typed `DataModel`, optional `ProfileModel`, `ScenarioModel` (Journey/State/Data/triggers), authored `JourneyDomain[]`, `PageReferenceModel`, optional `actions`, `extend`, `dataModules`, `sessionState`, and knowledge path.

## Engine (`src/platform/engine/`)

`usePrototypeStudio.ts` is a thin composition root wiring single-purpose modules:
- **Navigation (`navigation/`):** hash route (`#/<route>`), history, Back vs Close (`captureReturn`/`closeTo`), Previous step checkpoints, completed-step non-replay.
- **Cancellation & operations (`operations.ts`):** `requestEpoch` guard; OS offline gate (`offlineOk` opt-in); `runOperation` captures inputs before waiting, stops on stale epoch, never mutates on failure, records pending until single resolution; epoch-bound `waitFor(ms)` for cancellable trigger delays.
- **In-place edits (`previewData.ts`):** `editPreviewData` mutates mounted data while preserving scroll offsets and suppressing transition motion.
- **Presentation (`presentation/pagePolicy.ts`, `usePagePresentation.ts`):** separates surface placement from cause; publishes visible presentation identity; `pageReferenceFull` adds `@<view>` reproduction context on top of permanent `SSSS-JJJJJJ-PPPP-CCCCCC`.
- **Resets (`resets.ts`):** Refresh page, Run from start, Previous step, Clear cache (`interactions` vs `all`), `clearTransientState()`, and OS cold-launch `onAppKilled`.
- **Persistence (`storage.ts`, `data/validation.ts`):** namespaced browser storage with schema migrations, validation, explicit failure notices, and bounded LRU session caches.
