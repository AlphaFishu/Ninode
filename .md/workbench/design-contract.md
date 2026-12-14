# Design-system rules and contract

Single authoritative rulebook for every design system and every screen in Ninode Studio.
Code: `src/platform/app/foundations.ts` (contract resolution & `--app-*` generation), `scripts/check-ui-boundaries.mjs` (static guard), `scripts/check-packs.mjs` (adapter & contract guard).
Reference implementation: `src/design-systems/starter/`.

---

## 1. Precedence (owner rule, 2026-12-06)

1. **OS behaviour wins.** Structure iOS and Android define holds whatever the design system says: status bar and safe areas, home indicator, software keyboard, edge-swipe back, system sheets (`AppSheet`), pinned bottom bars (`AppBottomBar`), alerts, and in-app browser. The platform owns these; a design system never re-implements them. See `.md/os-patterns/`.
2. **The source wins on looks.** A value listed in `foundations.json` under `source.slots` is the team's own: it is kept even when it breaks a craft rule, and reported as a warning (`Source kept: …`). Team names stay by aliasing contract slots (`"title-1": "{type.headline-large}"`), and team roles are exposed too.
3. **Craft rules govern guesses.** Any value decided locally (not in `source.slots`) or filled by a platform default must pass every craft rule; a break is an error. Platform defaults fill silent slots, snap layout gaps to the DS's own spacing scale, and are reported. Required colour roles are never defaulted from nothing.

```json
"source": { "locator": "<FIGMA_URL> or repository path", "read": "YYYY-MM-DD", "slots": ["color", "type", "space"] }
```

Every value outside `source.slots` is a local decision and carries its reason in `notes`.

---

## 2. Ownership and isolation boundary

Ninode Studio maintains two strictly separate UI libraries:

| Owner | Code & styles | Surface | Assets |
| --- | --- | --- | --- |
| Platform | `src/platform/` | Phone shell, OS status bar, home indicator, keyboard, `AppSheet`, `AppBottomBar` | Platform icons |
| Design system | `src/design-systems/<id>/`, or `design-system/` in a Source folder | `.app-ui[data-ds="<id>"]` | `public/assets/design-systems/<id>/`, or the Source's `assets/` |
| Product pack | `src/products/<id>/`, or `app/` in a Source folder | Inside its DS surface | `/assets/products/<id>/`: `public/assets/products/<id>/`, or the Source's `assets/` |
| Workbench UI | `src/studio/ui/` | `@scope (.saas-ui) to (.app-ui)` (`--studio-*`) | `public/assets/studio/` |
| Document host | `src/host.css` | Mount dimensions only (`body { margin: 0 }`) | None |

- **One-way imports:** `src/studio/ui/` never imports `src/products/` or `src/design-systems/`; product and DS code never import `src/studio/` or workbench fonts (`@fontsource/ibm-plex*`).
- **One source of truth (`--app-*`):** `foundations.json` is the single place values live. `src/platform/app/foundations.ts` emits every slot and bridge variable (`--app-color-*`, `--app-font-*`, `--app-tracking-*`, `--app-family-*`, `--app-space-*`, `--app-{screen-margin,section-gap,group-gap,inline-gap,card-padding}`, `--app-radius-*`, `--app-shadow-*`, `--app-duration-*`, `--app-ease-*`, `--app-size-*`, plus `--app-page-fill`, `--app-surface`, `--app-header-fill`, `--app-text`, `--app-font`, `--app-safe-top`, `--app-safe-bottom`, `--app-nav-height`) onto `.app-ui[data-ds="<id>"]`.
- **No duplicate token layers:** Design-system components and screens read `--app-*` directly. Never maintain a second `--<ds-id>-*` variable block in CSS. If a component needs a brand-specific colour, type role, shadow, or size that isn't in the default slots, add that named role to `foundations.json` (with a note) and read `--app-<group>-<name>`.

---

## 3. Must have (every design system)

1. **`foundations.json` (the contract):** Must fill the four core un-guessable colour tokens (`surface-page`, `surface`, `text`, `background-brand`) and pass `resolveFoundations()`. Secondary and status roles not shown yet in early screenshots (`text-secondary`, `border-subtle`, `text-on-brand`, `text-success`, `text-danger`, `text-warning`) derive or fall back to safe placeholder defaults with a warning until replaced. Tokens of the design system's own are allowed and encouraged in `foundations.json` rather than hardcoded in CSS; name and describe them by [design-system-guide.md](design-system-guide.md).
2. **Scoped surface reset (`surface.css` / `styles.css`):** Every rule sits under `.app-ui[data-ds="<id>"]` and resets `box-sizing`, `font`, `color`, and `background` from `--app-*`.
3. **In-app navigation chrome (`adapter.ts` → `chrome`):**
   - `NavHeader` (required) — pushed-screen top bar styled by the DS.
   - `TabBar` (required when any product using this DS has >1 root screen).
