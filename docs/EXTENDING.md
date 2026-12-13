# Extending Ninode Studio

## Adding a route to a Master

Use `npm run add-flow -- <PRODUCT_ID> "Feature name"` to scaffold a page under the product's `features/` folder (wherever that product lives: a profile, a sample, or `src/products/`), register its route and entry, and assign a permanent 4-char page id and `entryCode`. For domain pages, add the page under `src/products/<PRODUCT_ID>/pages/<domain>/`, export it from that domain's `index.ts`, and register it in `pageReferences/registry.json`.

## Pages, components, and presentation boundaries

- Pages receive `{ data }` and emit `action` (`navigate`, `back`, `close`, `toast`, or product-specific actions).
- Stateful pages call `useStudioContext()`.
- Reuse the product's design system; never import `src/studio/ui`.
- Publish visible dialogs/errors via `usePagePresentation(read, { ownsHomeIndicator })` with a permanent presentation code.

## Journey, State, Data and triggers

- Model JOURNEY (operation outcomes via `runOperation`), STATE (whole-page and section slots), and DATA (shared typed model edited via `editPreviewData`) separately.
- Register external events as `branches` in `scenarios/branches.ts`; never place fake completion buttons on product screens.

## Back and Close

- `back()` returns one page.
- Flows entered from multiple callers call `captureReturn(name)` on entry and `closeTo(name)` on Close. Never implement Close by calling `back()` repeatedly.

## Page references

Every Master route has a deterministic 4-char hex page id (`sha256("ninode-page-reference-v1:<productId>:<routeId>")`) and permanent `entryCode` (1–255). Append only; never renumber. Resolve any screenshot ID with `npm run page-ref -- <ID>`.
