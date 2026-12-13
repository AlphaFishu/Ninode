# Where the workbench's code is

The workbench (`src/studio/`) is the tool around the phone. This page maps each part you see to
the files that make it, and to the page that says how it must behave. It owns no app truth: it
shows and drives the platform (`../platform/README.md`) and never reaches into a product.

## The window

`StudioShell.vue` is the whole window: it lays out the top bar, the Journey pane, the stage (phone
tools, the phone, the Test panel), the Settings drawer and the two document views, and owns the
dialogs. Behaviour: [shell.md](shell.md).

| You see | Files | Behaviour |
| --- | --- | --- |
| Top bar | `components/TopBar.vue`, `ProductSwitcher.vue`, `ProjectSwitcher.vue` (Master and the product's projects; its menu items copy a prompt for the agent, listed with `AgentRequests.vue`), `ReleaseUpdateNotice.vue` with `releaseUpdates.ts` (asks the dev server once a day whether a newer release exists; can be dismissed for the day) | [shell.md](shell.md) |
| Go to screen | `components/ScreenFinder.vue`: opens on ⌘K / Ctrl K, arrows and Enter choose, Escape closes | [shell.md](shell.md) |
| Views (Build, Flows, Design System) | `workspace.ts`: the view lives in `?view=`, apart from the phone's `#/route`; the browser's Back and Forward are followed. `WorkspaceDocument.vue`, `workspaceDocuments.ts`, `documentLoader.ts`, `workspaceDocumentEntries.d.ts`: the Flows and Design System views load only when opened; a failed load can be retried and recovers on a fresh entry (a plain re-import would hit the browser's cached failure); 20 s timeout; the phone is never touched | [shell.md](shell.md) |
| Phone tools (the row over the phone) | `os/OsPlatformSwitch.vue` (iOS / Android), `components/DeviceSizePicker.vue` (frame), `PreviewSizingControls.vue` (fit, actual, height), `AppTextSizeSwitch.vue`, `AppLanguageSwitch.vue`, `CacheResetDialog.vue` (which reset), page ID copy `pageReferences/copy.ts` | [../platform/device.md](../platform/device.md), [profiles-and-resets.md](profiles-and-resets.md), [page-references.md](page-references.md) |
| Journey pane | `components/MapPanel.vue` (Master, then Project; picking; Show original; its place kept for the tab), `MetroMini.vue` (the steps), `flows/appMap.ts` (Master's derived map), `flows/currentStep.ts`, `flows/mapSelection.ts`, `flows/journeys.ts` | [flow-maps.md](flow-maps.md) |
| Flows view | `flows/FlowLibraryPage.vue`, `flows/chart/FlowChart.vue`, `flows/chart/layout.ts` | [flow-maps.md](flow-maps.md), [flow-chart.md](flow-chart.md) |
| Test panel | `components/JourneyStateConsole.vue` (the three tabs), `ScenarioBranches.vue` (trigger and condition cards; watches every trigger run) with `scenarios/registry.ts` (which group applies to the page) and `scenarios/triggerOutcome.ts` (what to report), `ScenarioBranchConnectors.vue` (the dashed arrows from the phone to next-page triggers), `SectionStateControls.vue`, `PageDataControls.vue` (it, the profile values and the Inspector write test data through `dataPath.ts`, which refuses paths that would reach an object's shared prototype), `DataModuleReport.vue` | [journey-state-data.md](journey-state-data.md) |
| Settings drawer | `components/InspectorPanel.vue` (Preset, Account, Data, Device & OS), `ProfileControls.vue`, `ProfileValuesControls.vue`, `os/OsDeviceControls.vue` (the OS switches: permissions, connectivity, hardware keyboard, as a simulator has them) | [profiles-and-resets.md](profiles-and-resets.md), [../platform/os-system.md](../platform/os-system.md) |
| Design System view | `design-system/DesignSystemPage.vue`, `ContractGallery.vue`, `CatalogPreview.vue`, `LazyCatalogShard.vue`, `catalogSearch.ts`, `design-system.css` | [catalog.md](catalog.md), [design-system-guide.md](design-system-guide.md) |
| Projects (open, save, pages) | `projects/useProjects.ts`, `api.ts`, `setup.ts`, `pages.ts`, `pageRoute.mjs`, `flows.ts`, `changes.ts` (a project row's one line: what it changed), `copyPrompt.ts` and `agentPrompts.json` (the prompts the menus copy, and what the agent replies) | [projects.md](projects.md) |
| Its own controls and look | `ui/` (the workbench's UI library), `iconRegistry.ts` (its icons, as paths) | [ui-library.md](ui-library.md) |

## Rules of the code

- The workbench imports the platform freely and a product never (`npm run check:layers`); its
  styles never leak into the phone and the phone's never into it (`npm run check:ui-boundaries`).
- One home per control. Before adding a control, find the row above it belongs to.
- Any position the designer can lose (a chosen flow, an open view, an open project) is kept in the
  address or for the tab, never in memory only ([shell.md](shell.md), "A refresh keeps the place").

## Recheck only when

A part of the window is added, removed or moved to other files.
