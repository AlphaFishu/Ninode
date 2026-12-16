# Flow maps contract

Local architecture contract for `FlowLibraryPage.vue`, `currentStep.ts`, `mapSelection.ts`, and `projects/flows.ts`.

## What is what: Master, authored flow, A/B, project path

Read this before touching the Journey pane, the Flows view or a product's flows. Each word has one meaning.

- **Master** is the product itself as it stands: every page, the original design of each, and how they connect. It is one real thing with its own map, never a stand-in for a flow and never a flat list of pages. It is locked in the workbench (read-only) and is the one row under **Master**, at the top of the Journey pane, named after the product.
- **Master's map is derived, never authored** (`flows/appMap.ts`): the overview and every authored flow joined into one. Each page appears once, every arrow is kept, an overview arrow that a flow spells out in more steps gives way to the flow's detail, and a page no flow reaches still shows as "In no flow yet". So the pane, its Overview chart and the Flows view cannot disagree. Never hand-write a second map of the app, and never show Master as one of its flows.
- **Authored flow** is one named path through Master with its branches and outcomes: a scenario such as *Book a Flight*. It is authored in the product (`<source>/app/flows/journeys.ts`), picked inside Master (open Master's steps: "Whole app" or one of its flows) and laid out under Project when one is open (unless it would open on the same page as a flow above it), and adds no pages of its own. A flow may carry a `start`: the starting data and conditions it begins from, run once when the flow is picked. A `start` never switches a design.
- **Overview** is an authored flow too: the product's short map of its areas (the tabs and the ways between them). It is the spine Master's map grows from.
- **Master is locked and never holds an alternative.** It gains no page, no flow and no second design of a page by being edited. Anything new or different (a custom page, a redesign, an A/B design, a new path) is made in a **Project**. If a request needs one and no project is open, the work starts by creating the project. The one way a project's work reaches Master is a deliberate merge (below).
- **The project is the designer's reality** (owner, 2026-12-10). Inside a project, what they see is the app and every edit is already "in" as far as they are concerned. Master on top of the Journey pane is how they know the version they are in is not Master. So the studio opens in the project last worked in, and nothing inside a project ever asks to be merged.
- **Merging into Master is rare, deliberate and undoable.** It happens only on the designer's word, for the range they chose (the whole project or named pages), and `unmerge` puts Master back. A designer learns it exists from the agent, in chat, at the moment they show they want their work to become Master: [working-with-a-designer.md](working-with-a-designer.md). Mechanics: [projects.md](projects.md).
- **Project** is a designer's branch of Master (`node scripts/project.mjs new`). It holds new pages (`add-page`), redesigned Master pages (`fork-page`: the fork replaces that Master route while the project is open) and its own paths (`flow.json`), listed with a Project badge. Project pages are never part of Master's map.
- **A/B** is a redesigned page in a project, compared with Master's original: B is the project's fork, A is Master. It is not an authored flow and not a flag inside a Master page. Several variations of one idea live in **one** project, each its own flow (owner, 2026-12-10): one may redesign Master's pages (forks), the others make their own pages (`add-page`), since a Master page can be forked once per project. Farnest's *A/B · Booking* is one: A · Total price first, B · Photo first.
- **Base and branch, like a pull request** (owner, 2026-12-10). Master is the base: locked, the originals. A project is a branch on top of it: everything Master has, plus what the project changed. All work happens in a project; "merge later" is how it reaches Master. The Journey pane is exactly these two, in this order, and nothing else:
  - **Master**: one row named after the product, a lock icon (no word), "Original · N pages". Its own flows are inside it.
  - **Project: <its name>**: with one open, the branch's flows as plain rows: the ones the project added, then the app's flows, **never two that open the same way**. Inside a project a page has one design, so a second flow starting on the same page from the same starting data and conditions would look the same when picked; the first one listed keeps it and the other is left out (`flows/openingData.ts`). Flows that start elsewhere, or on the same page from other data or conditions (Home with no flight, one flight, two flights today), stay (owner, 2026-12-10). A project flow sets how it opens with `start` in `flow.json` (starting data and conditions); an authored flow with its `start`. No New / changed marks and no summary: nobody reads them. With none open, one line says Master is locked and work happens in a project, and the product's projects are listed to open.
- **A page the project touched says so, in the page's breadcrumb above the phone**, never on the map's steps, where a tag cut the step's name short (owner, 2026-12-11). Two tags only (owner, 2026-12-10): `Modified` (a Master page the project changed) or `Custom design` (a page the project made). An untouched page carries no tag; with no project open there is none either: everything is Master. When Master changed under a modified page after the project started, the Project section opens with a short warning naming those pages and ending in a key for the AI agent ("Master's Home changed. Ask your AI agent about Ref: 5e7Ws"; the agent runs `node scripts/project.mjs ref <key>`).
- **Picking a row takes the phone to that thing's start** (owner, 2026-12-11). Picking the Master row, from any row and every time, opens the app's start page in its original design with the phone's stack reset (Back does not lead into the flow just left); picking a flow under Project opens its first stop (a flow restarts only when a different flow is picked). Neither changes data or conditions; a refresh, "Show original" and the Master row's `>` steps never move the phone to a start.
- **Show original** is a switch at the right of the **Master** label: Master's phone beside the project's, following it, each named above (owner, 2026-12-11: this switch does the comparing; the separate "Compare with Master" switch is gone). The project's phone and its steps stay as they are. It is offered when a project flow is picked **and** the page on the phone is one the project redesigned, and stays on while the designer walks the project (owner, 2026-12-15; before that it turned itself off on a page Master lacks or the project did not change). On a page the project did not change, Master's phone dims with a note, "No difference · Both screens are the same design"; on a page only the project has, it shows an empty screen with "No Original Reference"; on a redesigned page it is back at full strength. Picking Master turns it off with a toast, "Show original is off · You're viewing Master directly." Details: `.md/platform/device.md`. While comparing, the console's arrows start from the project's phone, never Master's. It is hidden while Master is picked (that is the original already). Picking a row leaves it as it is. Kept in the address as `compare=1`. It is the only such control: no second button elsewhere (owner, 2026-12-10).
- **An example project ships with a sample.** A sample may carry projects in `samples/<id>/projects/<slug>/` (`node scripts/project.mjs new "Name" --product <id> --example`). They open like any project and keep no history of their own: the studio's repository is their history. Meridian's *A/B · Home B* is one: its fork of Home is design B, Master's Home is A. The designer's own projects live in `workspace/profiles/<profile>/projects/`; the author's sample projects made in the studio, in `workspace/author-samples/<sample>/projects/` (layout since 2026-12-12).

## Why it is partitioned this way (the owner's concerns, 2026-12-10)

Intent, not history: read this before changing how Master and projects relate.

- **Master is separate, locked and on top** so a designer always knows the version they are in is
  not Master unless they deliberately merge. Without that label nothing tells them.
- **Work has its own space (the project)** because people treat whatever they edit as already
  merged: the project is the new reality they are in. Giving that reality its own space lets it be
  true for them without Master changing by accident.
- **Nothing new is ever made in Master** (no page, flow or second design) so that "the original"
  stays one thing everybody can return to and compare with. An alternative built inside Master
  (as the first A/B was) leaves no original to compare against and no project to show for it.
- **Every page says whether the project changed or made it** (in its breadcrumb) so that inside their reality a designer can
  still tell what is theirs.
- **Merging is deliberate, ranged and undoable, and is taught by the agent in chat** because a
  non-technical designer will not know the step exists, will not understand a conflict, and mostly
  talks to an agent rather than reading the workbench. So the agent raises it only when they show
  they want their work to become Master, asks how much, and can undo it.
- **The platform carries these rules, not each product or each agent,** because this is a platform
  for many products and agents vary. A rule that lives only in a guideline will be missed.
- **The concern behind all of it:** a designer must never open the studio and find their work
  gone, and must never be handed a technical decision they cannot answer by looking at the phone.

## Journey pane steps (`MetroMini`)

- One rule for every map, Master's and a flow's: the first arrow drawn into a step is how the map reaches it. A step's first way on continues its line; each other way opens a branch under it, captioned with its condition or action.
- An arrow into a step already drawn (a branch rejoining, a jump to another area, a way back) is a dotted `↪` link row under its own step, tappable. No step is drawn twice and no arrow is dropped.
- The first step on a page carries the page's name; a later step on the same page is an outcome and keeps its own label. A caption that only repeats the step's name is not shown.
- Master's header counts pages ("18 pages"); a flow's counts steps.

## Flows view

- Scroll-first document stacking all product flows grouped by domain, followed by active project paths.
- Pinned domain bar (self-scrolling horizontally without taking focus), search (jumps and marks, never hides), legend (a step with no page yet reads **Not built**, not "Gap": outlined like Boundary with a red dashed edge, as its card is drawn, so it is not read as the red error lines), and Resolution pill at the bar's right edge (`Actual Size` default, `Overview` scaled to fit). The map pane's Overview window has the same pill in its header; there `Overview` fits the whole map to the window, width and height, 35% at least (owner, 2026-12-11).
- Floating details panel beneath the pinned bar with its own scroll, pinned title/close, entry conditions, limits, source links, and `Open in app`.
- Opening a step uses current data and never synthesizes prerequisites. Double-click opens directly.
- Empty state when no flows exist: `No flows yet. A product pack's journeys and a project's paths appear here.`
- Never display invented analytics, counts, or percentages.

## One current step and nearest page

- `currentStep.ts` tracks one current step per flow: last chosen step, advancing when the phone moves along an outgoing edge, otherwise earliest step on that route.
- Decisions, events, and arrows resolve to the nearest page before them by walking incoming edges backwards.

## Project paths & authoring rules

- `projects/flows.ts` normalizes `flow.json` defensively (caps: 80 flows, 120 screens, 300 links) and converts paths into `JourneyScenario` for Ninode.
- Authored product flows must keep stable ids, reachable steps, valid endpoints, unique `(column, lane)` pairs, valid routes/sourceFeature/decisionIds (`npm run check:packs`), and explicit failure/pending/boundary/gap branches.

> **Core architecture.** This note describes how the platform works for every app, not one app or
> sample. Change it only when the owner re-architects it, and then update its rules and their
> reasons in the same change, so the next agent reads why, not only what.

## Recheck only when

The flow document layout, project path schema, current-step tracking rules, or what Master, an authored flow or an A/B flow means change.
