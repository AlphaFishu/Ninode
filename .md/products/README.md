# Product knowledge

Each product pack in `src/products/<PRODUCT_ID>/` owns a matching knowledge folder in `.md/products/<PRODUCT_ID>/` (a product inside a Source folder keeps its notes there, in `knowledge/app/`), seeded from `_template/`.

Use `node scripts/knowledge.mjs` for read-only lookup and `node scripts/knowledge.mjs --check` to validate portable paths, ids, and locator metadata.

## Installed products

- [blank/README.md](blank/README.md) — Empty placeholder product pack shipped with the studio.

## Recheck only when

A product pack is added, updated, or removed.
