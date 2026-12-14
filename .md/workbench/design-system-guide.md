# Design system guide: how a record is stored, named and written

Read this before adding or changing anything the **Design System** tab shows: a colour, a token,
a component entry, or a whole design system. It is the rule for where each thing is stored, what
it is called, and how an entry is composed. The contract that enforces the values is
[design-contract.md](design-contract.md); the tab's own mechanics are [catalog.md](catalog.md).
It is also the standard for labelling tokens brought in from Figma or another design system
(section 7, on its own page: [design-system-import.md](design-system-import.md)).

**A design system's name** is "{its product} Design System": "Meridian Air Design System",
"Farnest Design System". Never "… UI" or a version in the name. It is written whole in the
design system's `name` and shown whole everywhere: the picker, its button, the gallery (owner,
2026-12-11).

Written 2026-12-10 on the owner's instruction, after Meridian's colours had grown into one flat
name per colour shown as a long grid of boxes: "why color is not semantic system naming … look at
a good design system like ant design, atlassian, ibm carbon … that should be guideline for design
system tab", and "write a rule guideline for this tab to store data, how to store, how to write
one."

## 1. What the tab shows, and where each part is stored

The tab lists **records** (owner, 2026-12-11): first the design system the open app uses, with
`OS` under it (what the phone does, shared by every app, so it has no heading of its own); then,
under **From your other sources** ("These libraries are not used in your current project."), each
other source's design system named by its source. The
`starter` template is not listed: it is what a new design system is copied from. Looking at another
source's design system says so beside the list ("From your other source · Farnest"). Nothing in a record lives in the tab's own
code; the tab only reads it.

| Part of a record | Stored in | Form |
| --- | --- | --- |
| Tokens: colour, type, spacing, radius, shadow, motion, size | `<ds>/foundations.json` | One JSON file. Groups: `palette`, `color`, `component`, `type`, `space`, `layout`, `radius`, `shadow`, `duration`, `ease`, `size`, `notes`, `source`. |
| Components | `<ds>/components/*.vue` | Real components, styled with tokens only. |
| Catalog pages (live specimens and guidance) | `<ds>/catalog/*.vue` | One page per family: foundations, controls, components, patterns. |
| Sidebar order and anchors | `<ds>/catalog/shards.ts` | `CatalogGroup[]` and `CatalogShard[]`. |
| Search (what it is called, what it looks like, what it is for) | `<ds>/catalog/search.ts` | `CatalogConcept[]`. |
| Decisions, sources, dates | the design system's knowledge folder: `README.md`, `tokens.md`, `icons.md` | Prose. Who decided, when, and why. |
| The OS record | `src/platform/os/catalog/`, rules in `.md/os-patterns/` | Same shapes as above; no tokens of its own. |

`<ds>` is `samples/<id>/design-system/`, `workspace/profiles/<id>/design-system/`, or the older
`src/design-systems/<id>/`. Ask `scripts/source-paths.mjs`; never spell the folder in code.

Two rules follow from this table:

1. **A value is stored once.** A colour is written in `palette`, a size in its scale. Everything
   else points at it. A catalog page never retypes a value: it reads the record.
2. **The token record is shown by the tab, not by a page.** A design system's own Foundations page
   holds guidance (how to use type on a photograph, how the icons are drawn). It does not rebuild
   a swatch list; the tab draws the colour record for every design system the same way (section 4).

## 2. Colour: three layers

| Layer | Group | Holds | Used by |
| --- | --- | --- | --- |
| Palette | `palette` | The colours themselves, each written once. | Only the two layers below. Never a screen. |
| Semantic tokens | `color` | What a colour is **for**, across the app. | Screens, components, the Platform. |
| Component tokens | `component` | Colours that belong to one component. | That component only. |

A screen asks for a meaning ("the text on a dark surface"), never for a colour ("white"). That is
what lets a palette change without touching a screen, and what makes two uses of the same grey
separable later. Atlassian puts it as: choose a token for its meaning, not because the value
happens to match.

## 3. Naming