4. **Presentation primitives (`adapter.ts` → `presentation`):**
   - `Sheet` (must wrap platform `AppSheet` for mechanics; DS draws header/body/footer looks only).
   - `SheetActions`, `ErrorPresentation`, `FullscreenLoading`, `Skeleton` (recommended), `Toast`.
5. **Required icon roles (`src/platform/app/iconRoles.ts`):** Map every required in-app role (`nav-back`, `nav-close`, `disclosure`, `check`, `info`, `warning`, `error`, `success`, `offline`, `maintenance`, `spinner`). Keep SVG as SVG; record gaps in `.md/design-systems/<id>/icons.md`.
6. **Knowledge folder:** `.md/design-systems/<id>/` recording observed source facts, local decisions, assumptions, and performed verifications (do not duplicate raw token tables from `foundations.json`).
7. **Catalog & semantic search (`catalogNavigation`, `catalog`, `catalogSearch`):** Follow the semantic search contract in Section 6 below.
8. **Optional text-size scaling (`text-size.json`):** Declares `steps` (`regular`, `large`, `xlarge`) and `smallBelow`. The platform grows every `--app-font-*` automatically on `[data-text-size="..."]`.

---

## 4. Never

- **Never define or read private `--<id>-*` tokens** or redeclare `--app-*` bridge blocks in CSS. All values come from `foundations.json`.
- **Never write raw colours** (`#hex`, `rgb()`, `hsl()`, named colours except `transparent` / `currentColor`) in design-system CSS, `components/*.vue`, or Master product screens. On **Project exploration branches** (`pages/forks/`, `pages/new/`), raw colours warn while exploring so a designer can try quick A/B ideas without polluting Master's `foundations.json`, and become hard errors under `--strict-colors` when promoting into Master.
- **Never write fixed phone-frame widths (`300px`–`500px`)** in product or project screens; layouts must flex across 360 px to 440 px phones.
- **Never write raw `px` values** for typography (`font-size`, `line-height`), spacing (`padding`, `margin`, `gap`), border-radius, or `box-shadow` in design-system CSS or `components/*.vue` (except `0` / `1px` hairline borders and `50%`). On product and project screens, unmarked raw `px` triggers a boundary notice (and fails under `--strict-px`) unless marked with `/* measured */`.
- **Never re-implement platform OS parts** inside a design system: no `StatusBar.vue`, no `HomeIndicator.vue`, no custom keyboard, no custom sheet drag/detent/scrim mechanics (`AppSheet` owns those), no manual safe-area bottom bars (`AppBottomBar` owns those).
- **Never add `:hover` styles** inside phone surfaces (`src/design-systems/*/*.css`, `src/design-systems/*/components/*.vue`, product pages, or project pages). Phone prototypes are touch-only.
- **Never reference `--studio-*` tokens**, workbench assets (`/assets/studio/`), or `src/studio/` code.
- **Never bundle proprietary fonts** without redistribution rights; use installed-only aliases with documented fallbacks.
- **Fonts come from the designer's computer by default (owner, 2026-12-13).** Ninode hosts nothing and fetches no font. A screen uses a font installed on the computer (the samples use the system's, with fallbacks) or a font file in the designer's own app or workspace; the workbench's two faces are installed with the studio (`@fontsource/ibm-plex-*`). Never add a web font link (Google Fonts, Adobe Fonts, a CDN) on your own, to the studio, a sample or any design system: it would be an outside connection `SECURITY.md` says there is not. A web font is not forbidden: you may suggest one when it fits, saying it would be fetched from the web each time the app opens, and the designer decides. One they choose, or that their own app already loads, stays in their app.
- **Never commit `.jpg` or `.png` raster photography** for new product or design-system assets; convert and store raster photos as `.webp` (and keep icons/vectors as SVG) to keep repository size small.
- **Never add external UI component packages** (study them read-only for behaviour).

---

## 5. Contract slots (`foundations.json`)

