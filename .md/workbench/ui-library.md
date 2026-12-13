# The workbench's own UI library

What the tool is drawn with. Code: `src/studio/ui/` and `src/studio/iconRegistry.ts`. It is a
different library from any product's design system, and the two never mix: the full rule is in
[design-contract.md](design-contract.md).

## How it is kept apart

Every rule sits inside `@scope (.saas-ui) to (.app-ui)`: it applies to the workbench and stops at
the phone. The workbench reads only `--studio-*` tokens; the phone only `--app-*`. Anything the
workbench teleports out of its tree (a menu, a dialog) carries the `saas-ui` class again.
`npm run check:ui-boundaries` refuses a crossing in either direction.

## The layers, in the order they load (`styles.css`)

| File | Holds |
| --- | --- |
| `fonts.css` | The workbench's own faces, self-hosted. No product face. |
| `tokens.css` | `--studio-*`: colours (surfaces, text, borders, the olive accent, warning), type sizes, spacing, radius, shadow, control heights, timing. Change a look here, never with a raw value in a component. |
| `base.css` | The element defaults inside the workbench. |
| `components.css` | The classes of the parts below (`ui-*`) and layout helpers (`ui-stack`, `ui-row`). |
| `shell.css` | The window: top bar, rails, Journey pane, Settings drawer, dialogs (`studio-*`). |
| `workbench.css` | The stage: phone tools, canvas, Test panel, trigger cards (`studio-*`). |
| `design-system.css` (in `src/studio/design-system/`) | The Design System view only. |

## The parts (`index.ts` exports them as `Ui…`)

| Part | Use it for |
| --- | --- |
| `Button.vue`, `IconButton.vue` | An action; icon-only needs a label for assistive tech |
| `Switch.vue` | An on/off that takes effect at once, in the tool's chrome (Console, Show original) |
| `Toggle.vue` | The same choice as a row in a settings list |
| `Checkbox.vue` | One of several independent options in a form |
| `Segmented.vue`, `Tabs.vue` | A few exclusive choices in a row; tabs when each shows different content |
| `Select.vue` | Many choices, or a menu of actions (the trigger's Fix menu); its menu stays on screen |
| `ChoiceCard.vue` | An exclusive choice that needs a title and a line of explanation |
| `Field.vue`, `Slider.vue` | Text and number entry |
| `Badge.vue`, `Notice.vue`, `Tooltip.vue` | A state word, a message in place, a hint on hover |
| `Panel.vue`, `SectionLabel.vue`, `PanelToggleIcon.vue`, `CatalogResetButton.vue` | Structure: a panel, a section's name, the collapse icon, the catalog's reset |

- Icons come from `iconRegistry.ts` as path data, drawn at the size the part asks for.
- A new part is added here and exported from `index.ts`; a one-off style in a component is the
  exception and uses tokens.
- The chosen item in a list is a fill in the tool's own highlight, never white, never a border
  (owner, 2026-12-10).

## Recheck only when

A layer, a token family or a part is added or removed.
