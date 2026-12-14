# How the platform works

The platform (`src/platform/`) is the phone and everything it does by itself, the same for every
app. These pages say **how it works inside**: read the one for the part you are about to touch or
rely on. The OS pattern pages (`../os-patterns/`) say how to *build a screen part*; the workbench
pages (`../workbench/`) say how the tool around the phone behaves.

Meridian and Farnest (`samples/`) are **references**, not the designer's product: these pages
describe the platform, and point at a sample only as a worked example to open and read.

## The four folders

| Folder | What it is | Page |
| --- | --- | --- |
| `app/` | The one door an app may use: `context.ts` (everything a page can read or call), `types.ts`, `flowTypes.ts`, `devices.ts`, `foundations.ts` (the design contract), `iconRoles.ts`, and the parts a page mounts: `AppSheet.vue` with `sheetStack.ts`, `AppBottomBar.ts`, `usePagePresentation.ts`. | this page; [../os-patterns/sheet.md](../os-patterns/sheet.md), [../os-patterns/bottom-bar.md](../os-patterns/bottom-bar.md), [../workbench/design-contract.md](../workbench/design-contract.md) |
| `engine/` | What runs the app: `usePrototypeStudio.ts` builds the context from a pack; `navigation/` (`router.ts`, `checkpoints.ts`, `returnBoundary.ts`, `scrollMemory.ts`), `operations.ts`, `previewData.ts`, `resets.ts`, `storage.ts`, `locale.ts`, `packs.ts`, `sourceUpdates.ts`, `config.ts`, `data/validation.ts`, `scenarios/` (`planModel.ts`, `useScenePlanner.ts`), `presentation/pagePolicy.ts`, `pageReferences/model.ts`. | [navigation.md](navigation.md), [actions-and-data.md](actions-and-data.md), [../workbench/journey-state-data.md](../workbench/journey-state-data.md), [../workbench/page-references.md](../workbench/page-references.md) |
| `device/` | The phone you see: `DevicePreview.vue` with `device-preview.css`, `PageStateLayer.vue`, `previewScale.ts`, `usePhoneScale.ts`, `usePhoneDragScroll.ts`, `usePhoneKeyboard.ts`. | [device.md](device.md), [motion.md](motion.md) |
| `os/` | The operating system around the app: `os.ts` (its state and rules), `osMeta.ts`, and its screens `OsStatusBar.vue`, `OsHomeScreen.vue` (`OsHomeIos.vue`, `OsHomeAndroid.vue`), `OsHomeBar.vue`, `OsSettingsScreen.vue` (`OsSettingsIos.vue`, `OsSettingsAndroid.vue`), `OsTaskSwitcher.vue`, `OsPermissionDialog.vue`, `OsNotificationBanner.vue`, `OsKeyboard.vue`, `OsIcon.vue`; `catalog/` shows them in the Design System tab. | [os-system.md](os-system.md), [os-screens.md](os-screens.md) |

Two things plug into the platform, and each has its page: a product ([product-pack.md](product-pack.md))
and a design system ([design-system-adapter.md](design-system-adapter.md)).

## The one door: what a page can read and call

A page gets everything through `useStudioContext()` (`app/context.ts`). Nothing else in the
platform is imported by an app (`npm run check:layers`). By group, with the page that explains it:

