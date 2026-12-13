# Workbench shell contract

Local architecture contract for `src/studio/`.

## Purpose

Designers build in chat with a coding agent. They open Ninode Studio to **see**, **walk through**, **test** and **decide**. Anything that does not serve one of those four verbs does not belong in the workbench.

## Zones and navigation map

- **Product Profile list (Change ›):** the designer-facing word for a Source is "product profile" (owner, 2026-12-11). the designer's own product profiles, then the dashed "+ Create new product profile" row (one line: "Bring in your app and its design system."; it opens the start page, below; same width, padding and corners as the other rows, so its hover matches), a line, then the samples under the label "Author Sample App", whose (i) shows on hover what the samples' author says about them: each sample's `sampleNote` in its pack; each row keeps its design (owner, 2026-12-11).
- **Design system picker (Design System tab):** the author's samples carry the same purple "Sample" tag as the samples in the product profile list, top right on the name line, with the check under it on the second line (one shared style: `.ui-select-inline-badge--sample`, `.ui-select-opt-end--stack`); the designer's own design systems are plain rows. The tag comes from the samples folder (`isSampleDesignSystem`), so it cannot be switched off; AGENTS.md rule 11 (owner, 2026-12-11).
- **Top bar:** Slim 38 px bar (`--studio-topbar-h`) with compact 11 px controls, left to right:
  - Product switcher (a static label when one product is visible).
  - Master/Project selector: each project with a line on what it changed, examples tagged `Example`, the open one first with a check. It never acts: New project, a project's "…" (Rename, Duplicate, Archive) and Archived at the foot (projects the agent put away; each copies a "bring back" prompt) copy a prompt for the agent's chat, and "+ Create new product profile" opens the start page (see [working-with-a-designer.md](working-with-a-designer.md)).
  - Studio name and version (measured as it goes: hides the version first, then the name).
  - Go to screen (`⌘K`), then the Views pill (`Build · Flows · Design System`, stored in `?view=`). No panel buttons.