### 3.1 Semantic tokens

```
<element>-<role>-<emphasis>-<state>
```

Element first, always. Then only the parts the token needs, in that order.

| Part | Words | Notes |
| --- | --- | --- |
| **element**: what is being coloured | `surface` · `background` · `text` · `border` · `icon` · `overlay` · `skeleton` | `surface` is what a screen or a container is made of. `background` is the fill of an element that sits on a surface (a button, a chip, a dot). Icons take the `text` token of the text beside them; `icon-*` exists only when an icon's colour differs from any text. |
| **role**: what it means | *(none)* neutral default · `brand` · `selected` · `highlight` · `accent` · `neutral` · `inverse` · `on-<fill>` · `success` · `danger` · `warning` · `page` · `immersive` | `brand` is the main action. `inverse` means "for use on a dark surface" (`text-inverse`, `border-inverse`). `on-brand` is what sits on the brand fill. A product may add a role of its own when none of these says it (`scarce`, `live`), and it must still name a meaning. |
| **emphasis**: how strong | `subtle` < *(none)* < `strong` < `bold` · for text `secondary`, `tertiary`, `disabled` · for surfaces `sunken`, `raised` | One ladder, used the same way everywhere: `border-subtle`, `border`, `border-strong`, `border-bold`. |
| **state**: when | `pressed` · `selected` · `focused` · `disabled` | Last. |

Examples: `surface-page` · `surface-immersive-raised` · `background-brand-pressed` ·
`background-success-subtle` · `text-inverse-secondary` · `text-on-brand` · `border-focused`.

Never in a semantic name:

- A colour or a look: ~~`champagne`~~, ~~`night`~~, ~~`sky`~~, ~~`ink`~~, ~~`soft`~~, ~~`dark`~~. Colour words belong to the palette.
- A component: ~~`seat-…`~~, ~~`pill`~~. That is a component token (3.2).
- A number, or the same thing said from the other side (~~`on-inverse-line`~~ is `border-inverse`).

One name, one meaning. If a token is used as text in one place and as a fill in another, it is two
tokens that may share a colour (`text-brand` and `background-brand`); a shared colour is not a
reason to share a name. The exception is a use that exists to match its neighbour: a cut-out ring
takes the `surface` behind it, a divider drawn as a thin block takes a `border` token.

### 3.2 Component tokens

```
<component>-<element>-<variant or state>
```

`seat-background-available` · `seat-border-selected` · `photo-overlay` · `pass-shadow`.
They sit under their component in `component`, use the same element words (plus `shadow` and
`accent` for a drawing), and may point at a semantic token. Make one only when no other component
will ever share the colour; two components sharing it means it is a semantic token.

### 3.3 Palette colours

```
<family>-<step>
```

`stone-50` … `stone-600`, `midnight-800`. Families are named for the colour; steps run light to
dark (50 to 950). Unstepped names are `white` and `black` only. Say what each family is for in
`notes["palette.<family>"]`; the tab prints it beside the ramp.

### 3.4 Everything else

Type, spacing, radius, shadow, motion and size keep the contract's role names
([design-contract.md](design-contract.md), section 5). A design system adds its own role there by
what it is for (`price`, `price-lg`), never by its value (~~`text-24`~~).

## 4. Writing a token

```json
{
  "palette": {
    "midnight-800": "#17233F",
    "champagne-100": "#F5EEDD"
  },
  "color": {
    "surface-page": "{palette.stone-50}",
    "background-selected": {
      "$value": "{palette.midnight-800}",
      "$description": "What is chosen: a radio, a switch that is on, the chosen day"
    },
    "text-inverse-secondary": {
      "$value": "color-mix(in srgb, {palette.white} 72%, transparent)",
      "$description": "Supporting text on a dark surface"
    }
  },
  "component": {
    "seat": {
      "seat-background-extra": {
        "$value": "{color.background-highlight}",
        "$description": "A seat with extra legroom"
      }
    }
  },
  "notes": {
    "palette.midnight": "What is chosen, and the night surfaces of the pass and scanner."
  }
}
```