| Group | Members | Page |
| --- | --- | --- |
| Identity | `pack` (the product, plus anything its `extend` adds), `designSystem` (its adapter), `STUDIO_VERSION` | [product-pack.md](product-pack.md), [design-system-adapter.md](design-system-adapter.md) |
| Navigation | `route`, `history`, `previousRoute`, `navigate`, `back`, `returnToRoute`, `captureReturn`, `closeTo`, `transitionName`, `routeTitle`, `studioRouteTitle`, `routeChrome`, `setPageChrome`, `activeComponent`, `isRoot`, `allRoutes`, `dispatchAction`, `markStepCompleted`, `isStepCompleted` | [navigation.md](navigation.md), [motion.md](motion.md) |
| Data and profile | `data`, `startingData`, `startRoute`, `setStartRoute`, `applyStartingData`, `editPreviewData`, `importData`, `exportData`, `profile`, `applyProfile`, `profileLibrary`, `saveProfile` | [actions-and-data.md](actions-and-data.md), [../workbench/profiles-and-resets.md](../workbench/profiles-and-resets.md) |
| Actions that wait | `runOperation`, `resolvePending`, `pendingOperations`, `waitFor`, `requestEpoch`, `busy`, `latency`, `fullscreenLoading`, `beginFullscreenLoading` | [actions-and-data.md](actions-and-data.md) |
| Conditions | `scenePlan`, `sceneScope`, `sceneJourney`, `pageScene`, `sectionScenes`, `chooseJourney`, `choosePage`, `setSectionScene`, `resetSceneTab`, `restoreScenePlan`, `designNotice` | [conditions-and-presentation.md](conditions-and-presentation.md); rules in [../workbench/journey-state-data.md](../workbench/journey-state-data.md) |
| What is showing | `pagePresentation`, `pageOwnsHomeIndicator`, `publishPagePresentation`, `setPageTitle`, `pageReference`, `pageReferenceFull`, `toast`, `showToast`, `dismissToast`, `studioToast`, `showStudioToast`, `dismissStudioToast` | [conditions-and-presentation.md](conditions-and-presentation.md); rules in [../os-patterns/feedback.md](../os-patterns/feedback.md), [../workbench/page-references.md](../workbench/page-references.md) |
| Sessions | `runFromStart`, `refreshPage`, `previousStep`, `canPreviousStep`, `clearCache`, `clearTransientState`, `runRevision`, `suspendPreview`, `setPreviewViewport` | [actions-and-data.md](actions-and-data.md), [cross-feature-invariants.md](cross-feature-invariants.md), [../workbench/profiles-and-resets.md](../workbench/profiles-and-resets.md) |
| Projects | `projectId`, `projectName`, `projectList`, `originalOnly`, `comparing`, `compareShown`, `compareCrowded`, `masterScreen`, `snapshot`, `switchProject`, `saveProject`, `storageNotice`, `setProjectHooks` | [../workbench/projects.md](../workbench/projects.md), [../workbench/flow-maps.md](../workbench/flow-maps.md) |
| Locale, OS, device | `os`, `locale`, `locales`, `setLanguage`, `t`, `studioText`, `device`, `devices`, `setDevice`, `textSize`, `setTextSize`, `appAppearance`, `setAppAppearance`, `appearance`, `hasDarkAppearance`, `previewScaleMode`, `previewHeight`, `phoneScale`, `pageNameOnTop` | [os-system.md](os-system.md), [device.md](device.md), [actions-and-data.md](actions-and-data.md) |
| Cleanup | `dispose` (the workbench calls it when a product is swapped; a page never does) | this page |

- `showToast` is the **app's** message, inside the phone; `showStudioToast` is the **workbench's**,
  outside it. Never use the first to tell the designer something about the test.
- `STUDIO_VERSION` and the storage keys come from `engine/config.ts` (release and install ids).

## Kept true by a check

`node scripts/knowledge.mjs --coverage` reads the code and lists every platform file, every
workbench file ([../workbench/code-map.md](../workbench/code-map.md)), every member of the door
above and every member of the OS controller that no page names. It runs inside
`--check`, so a new platform part fails the knowledge check until a page explains it.

> **Core architecture.** This note describes how the platform works for every app, not one app or
> sample. Change it only when the owner re-architects it, and then update its rules and their
> reasons in the same change, so the next agent reads why, not only what.

## Recheck only when

A platform folder, the door (`app/context.ts`) or the OS controller gains, loses or renames a part.
