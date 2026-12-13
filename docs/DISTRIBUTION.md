# Distribution and independent copies

## Playground vs Prod

- **Playground** is the maintainer's working copy (UAT). Routine development occurs here.
- **Prod** is a clean, standalone distribution exported from Playground with its own dependencies, source, assets, and portable knowledge. Sharing a parent directory creates no runtime link.
- Prod is generated or refreshed only on the owner's explicit instruction.

## Exporting Prod

```sh
npm run release:prod -- --to <fresh-folder>
```

`scripts/release-files.mjs` defines the allow-list (`src/`, `samples/`, `public/`, `scripts/`, `tests/`, `docs/`, `.md/workbench/`, `.md/design-systems/`, `.md/products/`, and root config files; nothing from `workspace/`). Owner notes (`.md/owner/`), local project coordination (`.md/project/`), `projects/<slug>/`, `workspace/`, any Source marked `localOnly` (its product, design system, pictures, notes and projects), `local/`, `work/`, `.ninode/local/`, credentials, symlinks, and special files are excluded. Templates from `scripts/release/templates/` replace maintainer-only root docs, and `.ninode/release.json` records SHA-256 hashes and the route compatibility inventory.

After staging a release commit, verify with `npm run check:release`.

## Version policy

Semantic versions controlled solely by the owner: Patch for compatible fixes, Minor for additive features, Major for breaking runtime/component/project/storage contracts. Published versions are immutable.

## Independent clones

```sh
npm run clone-sdk -- "copy-name"
```

Creates an independent installation from the shared-file inventory under `projectBase` (or `--to`), excluding designer projects, private notes, credentials, dependencies, and symlinks, with a fresh installation ID.
