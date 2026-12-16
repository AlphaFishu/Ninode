# How a product plugs in

What the platform does with each part of a product pack. Code: `app/types.ts` (`ProductPack`,
`definePack`), `engine/packs.ts`, `engine/usePrototypeStudio.ts`, `engine/resets.ts`,
`device/DevicePreview.vue`, `src/products/index.ts`, `src/App.vue`, `scripts/check-packs.mjs`.

A product is one object, `definePack({...})`, the default export of `pack.ts`. Examples:
`samples/meridian-v2/app/pack.ts`, `samples/farnest/app/pack.ts`. Where a Source lives and the
layer rule: [../../docs/ARCHITECTURE.md](../../docs/ARCHITECTURE.md).

## How a pack is found and chosen

- `src/products/index.ts` loads every `src/products/*/pack.ts`, `samples/*/app/pack.ts` and
  `workspace/profiles/*/app/pack.ts`, keyed by `pack.id`. Scripts find the same folders through
  `scripts/source-paths.mjs` (`listProducts`).
- `src/App.vue` takes the product from the address (`?product=`), else the last one kept
  (`workspace:product`). `resolveActivePack` (`packs.ts`) uses it if it exists, else the first pack
  that is not `blank`, else `blank`. It pairs the pack with `designSystems[pack.designSystem]`,
  else the `starter` design system.
- Switching product remounts everything: `App.vue` builds a fresh context with
  `usePrototypeStudio(pack, designSystem)` and calls `dispose` on the old one.
- **A Source added or changed while the studio is open shows without reloading the page.** The
  lists in `src/products/index.ts` stay the same objects across the dev server's updates (kept in
  `import.meta.hot.data`), so a new app appears in the Product Profile menu by itself. When a pack that
  already existed changes, `engine/sourceUpdates.ts` (`announceSourceChange`) tells `App.vue`,
  which draws the studio again only if that app, or its design system, is the one on screen. A page
  file that changes updates in place, as any Vue file does.

## Identity

| Field | Who reads it, and for what |
| --- | --- |
| `id` | Storage scope of everything kept per product (`<id>:language`, `<id>:os`, `<id>:profiles`); page-reference source part |
| `name` | App name in OS permission prompts and notification banners (`os.ts`); home-screen label when `appIcon.label` is unset; project name `<name> Master` |
| `version` | The badge in the product switcher (`ProductSwitcher.vue`) |
| `sample` | Marks the product as a sample in the project switcher (`ProjectSwitcher.vue`) |
| `localOnly` | `scripts/release-files.mjs` reads `localOnly: true` from the text of `pack.ts` and leaves the product's folder, notes and pictures out of a release |
| `appIcon` | Home-screen icon: `image` on iOS, `androidImage ?? image` on Android, `label` under it (`OsHomeIos.vue`, `OsHomeAndroid.vue`); without it, a letter tile |
| `designSystem` | The design system id `resolveActivePack` looks up |
| `locales` | `createAppLanguage` (`locale.ts`): the first is the default language |
| `knowledge` | Only `check-packs.mjs` reads it: the folder must exist |

## Pages

`createPackRouteRegistry` (`packs.ts`) registers, in order: `rootScreens` (tabs, `isRoot`), every
route of every `domains[].routes`, then `featureRoutes`. A later route with an id already taken is
skipped. `homeRoute` is where the router starts and where it falls back; the start page begins
there too. The tab bar lists `rootScreens` by label and shows only on a root page, when there is
more than one root screen and the design system has a `TabBar` (`DevicePreview.vue`).
`featureEntries` and `entrySlots` are required by the type, but no platform, workbench or check
file reads them. What `navigate`, `back` and the stack do: [navigation.md](navigation.md).

Each root screen or route may carry `chrome`, an object or a function returning one
(`resolveRouteChrome`, `packs.ts`). `DevicePreview.vue` reads it as `routeChrome`:

| `AppChrome` field | What the phone does when it is set |
| --- | --- |
| `background` | Background of the app surface behind the page |
| `headerBackground` | Sets `--app-header-fill`; also fills the status-bar cap on a root page |
| `scrollUnderStatus` | On a non-root page: no platform header is drawn; the page gets status-bar height as top padding |
| `stickyHeader` | On a root page: a solid cap of status-bar height, filled with `headerBackground` |
| `collapsingHeader` | Same cap as `stickyHeader` (the phone treats the two alike) |
| `headerCollapseAt` | Scroll distance (default 48) at which `data-header-collapsed` is set; `--app-header-collapse` runs 0 to 1 over it. Read on every page |
| `light` | Light status-bar text while the app shows |
| `lightIndicator` | Light home indicator while the app shows, unless the keyboard or a sheet sets it |
| `headerSurface: "floating"` | The design system's `NavHeader` gets `floating` and a transparent backing until the page scrolls past the threshold |
| `presentation` | `push` (default), `modal` (Close instead of Back, vertical motion, no iOS edge-swipe back) or `expand` (the page opens as an overlay; the page under it stays mounted) |