- **Start page (`?view=start`):** where "+ Create new product profile" leads and where someone new lands with the tour; see [start-page.md](start-page.md).
- **Guided tour ("Product Walkthrough"):** a lit spot and a box, step by step, from the start page through the studio; see [tour.md](tour.md).
- **Edge rails (Build only):** Collapsed panel leaves a 42 px rail on `--studio-surface-subtle` (`#f9f8f5`, matching the docked Phone tools bar) with a quiet, softened grey icon and vertical name (weight 400) so collapsed rails stay out of focus. Hover adds a subtle warm wash (`--studio-surface-hover`) and lifts text to `--studio-text-muted`. Below 640 px, rails become compact screen-edge tabs. Closing a panel returns focus to its rail.
- **Map panel (left):** White (`--studio-surface`), like the Settings drawer: a panel never shares the canvas colour.
  - Level 1 is base and branch and nothing else (`.md/workbench/flow-maps.md`, "What is what"): **Master** (one row named after the product, a lock icon) and **Project: <name>** (the open project's flows, plain rows; with none open, the projects to open). Picking Master or a project flow switches between original and project pages.
  - **Show original**, at the right of the Master label, puts Master's phone beside the project's (see below); it is offered on a page the project redesigned while a project flow is picked, and stays while on.
  - Master's own flows are picked inside Master: its level 2 has a select, "Whole app" or one flow. Master's own map is never authored: `flows/appMap.ts` joins the overview and every authored flow into one map (each page once, every arrow kept, pages in no flow shown unlinked), so the pane, its Overview chart and the Flows page cannot disagree.
  - Level 2 shows `MetroMini` (branches under their step; an arrow into a step drawn elsewhere is a dotted `↪` link row, tappable), Previous/Next, Overview full chart (click to inspect, `Jump to <page> ↗`, double-click jump), and `See all flows`.
  - The open slot is remembered per project. Never duplicate tappable phone items.
- **Show original (two phones, in a project):** Master's phone to the left of the project's, following it, each named above ([../platform/device.md](../platform/device.md), Compare). Kept in the address as `compare=1`.
  - Turned on only by the Journey pane's Show original; no switch at the stage head (owner, 2026-12-11).
  - When the console beside them would make the two phones smaller than the stage's height allows, it steps aside for a slim upright note in a light snackbar's look (white, no dark or accent weight) at the stage's right edge, without centring padding, "Not enough space to show the console"; the page ID stands to the right of the project's phone; the Console switch itself is untouched.
- **Phone stage (centre):** One column (tool row, directory line, phone + Test panel) at most 1280 px wide; when the window has spare width it first moves in from the left, up to 200 px (`margin-left: clamp(0px, 100% - 1280px, 200px)`). Owner layout, 2026-12-06.
  - **Tool row:** docked flush beneath the Top bar (`.studio-phone-tools-dock`, 36 px high, aligned with the Map header and Settings rail top cell) in `--studio-surface-subtle` (`#f9f8f5`) with zero gap above it so the phone gets maximum vertical room.
    - Two clusters separated by flexible space (`margin-left: auto` on `.studio-tool-cluster--right`, collapsing smoothly to a tight gap before wrapping).
    - Left cluster: platform, language when >1 locale, text size when the DS declares steps, Previous step, Refresh, Home. Right cluster: Copy page ID, Clear cache, device picker (no "Phone" label), scale selector Auto-fit / Actual size / Exact height 320–1600 px, zoom percentage.
    - Below 720 px stage width, gaps and padding compact to stay single-line; the inline OS badge on the device picker stays visible until space actually runs out (below 635 px).
  - **Directory line:** title, route and status badges on one line of fixed height (24 px): nothing appearing there may change its height, because the auto-fit phone would rescale. No "Open <app>" button: the app opens from its home-screen icon, as on a phone.
  - Phone and Test panel sit together, top-aligned in the stage grid, 48 px apart (`--studio-space-9`), centred on the **window's** middle, not the stage's: an open side panel would otherwise make a stage-centred phone look off to one side (owner, 2026-12-06).
    - Top alignment keeps every vertical pixel available for auto-fit scaling while leaving 26 px below for the phone shadow.
    - The centre is measured from the phone frame (the PAGE ID gutter does not count), and the group never moves past the stage edge; when the stage is too narrow it sits as close to the window's middle as it can. `updateOpticalCentre` in `StudioShell.vue` pads the stage grid on one side.
  - Vertical `PAGE ID:` gutter beside the phone. The phone screen's base is black (`.device-viewport`), so rounded corners never show a light rim.
- **Test panel (beside phone):** Transparent column permanently reserved so switching tabs never shifts the phone. A `Console` switch (`UiSwitch`) at the right end of its tab row hides the whole panel; the phone then sits alone in the middle and may use the freed width, and the switch moves to the right end of the directory line with zero padding so the line height never expands. Remembered per browser (`workspace.consoleHidden`). Three numbered tabs (`1 Journey`, `2 State`, `3 Data`) with 5 px green/grey availability dots independent of selection or values.
- **Settings drawer (right, closed by default):** Over the stage, frozen opaque header outside scrolling body. Tabs `Preset · Account · Data`.

## One home per control & taste

- Every control has one implementation and one name.
- Quiet chrome, transparent Test panel, neutral grey hover, one iris accent as soft tint, mono face for tool chrome, English `lang="en"` always.
- Data controls growing beyond a few lines become a `DataModule` (short report up to 3 lines + `Set up` modal).

## A refresh keeps the place (owner, 2026-12-10)

A browser refresh is for the latest work, never a reset of position. What must come back exactly as it was: the product, the view, the open project, the page on the phone, and the Journey pane's place (which flow is picked, list or steps, Master or project, Show original).

- The address carries product, view, project (`?project=<slug>`, written whenever a project is opened or left) and the page (the hash). A link with a project and a page opens the project **around that page**; only opening a project by hand goes to its start page.
- A fresh open with no project in the address opens the project last worked in for that product (kept in the browser, `<product>:lastProject`), around the page in the address. Going back to Master is remembered too, so choosing Master on purpose opens Master next time. A remembered project that no longer exists is forgotten and Master opens. A project named in the address always wins.
- The pane's place is kept for the tab (`sessionStorage`, per product and project).
- Any new piece of position added to the workbench is kept the same way: in the address when a link should carry it, otherwise for the tab. Never in memory only.

## Recheck only when

A new Data control grows beyond a few lines, a workbench zone or panel structure changes, or reset behaviour changes.