| Group | Contract roles | Rule |
| --- | --- | --- |
| `color` | Semantic tokens, named `<element>-<role>-<emphasis>-<state>` with the element first (`surface`, `background`, `text`, `border`, `icon`, `overlay`, `skeleton`). Standard set: `surface-page`, `surface`, `surface-sunken`, `background-brand(-pressed, -subtle)`, `background-neutral-strong`, `background-neutral-bold`, `background-success(-subtle)`, `background-danger-subtle`, `background-warning-subtle`, `text`, `text-secondary`, `text-tertiary`, `text-disabled`, `text-brand`, `text-on-brand`, `text-success`, `text-danger`, `text-warning`, `border-subtle`, `border-strong`, `border-bold`, `border-brand`, `border-danger`, `border-focused`, `overlay` (+ the design system's own) | A name must start with its element. Valid CSS colour. Four core roles (`surface-page`, `surface`, `text`, `background-brand`) are required (section 3); secondary/status roles derive or fall back to warned placeholders on day-1 rough drafts until the real designs show them. Names from before 2026-12-10 still resolve for saved projects only (`LEGACY_COLOR_NAMES`). Naming rules, vocabulary and the old-to-new map: [design-system-guide.md](design-system-guide.md). |
| `type` | `display`, `title-1`, `title-2`, `title-3`, `body`, `body-strong`, `subhead`, `label`, `caption`, `caption-small` (+ team roles) | Craft: whole px; `line >= size`; weight in steps of 100; descending ladder `display > title-1 > title-2 > title-3 >= body >= subhead >= caption >= caption-small`; `body >= 14px`; `caption-small >= 10px`. |
| `space` | Ascending array of px steps (e.g. `[0, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64]`) | Craft: unique ascending even whole px. |
| `layout` | `screen-margin`, `section-gap`, `group-gap`, `inline-gap`, `card-padding` | Craft: each must be a step of `space`. |
| `radius` | Own scale + `control`, `card`, `sheet` | Whole px or `{radius.<key>}` alias. |
| `shadow` | `raised`, `floating`, `overlay` (+ optional extra elevations) | Valid CSS `box-shadow`. |
| `duration` / `ease` | `fast`, `base`, `slow` / `standard`, `enter`, `exit` | `fast <= base <= slow` in whole ms; valid CSS timing functions. |
| `size` | `touch`, `control-sm`, `control-md`, `control-lg`, `row-min`, `icon-sm`, `icon-md`, `icon-lg` | **OS rule (all origins):** `touch >= 44`. Craft: `control-sm <= control-md <= control-lg`. |
| `font` | `text`, `display`, `mono` | Font-family lists; `display` defaults to `{font.text}`. |

Low contrast (< 4.5:1 for `text`/`text-secondary` on `surface-page`, `text` on `surface`, `text-on-brand` on `background-brand`) is reported as a warning, not an error.

### Colour is recorded in three layers

A design system that has grown past its first screens records colour in three groups, each pointing at the one before (owner, 2026-12-10, after Meridian reached 63 flat tokens, one per class: "create one color per class which is wrong"; then renamed the same day to semantic names: "why color is not semantic system naming"):

| Group | Holds | Rule |
| --- | --- | --- |
| `palette` | The colours themselves, by family and step: `"midnight-800": "#17233F"` | Plain colours only. Each colour is written once. Never exposed to screens. An unused palette colour is reported. |
| `color` | Semantic tokens: what a colour is for across the app: `"background-selected": "{palette.midnight-800}"` | Named element first. Points at the palette or another token. A faded colour is `color-mix(in srgb, {palette.x} 52%, transparent)`. A token of the design system's own is written `{ "$value", "$description" }`. |
| `component` | Colours of one component, under its name: `"seat": { "seat-background-extra": "{color.background-highlight}" }` | Named `<component>-<element>-<variant>`, exposed as `--app-color-<token>`. A token is a semantic token or a component token, never both, and belongs to one component. |

**Dark (owner, 2026-12-11: "its app so dark mode ok"):** a design system whose app has a dark mode adds a `dark` group: `"dark": { "surface-page": "{palette.ink-950}", "text": "{palette.white}" }`. It gives an existing colour token (semantic or component) its dark value; every token not named there is followed again with the dark values, so one written in terms of others follows them into dark. Without a `dark` group the app stays light, as a real app without dark mode does. Contrast is checked in dark too. Take it from the team's source; never invent a dark set for an app that has none.

With a `palette` present, a raw colour written in `color`, `component` or `dark` is refused, and any own token without a `$description` is warned. `npm run check:packs` also refuses a colour that a file uses but its design system does not define. How to name, write and add one, and how the Design System tab shows the record: [design-system-guide.md](design-system-guide.md).

### Using contract tokens in CSS

```css
font: var(--app-font-body);
letter-spacing: var(--app-tracking-body);
color: var(--app-color-text-secondary);
padding: var(--app-card-padding) var(--app-screen-margin);
gap: var(--app-space-12);
border-radius: var(--app-radius-card);
box-shadow: var(--app-shadow-raised);
transition: transform var(--app-duration-base) var(--app-ease-standard);
min-height: var(--app-size-touch);
```

---

## 6. Catalog naming & semantic search guideline

Designers search by visual shape, user job, or everyday synonyms (`"half sheet"`, `"popup"`, `"chip"`, `"bottom bar"`, `"spinner"`), rarely by internal code names. In every `catalog/search.ts` and `catalog/shards.ts`:

1. **Fixed five-tier semantic group order:** `Foundations` → `Controls` → `Components` → `App patterns` → `OS patterns`.
2. **Canonical plain-English `name` first:** Put the clearest standard UI term first (`"Bottom sheets & toasts"`, `"Buttons & CTAs"`), with brand nicknames in descriptions or `aliases`.
3. **Visual `looksLike` + functional `usedFor`:** Describe shape/anatomy in `looksLike` and user job in `usedFor`.
4. **Rich plain-language `aliases`:** Include everyday synonyms, size/detent variants, and platform terms (`["sheet", "half sheet", "bottom sheet", "drawer", "modal", "popup"]`).
5. **One-hop `related` links:** Link adjacent anchors so searching one concept surfaces closely related parts underneath direct hits.

The workbench search engine (`src/studio/design-system/catalogSearch.ts`) adds synonym expansion, stemming, partial multi-word queries, and close typo tolerance on top of these fields.

---

## 7. How to add a design system

1. Scaffold from the clean Starter template:
   ```bash
   npm run add-design-system -- "<Name>"
   ```
   Creates `workspace/profiles/<profile>/design-system/` and its notes in `workspace/profiles/<profile>/knowledge/design-system/` ("Atlas UI" goes with the Source `atlas`).
2. Read the design source first. Record exact locators, versions, and read dates in that notes folder.
3. Fill the design system's `foundations.json`. List source-derived slots in `source.slots`; document local decisions in `notes`. Add any brand-specific colour, type, shadow, or size roles directly to `foundations.json`.
4. Build `surface.css` and `components/*.vue` reading `--app-*` only (wrap `AppSheet` for `Sheet.vue`; implement `NavHeader` and `TabBar` only for `chrome` — never `StatusBar` or `HomeIndicator`).
5. Map all required icon roles in `icons.ts` (keep SVG as SVG; note any gaps in `.md/design-systems/<id>/icons.md`).
6. Populate `catalog/` galleries, `shards.ts`, and `search.ts` following Section 6.
7. Run the verification checklist below and inspect both **iOS** and **Android** in the browser.

---

## 8. Verification checklist

- [ ] `npm run check:conformance` — one-command static gate covering `check:layers`, `check:ui-boundaries` (Master + project branch pages: no fixed `300..500px` phone widths, no private `--<id>-*` tokens, no `:hover`; raw colours error on Master/DS and warn during Project exploration, erroring under `--strict-colors`), `check:packs` (including undefined tokens in project pages and banning raw `setTimeout`/`setInterval` in `scenarios.ts`), `check:projects`, and `knowledge --check`.
- [ ] Optional: `npm run check:responsive -- --product <id>` — drives the studio's real OS, device, text-size, dark-mode, and language controls in headless Chrome (`Galaxy S24 360px XL`, `iPhone SE 375×667 XL`, `iPhone 17 Pro Max 440px Dark`, `iPhone 16 XL` longest locale) to catch horizontal overflow, clipped text, safe-area collisions, and iOS 44 pt / Android 48 dp touch targets on demand.
- [ ] `npm run lint` and `npm run build` — pass with zero warnings/errors.
- [ ] `npm test` — passes (including `foundations.test.mjs`, `ui-boundaries.test.mjs`, `packs.test.mjs`, `conformance-negative-controls.test.mjs`, `cross-feature-invariants.test.mjs`).
- [ ] Browser review on **iOS** and **Android**: Design System catalog renders cleanly, editing a `foundations.json` value visibly updates components, and text-size `Regular / L / XL` scales cleanly on both Master and project pages.

> **Core architecture.** This note describes how the platform works for every app, not one app or
> sample. Change it only when the owner re-architects it, and then update its rules and their
> reasons in the same change, so the next agent reads why, not only what.

## Recheck only when

A contract slot, validation rule, ownership boundary, or scaffold template changes.