- A token is its value, or `{ "$value", "$description" }` (the W3C design-token form). The tokens
  every design system has (`COLOR_ROLES` in `src/platform/app/foundations.ts`) are already
  described; **a token of the design system's own must carry a `$description`**: one line, what it
  is for, with a real example of where.
- A value points: `{palette.x}`, `{color.y}`, or a `color-mix` of pointers with `transparent`,
  `black` or `white`. With a `palette` present a raw colour anywhere else is refused.
- Write tokens in element order (surface, background, text, border, overlay, skeleton); the tab
  groups them that way whatever the order, but the file should read the same as the page.
- Why a value was chosen, by whom and when, goes in `notes` or the knowledge folder, never in the
  description. The description says what it is for; the note says why it is that.

### Before adding a colour

1. Is the colour already in the palette? Use it.
2. Does a semantic token already say this meaning? Use it, even if another token has the "right"
   value.
3. If not, add a semantic token, named by 3.1, pointing at the palette, with a `$description`.
4. Only if one component alone will ever use it, add a component token instead.
5. Add a palette colour last, when the look really needs a colour it does not have.

## 5. How the tab presents tokens

The tab draws this from the record. Nothing here is built by hand.

- **Three layers, three tabs:** Palette, Semantic tokens, Component tokens, each with its count.
  The tab bar stays at the top of the page while its layer is being read and lets go when the
  colour record ends, so a long record never needs scrolling back to switch layer.
- **Palette** as swatches: one row per family, steps light to dark, each with its step and value
  under it and the family's purpose beside its name. Every swatch is the same size (72 by 48),
  whatever the family holds; a row wraps, a swatch never stretches. `white` opens the first
  family and `black` closes it.
- **Semantic tokens** as tables, one per element, in the order of 3.1. Columns:
  **Token** (a swatch and the name) · **Role** (the description) · **Value** (what it points at,
  then the resolved colour). A row of chips shows one element at a time. The naming rule is shown
  once above the tables, on a real name.
- **Component tokens** as the same table, one per component.
- **A swatch's edge is drawn inside it:** a little black on a light colour, a little white on a
  very dark one. Never a grey line round a colour: it changes how the colour reads. A see-through
  colour sits on a checker.
- **Click a value to copy it** (a hex, a token name). It says "Copied" in place for a moment.
- No cards and no boxes around tokens: a heading, a line of explanation, rows with hairlines.
- The sidebar's Foundations group always starts with the token record, the same for every design
  system: Colour, Typography, Spacing, Radius, Shadow, Motion, Size. A design system's own
  Foundations links (type on a photograph, iconography) come after them. The sidebar has the same
  ground as the Build side panels.

This follows Carbon's token pages (a table per group: Token, Role, Value) and the owner's own
marks on the first version (2026-12-10: fixed swatches, inner edges, tabs that stick, copy on
click).

## 6. Writing a catalog entry

An entry is one component or one pattern on a catalog page. Its blocks, in this order; leave out a
block that has nothing to say, never reorder them:

1. **Name and purpose.** One line: what it is and what it is for.
2. **When to use, when not.** Two short lists. "When not" names what to use instead.
3. **Live specimen.** The real component, with state of its own, reset by the page's reset.
   Never a picture, never a copy of the markup.
4. **Anatomy.** The parts, numbered, each named once. Later blocks use these names.
5. **Variants.** Each one shown, with one line on when to pick it.
6. **States.** Default, pressed, selected, disabled, loading, error: the ones it has.
7. **Tokens.** A table: **Part · Property · Token** (`Container · background · background-brand`).
   This is how a reader learns which token does what without opening the code.
8. **Behaviour.** What the OS does for it (link the OS record) and what the component adds.
9. **Content.** Wording rules: length, case, what the label must say.
10. **Do and don't.** Pairs, each a single sentence.
11. **Related.** Other entries.

Rules for every entry:

- Styled with tokens only: no raw colour, size or font (`npm run check:ui-boundaries`).
- One anchor id per entry, prefixed with the design system's short id (`mv-buttons`), listed in
  `shards.ts` under its group: Foundations, Controls, Components, App patterns, OS patterns.
