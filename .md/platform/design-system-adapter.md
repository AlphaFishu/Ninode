# How a design system plugs in

What the platform takes from a design system and what it does with each part. Code:
`app/types.ts` (`DesignSystemAdapter`), `src/design-systems/index.ts` (registry and CSS),
`engine/packs.ts`, `app/foundations.ts`, `app/iconRoles.ts`, `device/DevicePreview.vue`,
`device/PageStateLayer.vue`. The rules a design system follows are in
[../workbench/design-contract.md](../workbench/design-contract.md) and
[../workbench/design-system-guide.md](../workbench/design-system-guide.md); this page does not repeat them.

## How a design system is found and chosen

- Each design system default-exports one adapter from `adapter.ts`, wrapped in
  `defineDesignSystem(...)`. Worked example: `samples/farnest/design-system/adapter.ts`.
- `src/design-systems/index.ts` loads every `adapter.ts` in three homes:
  `workspace/profiles/*/design-system/`, `src/design-systems/*/` and `samples/*/design-system/`.
  It keys them by the adapter's `id` (`designSystems`, `getDesignSystem(id)`).
- The build scripts find the same folders through `scripts/source-paths.mjs`
  (`listDesignSystems`). There, a Source folder's design system is named by the `id:` written in its
  `adapter.ts`; a folder under `src/design-systems/` is named by the folder.
- A product names its design system by id: `ProductPack.designSystem`.
- `resolveActivePack` (`engine/packs.ts`) picks the product, then takes
  `designSystems[pack.designSystem]`. If that id is not installed it falls back to `starter`
  (`src/design-systems/starter/`). Only when `starter` is missing too does it throw.

## The adapter, field by field

| Field | What the platform does with it | Where |
| --- | --- | --- |
| `id`, `name`, `version` | `id` keys the registry and scopes the CSS (`data-ds`). | `design-systems/index.ts`, `DevicePreview.vue` |
| `device.safeTop`, `safeBottom` | Pad the status-bar and home-indicator areas of every screen, cap and bottom bar; placed sheets and the toast; also written as `--app-safe-top`, `--app-safe-bottom`. The chosen phone's own `safeTop` / `safeBottom` (`app/devices.ts`, measured) win; these are the fallback. | `DevicePreview.vue`, `app/AppSheet.vue`, `foundations.ts` |
| `device.navHeight` | Written as `--app-nav-height`. | `foundations.ts` |
| `device.devices`, `defaultDevice` | The phones on offer; an empty list means the platform's `DEFAULT_DEVICES`, an empty default means `iphone-15`. A device saved per OS is tried first. | `engine/usePrototypeStudio.ts`, `app/devices.ts` |
| `chrome.NavHeader` | Mounted above a pushed page. Required. | `DevicePreview.vue` |
| `chrome.TabBar` | Mounted at the bottom of a root page. Optional, but required when a product has more than one root screen. | `DevicePreview.vue`, `scripts/check-packs.mjs` |
| `presentation.*` | Mounted for page states, waits and toasts (table below). `Sheet` and `SheetActions` are not mounted by the platform: pages and the design system's own parts use them. | `DevicePreview.vue`, `PageStateLayer.vue` |
| `icons` | Not read by the phone. The design system's own parts draw them; the check requires every required role. | `scripts/check-packs.mjs` |
| `foundations` | The parsed `foundations.json`; turned into CSS variables (below). | `design-systems/index.ts` |
| `textSizeSteps`, `textSizeSmallBelow` | The text-size choices (below). | `usePrototypeStudio.ts`, `foundations.ts` |
| `catalogNavigation`, `catalog`, `catalogSearch` | The Design System tab: sidebar groups, shards loaded lazily by anchor, and search. | `src/studio/design-system/DesignSystemPage.vue` |
| `knowledge` | The folder of this design system's notes. The check requires it to exist. | `scripts/check-packs.mjs` |
| `localOnly` | The release leaves out the design system's folder and notes. | `scripts/release-files.mjs` (`localOnlyPaths`) |

## The parts the platform mounts, and what it gives them

| Part | When the platform mounts it | What it is given |
| --- | --- | --- |
| `NavHeader` | A page that is not a root and does not set `chrome.scrollUnderStatus` | `title`, `can-back` (not a modal, and there is history or the page is not a root), `can-close` (modal page), `floating`; listens for `back` and `close` |
| `TabBar` | A root page, more than one root screen, the design system has one, keyboard down | `items` (`{ id, label }` per root screen), `active-id`; listens for `select` and navigates without animation |
| `Skeleton` | Page state `skeleton`; `FullscreenLoading` with `label="Loading…"` stands in when there is none | `lines: 5` |
| `FullscreenLoading` | Page state `loading` (no props), and while any operation holds a full-screen wait (`studio.fullscreenLoading`) | nothing |
| `ErrorPresentation` | Any other page state that is not `ready`, in the page or over it as a sheet (`engine/presentation/pagePolicy.ts` decides which) | `kind` (the state id, for example `offline`, `load-error-sheet`), `placement` (`page` or `sheet`), `on-retry`, `on-close` |
| `Toast` | While `studio.toast` holds a message; shown for 4000 ms (`TOAST_MS`) | `title`, `duration`, `tone` (`"success"` or none); listens for `dismiss` |

