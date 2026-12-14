# Bringing design tokens in from Figma or another design system

Section 7 of the [design system guide](design-system-guide.md), kept on its own page: read the guide's
sections 2 to 4 (colour layers, naming, writing a token) first.

This guide is the standard for labelling what is brought in. Use it whenever a team hands over
Figma variables, messy Figma frames, screenshots, a tokens file, existing code, or just a brief —
**unless the team has its own naming and wants to keep it** (see "A team with its own naming"
below).

## Flexible on input, strict on output (owner, 2026-12-14)

There is no fixed token-importer script on purpose. Real designers bring completely different
starting points — clean Figma Variables or DTCG JSON, messy copy-pasted Figma with detached hexes
and zero variables, screenshots, Swift/Kotlin/Flutter/CSS code, or no design file at all — and
expect to refine incomplete work over rounds. Read whatever material they actually gave you,
consolidate near-duplicate colours into `palette` → `color` → `component` (keeping the standard
`$value` / `$description` shape), say clearly what you inferred, and let `npm run check:conformance`
validate the resulting `foundations.json` (required roles, 3-layer rules, dark-mode resolution, and
WCAG contrast).

## Where each thing goes

| In the source | Goes to | Notes |
| --- | --- | --- |
| Primitives, core or global colours (`Blue/600`, `gray.100`, a "Primitives" collection) | `palette` | Rename to `family-step`. Keep the team's family names. |
| Semantic or alias colours ("Tokens", "Semantic", `colorBgContainer`, `text/primary`) | `color` | Rename by section 3.1; keep what each one means. |
| Component-specific colours (`button/primary/bg`, `$tag-background-gray`) | `component` | Only if one component alone uses it; otherwise it is a semantic token. |
| A colour used straight from the primitives in a design | a new semantic token | Ask what it is for, then name that. Never leave a screen pointing at the palette. |
| Light and dark modes | `color` + `dark` | Bring light values into `color` and dark overrides into `dark` only when the app actually has a dark mode. |
| Text styles, spacing, radius, shadows | `type`, `space`, `radius`, `shadow` | Map onto the contract's roles first ([design-contract.md](design-contract.md), section 5); add an own role only for what is left. |

## Labelling a colour, step by step

1. **What does it colour?** That is the first word: `surface`, `background`, `text`, `border`,
   `icon`, `overlay`, `skeleton`.
2. **What is it for?** That is the role: the main action is `brand`; what is chosen is `selected`;
   status is `success`, `danger`, `warning`; "for use on a dark surface" is `inverse`; what sits
   on a fill is `on-<fill>`. No role means the plain, neutral one.
3. **How strong, and when?** `subtle`, `strong`, `bold`; `secondary`, `tertiary`, `disabled`;
   then `pressed`, `selected`, `focused`.
4. **Write one line saying where it is used**, with a real example. That is its `$description`.
5. If two names in the source turn out to be the same meaning, keep one token. If one name in the
   source is used for two meanings, make two tokens.

## What the common systems call the same thing

| Meaning | Here | Material 3 | shadcn / Tailwind | Apple (UIKit) | Carbon | Atlassian | Ant Design |
| --- | --- | --- | --- | --- | --- | --- | --- |
| The screen | `surface-page` | `surface` / `background` | `background` | `systemBackground` | `background` | `elevation.surface` | `colorBgLayout` |
| Cards, bars, sheets | `surface` | `surface-container` | `card` | `secondarySystemBackground` | `layer-01` | `elevation.surface.raised` | `colorBgContainer` |
| Fields, chips, wells | `surface-sunken` | `surface-container-high` | `muted` | `systemFill` | `field-01` | `elevation.surface.sunken` | `colorFillTertiary` |
| Primary text | `text` | `on-surface` | `foreground` | `label` | `text-primary` | `color.text` | `colorText` |
| Supporting text | `text-secondary` | `on-surface-variant` | `muted-foreground` | `secondaryLabel` | `text-secondary` | `color.text.subtle` | `colorTextSecondary` |
| Placeholders | `text-tertiary` | `outline` | `muted-foreground` | `tertiaryLabel` | `text-placeholder` | `color.text.subtlest` | `colorTextTertiary` |
| Hairline | `border-subtle` | `outline-variant` | `border` | `separator` | `border-subtle-01` | `color.border` | `colorBorderSecondary` |
| Control outline | `border-strong` | `outline` | `input` | `opaqueSeparator` | `border-strong-01` | `color.border.input` | `colorBorder` |
| The main action | `background-brand` | `primary` | `primary` | `tintColor` | `button-primary` | `color.background.brand.bold` | `colorPrimary` |
| What sits on it | `text-on-brand` | `on-primary` | `primary-foreground` | `white` | `text-on-color` | `color.text.inverse` | `colorTextLightSolid` |
| A tinted brand fill | `background-brand-subtle` | `primary-container` | `accent` | `tintColor` at low alpha | `highlight` | `color.background.brand.subtlest` | `colorPrimaryBg` |
| Brand-coloured text | `text-brand` | `primary` | `primary` | `link` | `link-primary` | `color.text.brand` | `colorPrimaryText` |
| Error | `text-danger` | `error` | `destructive` | `systemRed` | `support-error` | `color.text.danger` | `colorError` |
| Error tint | `background-danger-subtle` | `error-container` | `destructive` at low alpha | `systemRed` at low alpha | `notification-background-error` | `color.background.danger` | `colorErrorBg` |
| Success | `text-success` | (custom) | (custom) | `systemGreen` | `support-success` | `color.text.success` | `colorSuccess` |
| Caution | `text-warning` | (custom) | (custom) | `systemOrange` | `support-warning` | `color.text.warning` | `colorWarning` |
| Focus ring | `border-focused` | `primary` | `ring` | `tintColor` | `focus` | `color.border.focused` | `colorPrimaryBorder` |
| Dim behind a sheet | `overlay` | `scrim` | `black` at 80% | `black` at 40% | `overlay` | `color.blanket` | `colorBgMask` |
| Loading shape | `skeleton` | (custom) | `muted` | `systemFill` | `skeleton-background` | `color.skeleton` | `colorFillContent` |

These are the usual matches, written from each system's public naming, to start a mapping; read
what a token is used for in the team's own designs before trusting a row.

## Recording where it came from

List what came from the team's source in `source.slots` (`"color.background-brand"`,
`"type"`), and write the source, its version and the date read in the knowledge folder's
`README.md`. A value from the source wins on looks: if it breaks a craft rule it is kept and
reported, not refused.

## A team with its own naming

If the team already has a naming system and wants to keep it, keep it: their names are part of
their source. Put the tokens under the team's names, list them in `source.slots`, and the
contract keeps them and only reports that they do not follow this guide. Two things still hold:
the ten required tokens must exist under the standard names (point each at the team's own token,
`"background-brand": "{color.their-name}"`), because the Platform's own parts use them; and each
of the team's tokens still gets a `$description`. Note in the knowledge folder that the naming is
the team's and where it is documented.