A page may override `light` and `lightIndicator` while it shows (`setPageChrome`).

## What a page receives and may emit

`DevicePreview.vue` mounts the page in front with `:data="studio.data.value"` and
`@action="studio.dispatchAction"`, in the normal layer and the expand overlay alike. So a page gets
one prop, `data`, and may emit `action` with a `ScreenAction` (`{ id, title?, payload? }`); all
else comes from `useStudioContext()` ([README.md](README.md)).
`dispatchAction` (`usePrototypeStudio.ts`) handles `navigate` (`payload.route`), `back`,
`close` (`payload.boundary`, else `default`) and `toast` (`title`). Any other id goes to the
pack's `actions(studio, action)`; when that returns false or is missing, the workbench shows
`No action mapped for "<id>"` as a studio toast and design notice.

## Data and profile

- `data.presets`: the first is the starting data. `data.create(presetId)` builds fresh data for
  the first load, `applyStartingData` and Clear cache (all). `data.validate(input)` gates
  `importData`. `data.clearInteractions(data)` runs on Clear cache (interactions). `data.fields`
  describes editable values for the workbench (`InspectorPanel.vue`, `PageDataControls.vue`).
- `profile` is optional. `defaultPreset` is the one in use at load; `presets` are the built-ins (custom
  ones are kept at `<id>:profiles`). `apply(data, profile)` runs on every fresh data object and on
  `applyProfile`, then the profile is copied into `data.profile`. `valueFields` are the paths
  `saveProfile` captures; `capabilities` are the switches in `ProfileControls.vue`. Resets:
  [../workbench/profiles-and-resets.md](../workbench/profiles-and-resets.md).

## Conditions, flows and page IDs

- `scenarios` drives the Test pane. `useScenePlanner.ts` asks `journeyScope(route)` (empty means
  `page:<route>`; a set goes only to the page whose code acts on it), `journeyChoices(scope)` (a choice may declare `needs` when the test data can lack what it draws from), optional `conditionSets(scope)` (more sets on a page, one pick each), `pageStates(route)` and `sectionSlots(route)`;
  `validation.ts` checks saved plans against them. `pageData(route)` names the fields and
  capabilities shown for a page; `branches[route]` holds its triggers and conditions
  (`src/studio/scenarios/registry.ts`). Contract: [../workbench/journey-state-data.md](../workbench/journey-state-data.md).
- `journeys` (`JourneyDomain[]`) and the optional `overviewJourney` (`JourneyScenario`, in
  `app/flowTypes.ts`) are the authored flows; `src/studio/flows/journeys.ts` gathers them for the
  Journey pane and Flows view. Contract: [../workbench/flow-maps.md](../workbench/flow-maps.md).
- `pageReferences` feeds the context's `pageReference` for the page in front; `flag.read(studio)`
  sets the mode bit. Format: [../workbench/page-references.md](../workbench/page-references.md).

## The rest

- `dataModules`: a module whose `routes` include the page in front shows its `Report` and
  `Setup` in the Test pane (`PageDataControls.vue`, `DataModuleReport.vue`).
- `sessionState.clear()`: state kept outside `data`; Clear cache calls it in both scopes (`resets.ts`).
- `extend(studio)`: called once, last, as the context is built. Its keys are copied onto
  `studio.pack` (an object whose prototype is the pack): pages read `studio.pack.<key>`.

## What is checked

`node scripts/check-packs.mjs` loads every `pack.ts` and fails when: the id is invalid or not its
folder's name; the design system is missing; there is no locale; several root screens meet no
`TabBar`; a route id is bad or repeated, or `homeRoute` is not a route; a preset fails `validate`;
the knowledge folder is missing; a route is missing from the page-reference registry or its codes
are wrong; a flow repeats an id, names an unknown route, or has an unreachable step.

## Recheck only when

`ProductPack` or `AppChrome` changes a field, the registries or `resolveActivePack` change, what a
page is passed changes, or `check-packs.mjs` checks something else.
