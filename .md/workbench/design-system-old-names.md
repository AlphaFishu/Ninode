# Design system names before 2026-12-10

Section 10 of the [design system guide](design-system-guide.md), kept on its own page: only for a
record written before the naming rules of 2026-12-10.

The colours were renamed on 2026-12-10 without changing a value. The old names still resolve as
aliases so a project saved earlier keeps its colours; they are refused in `src/` and in Sources.
The full map is `LEGACY_COLOR_NAMES` in `src/platform/app/foundations.ts`. The ones met most:

| Was | Is |
| --- | --- |
| `page` | `surface-page` |
| `line` · `border` · `line-strong` | `border-subtle` · `border` · `border-strong` |
| `primary` · `primary-pressed` · `primary-soft` | `background-brand` · `background-brand-pressed` · `background-brand-subtle` |
| `primary` used as text, as an outline | `text-brand` · `border-brand` |
| `on-primary` · `primary-ink` | `text-on-brand` · `text-on-brand-subtle` |
| `text` used as a fill, as an outline | `background-neutral-bold` · `border-bold` |
| `positive` · `negative` · `warning` | `text-success` · `text-danger` · `text-warning` |
| `positive-soft` · `negative-soft` · `warning-soft` | `background-success-subtle` · `background-danger-subtle` · `background-warning-subtle` |
| `on-inverse` · `on-inverse-muted` | `text-inverse` · `text-inverse-secondary` |
| `scrim` · `surface-loading` | `overlay` · `overlay-loading` |
| `shimmer-base` · `shimmer-highlight` | `skeleton` · `skeleton-highlight` |
| `focus` | `border-focused` |
| Meridian: `night` · `select` · `champagne` | `surface-immersive` · `background-selected` · `background-highlight` |
