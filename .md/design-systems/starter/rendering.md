# Starter rendering rules

Local placeholder only (no external source).

## Local decisions
- `.app-ui[data-ds="starter"]` explicitly resets inherited font family, size, weight, line-height, colour, text-transform, letter-spacing, and box-sizing before component styles apply.

## Recheck only when
The UI library boundary check flags inheritance leakage on `.app-ui[data-ds="starter"]`.
