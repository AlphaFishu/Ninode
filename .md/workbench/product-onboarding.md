# Onboarding a product

Inputs: a PRD (`<KNOWLEDGE_SOURCE_URL>`), design links (`<FIGMA_URL>`), or both (PRD is optional). Run `docs/DESIGN_INTAKE.md` first; `importing-an-app.md` says how to bring the app in.

1. Scaffold with `npm run add-product -- "<Name>" --ds <DS_ID>`. It creates `workspace/profiles/<PRODUCT_ID>/app/` and its notes in `workspace/profiles/<PRODUCT_ID>/knowledge/app/`.
2. Complete the source inventory in that notes folder's `sources/README.md`: domains, root vs pushed screens, data fields and distinct quantities (never invent conversions; store counts as integers), Profile capabilities, operations via `runOperation` with outcomes, external triggers, whole-page/section states, DATA conditions, outside provider boundaries, source gaps, presentation codes, and locales.
3. Classify every discovered rule: universal invariant (already in platform), product invariant (encoded and tested), product tunable (stored in data/config), or unknown (recorded as open question).
4. Record a feature shard (`.md/products/<PRODUCT_ID>/sources/features/<key>.md`) and decision index entries for every claim. Active design files win for visual appearance; note discrepancies with written docs.
5. Build by domain (`pages/<domain>/`). Change data types, preset fixtures, and validation together.
6. Model JOURNEY, STATE, and DATA independently for every page before implementing.
7. Write authored flow maps in `flows/journeys.ts` as you build.
8. Register every Master route in `pageReferences/registry.json` with its permanent 4-char page id and `entryCode`.
9. Use one consistent fictional persona; never real personal data, credentials, live backend calls, or hardware permissions.
10. Verify with `npm run check:packs`, `npm test`, `npm run build`, and full browser interaction, recording only performed checks in this month's file in `docs/validation/`.