- One search concept per entry in `search.ts`: its name, what it looks like, what it is used for,
  the words someone would type. Write these for a person who does not know the name.
- Whatever the OS owns (sheet motion, keyboard, toast timing, loading) is shown in the **OS**
  record and only linked from here. A design system records how it dresses it.

The order comes from Carbon (Overview, Formatting with Anatomy, Content, Behaviours, then a
Specifications tab of token tables), Atlassian (Parts, best practices, content guidelines) and Ant
Design (When to use, Examples, then a Design Token table per component).

**Reference entry:** Meridian Air Design System → Controls → Buttons
(`samples/meridian-v2/design-system/catalog/ControlsGallery.vue`, `#mv-buttons`) is written in
this order, block for block. Copy its shape. The other component pages of the sample design
systems were written before this order; bring a page to it when the page is next changed.

## 7. Bringing tokens in from Figma or another design system

On its own page: [design-system-import.md](design-system-import.md): where each kind of token goes,
how to label a colour step by step, what the common systems call the same thing, how to record where
it came from, and a team that keeps its own naming.

## 8. Steps

**Add or change a colour:** follow "Before adding a colour" → edit `foundations.json` →
`npm run check:packs` (the contract, and that every colour a file uses exists) → look at the
record in the tab → note the decision, with date and who decided, in the knowledge folder.

**Rename or remove a token:** change `foundations.json`, then every use (search
`--app-color-<name>`). `check:packs` lists any use left behind. Add the old name to
`LEGACY_COLOR_NAMES` only if a saved project may still use it.

**Add a component entry:** build the component with tokens → add its entry to the catalog page in
the block order above → anchor in `shards.ts` → concept in `search.ts` → `npm run check:packs`,
`npm run check:ui-boundaries`.

**Add a design system:** `npm run add-design-system -- "<Name>"` → fill the required tokens →
when it needs more than a handful of colours of its own, add a `palette` and move every colour
into it.

## 9. What the checks refuse

| Rule | Check |
| --- | --- |
| A colour token must start with its element (a name from the team's source is kept and reported) | contract (`check:packs`) |
| A component token must start with its component's name (same exception) | contract |
| With a palette, no raw colour outside it | contract |
| With a palette, each own token has a `$description` | contract |
| A token is a semantic token or a component token, not both; a component token has one owner | contract |
| A palette colour nothing points at | contract, reported |
| Every colour a file uses exists in the design system it is drawn with; the Platform and the tool use only the tokens every design system has | `check:packs` |
| A name from before 2026-12-10 used in `src/` or a Source | `check:packs`, with the new name |
| Raw colour, size or font in a screen or component | `check:ui-boundaries` |

## 10. Names before 2026-12-10

On its own page: [design-system-old-names.md](design-system-old-names.md), for records written
before the naming rules.

## 11. Where this comes from

Read on 2026-12-10:

- **IBM Carbon** (`carbondesignsystem.com/elements/color/tokens`): a name starts with the element
  (`background`, `layer`, `text`, `border`), then the role, then the state; tokens are listed in
  tables per group with Token, Role and Value; component tokens are named component first
  (`button-primary`) and are for that component only; the palette (`Blue 60`) is separate.
- **Atlassian** (`atlassian.design/foundations/tokens/design-tokens`): a name is foundation,
  property, modifier (role, emphasis, state); emphasis runs `subtlest` to `boldest`; `inverse`
  means "on a bold background"; choose a token by meaning, not by value; components document
  their Parts.
- **Ant Design** (`ant.design/docs/react/customize-theme`, `/docs/spec/colors`): seed, map and
  alias tokens in layers, each derived from the one before; palettes as ten-step ramps; a Design
  Token table on every component page.

> **Core architecture.** This note describes how the platform works for every app, not one app or
> sample. Change it only when the owner re-architects it, and then update its rules and their
> reasons in the same change, so the next agent reads why, not only what.
