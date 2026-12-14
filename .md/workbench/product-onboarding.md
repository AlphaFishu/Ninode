# Onboarding a product

Start from whatever the designer actually brings — a rough brief to research, messy grouped Figma
frames, clean Figma, screenshots, or existing code. Get a working first screen onto the phone
before writing heavy documentation; grow notes, flows, and states over rounds. See also
[importing-an-app.md](importing-an-app.md).

## Fast path (working screen first)

1. Scaffold with `npm run add-design-system -- "<App> UI"` and
   `npm run add-product -- "<App>" --ds <app>-ui` (creates `workspace/profiles/<id>/`).
2. Fill the four core colours (`surface-page`, `surface`, `text`, `background-brand`) plus whatever
   else their material actually shows in `foundations.json`. Status/secondary roles not seen yet
   default safely with a clear placeholder notice — no need to invent fake error/success palettes on
   round 1.
3. Build the first working screen using `--app-*` tokens and flexible phone layouts (no `:hover`, no
   fixed `300–500px` phone widths). Put it on the phone and state plainly what was guessed.

## Grow as the app grows

- **More screens & flows:** Add routes in `pack.ts` (or `npm run add-flow`) and wire `flows/journeys.ts`
  so the Map and Flows views stay accurate. Unregistered draft routes in `workspace/profiles/` still
  get live deterministic Page IDs and warn (rather than failing) until locked in
  `pageReferences/registry.json`.
- **Rich interactions:** Wire network actions through `studio.runOperation`, timed delays through
  `studio.waitFor`, `needs`/`arrive` on screens that require data, and separate `1 Journey`,
  `2 State`, and `3 Data`.
- **Notes:** A workspace profile only needs `knowledge/app/README.md` to start (`knowledge --check`
  validates extra `sources/*.json` files only if you add them). Keep fictional persona data only —
  never real personal data, credentials, live backend calls, or hardware permissions.
- **Verify:** Run `npm run check:conformance` and inspect the live phone (`?nosave=1`).
