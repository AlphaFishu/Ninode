# Foundations

Source locator: `<FIGMA_URL>`. Read date: `YYYY-MM-DD`. Version: `unknown`.

## Observed source facts
- Colour roles: *(record exact values and token names from source)*
- Type roles: *(record families, weights, sizes, line heights)*
- Spacing, radius, elevation: *(record scale)*
- Safe areas and chrome dimensions: *(top, bottom, nav header)*

## Where the values live
- `src/design-systems/<DS_ID>/foundations.json` (the design contract). This shard records each value's source locator or the decision behind it; it does not repeat the values.

## Local decisions
- All tokens live in `foundations.json` and are emitted onto `.app-ui[data-ds="<DS_ID>"]` as `--app-*` by `src/platform/app/foundations.ts` (including bridge vars `--app-safe-top`, `--app-safe-bottom`, `--app-nav-height`, `--app-page-fill`, `--app-surface`, `--app-header-fill`, `--app-text`, `--app-font`).
- Never add private `--<DS_ID>-*` variable blocks or raw colours/px in CSS. See `.md/workbench/design-contract.md`.

## Open questions / assumptions
- *(none recorded)*

## Verification performed
- *(none yet)*

## Recheck only when
Foundation tokens or safe-area specs change in the source.
- Once the system needs more than its required colour roles, record colour in three layers (`palette`, `color`, `component`); see "Colour is recorded in three layers" in `.md/workbench/design-contract.md`. Never add one flat colour per class.
