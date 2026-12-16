# Farnest Design System: tokens (provenance)

All raw values live exclusively in `samples/farnest/design-system/foundations.json` and are emitted onto `.app-ui[data-ds="farnest-ui"]` as `--app-*` custom properties. Farnest Design System defines zero private `--farnest-ui-*` tokens in CSS.

## Local decisions (2026-12-07)

- **Colour tokens (`--app-color-*`, semantic names since 2026-12-10; see `.md/workbench/design-system-guide.md`):** Deep Evergreen (`background-brand`, `background-brand-pressed`, `background-brand-subtle`, `border-brand-subtle`, `text-on-brand-subtle`), white canvas (`surface-page`, `surface`), sage-stone subtle surfaces (`surface-sunken`, `background-neutral`), charcoal-forest inks (`text`, `text-secondary`, `text-tertiary`), translucent surfaces and washes (`surface-frosted`, `overlay-loading`), and status tokens (`text-success`, `text-warning`, `text-danger` with their subtle fills and borders). Farnest has no palette layer yet: its colours are written on the tokens.
- **Typography (`--app-font-*`):** Editorial serif display stack (`font.display`) applied to `display`, `title-1`, and `title-2`; system sans (`font.text`) applied to `title-3` through `caption-small` with tabular numerals for prices, ratings, and booking codes.
- **Geometry & elevation (`--app-radius-*`, `--app-shadow-*`):** Architectural rounded rectangles (`xs`, `control`, `card`, `sheet`) and subtle sage-tinted shadows (`search`, `raised`, `floating`, `overlay`).
