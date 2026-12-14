# Page references contract

Local architecture contract for `src/studio/pageReferences/` and `scripts/resolve-page-reference.mjs`.

## Format

A whole reference reads **source, project, page**: `SSSS-JJJJJJ-PPPP-CCCCCC` (owner, 2026-12-10). It mirrors base and branch: which product, which branch of it, which page in which case.

- **Source (`SSSS`):** first 4 uppercase hex characters of `sha256("ninode-source-v1:" + productId)`.
- **Project (`JJJJJJ`):** the word `MASTER` for the product itself (also while a project is open and its original pages are showing), or the first 6 uppercase hex characters of `sha256("ninode-project-v1:" + productId + ":" + projectSlug)`. A hash is hex only, so it never spells `MASTER`.
- **Page (`PPPP-CCCCCC`):** 10 characters, unchanged from before the scope existed, so an older reference is the tail of its new one.
  - **Page ID (`PPPP`):** first 4 uppercase hex characters of `sha256("ninode-page-reference-v1:" + productId + ":" + routeId)`. Collisions within a product fail explicitly. A page a project added (`p.<slug>.<page>`) is derived the same way from its route; it is not in the product's registry and its entry code is 0.
  - **Case (`CCCCCC`):** a 30-bit unsigned integer encoded in uppercase base 36, zero-padded to 6 chars:
    - Bits 0–2: Starting-data preset (0–7)
    - Bits 3–7: Page state (0–31)
    - Bits 8–10: Journey outcome (0–7)
    - Bits 11–20: Visible presentation (0–1023; `normal` is 0)
    - Bits 21–28: Entry code of previous page (0–255; `0` is direct entry, or arrival from a project's own page)
    - Bit 29: Pack-defined mode flag (0–1)
- The page part stays 10 characters, not 8: the page ID and the case already need 46 bits, and keeping them as they were keeps every existing reference valid.

## Context suffix (`@<view>`)

The permanent base ID `SSSS-JJJJJJ-PPPP-CCCCCC` never changes. When copying a reference from the studio (`Copy page ID`), `studio.pageReferenceFull` stays compact (the bare permanent ID) on default settings, and appends `@<view>` (for example `@ios.iphone-16.en.regular.dark.offline`, plus optional `.c=...` extra conditions and `.s=...` section states) whenever any non-default OS, phone model, language, text size, dark appearance, offline state, extra condition scope, or section override is active. The vertical gutter beside the phone stays compact (`SSSS-JJJJJJ-PPPP-CCCCCC`) with the full reference in its tooltip.

## Stability & decoding

- Append only; never renumber or reuse page ids, entry codes, or code-table values. Never change how the source, project or page part is derived: a reference is permanent.
- Entry codes above 255 fail explicitly, requesting a new codec version.
- `npm run page-ref -- <reference>` accepts the full form with `@<view>`, the bare whole form (`SSSS-JJJJJJ-PPPP-CCCCCC`), the page part alone (`PPPP-CCCCCC`, as made before 2026-12-10), or `PPPP`. When `@<view>` is present, it prints a `View:` line with the decoded phone/OS/locale/text-size/appearance/offline/section context. It rejects an unknown source or project, unknown values, values `>= 2^30`, and non-canonical strings that do not round-trip.
- **Copy page ID** copies `pageReferenceFull`.

## Recheck only when

A product approaches 255 registered pages or a new codec version is explicitly introduced.
