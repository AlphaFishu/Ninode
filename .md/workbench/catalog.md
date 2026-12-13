# Design System catalog contract

Local architecture contract for `src/studio/design-system/` and design-system adapter catalogs.

## Principles

- One continuous scroll-first document showing all variants together; sidebar and search jump and never filter or hide sections.
- Real adapter components with isolated sample state; specimen edits never affect the phone, Profile, or product data.
- `LazyCatalogShard.vue` reserves `estimatedHeight` and mounts shards on approach or jump; user scroll/pointer/key input cancels anchor tracking during jump settlement.
- Fixed top bar: DS identity (+ switcher when >1 DS), concept search (direct before one-hop related, ↑↓/Enter/Esc), `Reset all examples`, `To App ↗`.
- Five fixed sidebar groups in order (empty groups omitted): **Foundations**, **Controls**, **Components**, **App patterns**, **OS patterns**. App patterns and OS patterns stay separate.
- `CatalogPreview.vue` scales fixed canvases uniformly down only (never up); full-device previews capped at 540 px and viewport height with actual scale caption.
- Section anchor ids are permanent.

## Recheck only when

Catalog group structure, lazy loading settlement, or specimen scaling rules change.

## The OS record

The tab lists records, not only design systems: **OS** comes first (`osRecord`,
`src/platform/os/catalog/`), then each design system. A record is a `CatalogRecord` (name, sidebar
groups, lazy pages, search concepts); a design system adapter is one. The OS record has no design
contract and its groups are "OS parts" and "OS behaviours". Its specimens mount the real Platform
parts and the open app's `presentation` components, so they follow the platform switch and the
phone's state.

## The token record

The tab draws every design system's tokens itself, from `foundations.json`
(`ContractGallery.vue`): under Foundations the sidebar always starts with Colour, Typography,
Spacing, Radius, Shadow, Motion and Size (`TOKEN_LINKS`, `TOKEN_CONCEPTS` in `catalogSearch.ts`).
Colour is the palette as ramps, then one table per element (Token, Role, Value), then one per
component. A design system's own pages never list colours or scales; they hold guidance and
entries. The rule for storing, naming and writing all of this is
[design-system-guide.md](design-system-guide.md).