`on-retry` returns the page to `ready` and refreshes it; `on-close` returns it to `ready`
(`PageStateLayer.vue`). Worked `ErrorPresentation` parts that read all four are
`src/design-systems/starter/components/ErrorPresentation.vue` and the two samples'
`samples/meridian-v2/design-system/components/ErrorPresentation.vue` and
`samples/farnest/design-system/components/ErrorPresentation.vue`.

## From `foundations.json` to CSS

- `resolveFoundations` (`foundations.ts`) reads the file. Allowed groups: `source`, `font`,
  `palette`, `color`, `component`, `dark`, `type`, `space`, `layout`, `radius`, `shadow`, `duration`,
  `ease`, `size`, `notes`. Any other group is an error.
- **Merging:** each group is the design system's own keys, plus every key of `PLATFORM_DEFAULTS`
  it does not set. Each filled key is listed in `defaulted`. `space` is replaced whole, never merged.
  A defaulted `layout` value moves to the nearest step of the design system's `space`.
  Colours have defaults only for derived roles; the required ones (`REQUIRED_COLORS`) have none.
- **Colour layers:** `palette` values must be plain colours. `component` tokens join the colour
  roles under their own names. Then every `{group.key}` alias in `font`, `color`, `radius` and
  `palette` is followed to its value; a missing target or a loop of more than 8 steps is an error.
- **Error or warning:** an error is a value that is unusable or breaks an OS rule (for example
  `size.touch` under 44). A craft rule refuses a decided or defaulted value as an error, but a value
  the file lists under `source.slots` is kept and reported as a warning. Contrast below 4.5:1 and
  an unused palette colour are warnings only.
- `foundationsCss` writes one rule scoped to `.app-ui[data-ds="<id>"]`: `--app-color-<token>`,
  `--app-font-<role>` and `--app-tracking-<role>`, `--app-family-<key>`, `--app-space-<n>`,
  `--app-<layout role>`, `--app-radius-*`, `--app-shadow-*`, `--app-duration-*` (ms),
  `--app-ease-*`, `--app-size-*`, the device values above, and short names such as
  `--app-page-fill` and `--app-header-fill`. The palette itself is not written out.
- `src/design-systems/index.ts` does this once for **every** installed design system, in a
  `<style data-ds-foundations="<id>">` tag in the page head, and again when one is added or its
  `foundations.json` changes while the studio is open (no page reload: the same `sourceUpdates.ts`
  path as a product, [product-pack.md](product-pack.md)).
- The `dark` group (`ResolvedFoundations.dark`) becomes a second rule,
  `.app-ui[data-ds="<id>"][data-appearance="dark"]`, with every colour token's dark value and
  `color-scheme: dark`. `DevicePreview.vue` sets `data-appearance` from the context's `appearance`
  ([os-system.md](os-system.md), Appearance). Errors go to the console; warnings
  do not. The phone's app surface in `DevicePreview.vue` carries `class="app-ui"` and
  `data-ds="<id>"`, so only the active design system's variables apply inside it.

## Icons by role

`app/iconRoles.ts` lists the roles the platform names, what each means and who uses it. Required:
`nav-back`, `nav-close`, `disclosure`, `check`, `info`, `warning`, `error`, `success`, `offline`,
`maintenance`, `spinner`. A design system maps roles to an `IconSource` (an asset path or a
component) and may add its own names. A part asks by role through the design system's own icon
component, for example `samples/farnest/design-system/components/FarnestIcon.vue`, which falls
back to `info` for an unknown role.

## Text size

- `text-size.json` holds `steps` (`id`, `label`, `add`, `addSmall`, `line`), `smallBelow` and
  `fixed`. The adapter imports it and passes `steps` and `smallBelow`.
- The phone starts on the first step (`usePrototypeStudio.ts`); `setTextSize(id)` accepts only a
  listed id. The workbench shows the switch when there is more than one step (`StudioShell.vue`,
  `AppTextSizeSwitch.vue`). The phone surface carries `data-text-size="<id>"`.
- For each step that changes something, `foundationsCss` rewrites every `--app-font-<role>`: the
  size grows by `add`, or by `addSmall` below `smallBelow` (12 when unset), and the line by `line`.
- `scripts/text-size-plugin.mjs` does the same at build time for fixed `font-size` and
  `line-height` px values in the design system's and its products' CSS, except files listed in
  `fixed` and anything under `src/studio/`.

## What is checked

`scripts/check-packs.mjs` loads every adapter and refuses: a bad `id` or one that does not match its
folder, a missing `NavHeader` or required presentation part, a `StatusBar` or `HomeIndicator` in
`chrome`, a missing required icon role, any contract error, a missing knowledge folder and broken
catalog anchors. Contract warnings and defaulted slots are reported, not refused. It also refuses a
`--app-color-*` use the design system does not define.

## Recheck only when

The adapter's fields change, the registry's homes change, `resolveActivePack`'s fallback changes,
the props `DevicePreview.vue` or `PageStateLayer.vue` pass change, a group or output of
`foundations.ts` changes, an icon role becomes required, or text-size handling moves.
