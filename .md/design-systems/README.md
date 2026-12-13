# Design-system knowledge

> **Rules & contract:** Every design system follows **[../workbench/design-contract.md](../workbench/design-contract.md)** (precedence, `--app-*` single source of truth, platform vs DS ownership, catalog naming & semantic search rules, onboarding steps, and checklist).

Each design-system adapter in `src/design-systems/<DS_ID>/` owns a matching knowledge folder in `.md/design-systems/<DS_ID>/` (a design system inside a Source folder keeps its notes there, in `knowledge/design-system/`), seeded from `_template/`. Shards record provenance and rationale; raw token values live only in `foundations.json`.

Every shard separates four kinds of statement:
1. Observed source fact (with locator, read date, and version or `unknown`).
2. Local decision.
3. Assumption or open question.
4. Verification actually performed.

## Installed design systems

- [starter/README.md](starter/README.md) — Neutral reference design system shipped with the studio.
- [nestway-ui](../../samples/nestway/knowledge/design-system/README.md) — Nestway editorial travel design system (sample; lives with its Source in `samples/nestway/`).
- [meridian-v2-ui](../../samples/meridian-v2/knowledge/design-system/README.md) — Meridian Air design system (sample; lives with its Source in `samples/meridian-v2/`).

## Recheck only when

A design system is added, updated, or removed.
