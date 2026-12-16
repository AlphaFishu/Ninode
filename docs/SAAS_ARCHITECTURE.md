# Workbench architecture (SaaS shell)

## Vocabulary

Product profile (on disk a Source), Design system (DS), Master, Project, Flow/path, Step, Starting data, Profile, Conditions, Trigger, Test, Setup, Workbench/Studio, Kernel, Playground, Prod, Shard. One meaning per word across code, UI, and notes. Master, authored flow, Project and A/B are defined in `.md/workbench/flow-maps.md` ("What is what"): Master is the product itself with its own derived map and is never written to; a redesign, an A/B design, a new page or a new path is made in a Project.

## Status of workbench areas

| Area | Status | Notes |
| --- | --- | --- |
| Top bar (product profile, project, responsive title/version, `⌘K`, views) | Built | Dynamic width measurement hides version first, then title. The project menu copies prompts for the agent (New, Rename, Duplicate, Archive); it never acts itself. |
| Edge rails & Build layout (Map, Stage, transparent Test, Settings drawer) | Built | Collapsed 40 px rails; `<640 px` compact tabs; focus restoration. |
| Map panel (Master then Project, `MetroMini`, Overview chart) | Built | Remembers open slot per project; Master's map is derived from the overview and the authored flows (`flows/appMap.ts`) and follows navigation. |
| Test panel (`1 Journey`, `2 State`, `3 Data` + availability dots) | Built | Splits passive `Event conditions` from live `World & context`, supports multiple trigger groups, `appTriggers`, `system-sheet` popups, and `studio.waitFor` completion watching in `1 Journey`; user-tapped `Sheet previews` in `2 State`; Data modules in `3 Data`. |
| Settings drawer (`Preset · Account · Data` + frozen header) | Built | Protected built-in presets; custom Profile save & Save as new. |
| Flows view (Ninode layout, FlowChart highlight, floating details) | Built | Scroll-first, pinned domain bar & legend, Actual Size / Overview. |
| Design System view (scroll-first catalog, lazy shards, concept search) | Built | Five fixed groups; App vs OS separation; CatalogPreview scaling. |
| Projects CLI, isolated local Git history, dev save helper & security | Built | Revision-locked atomic saves, 403 private boundary. A locked write answers 409; test setup retries quietly and the designer never sees a conflict window (removed 2026-12-10, commit 0582cad). Agent check browsers use `?nosave`. |
| Workspace-document failure recovery (`WorkspaceDocument`) | Built | 20 s timeout, fresh dev URL / build recovery entry, phone untouched. |
| Master-changed notice (fork drift) | Built | When Master changed under a modified page after the project started, the Project section warns, naming the pages and ending in a Ref key (`node scripts/project.mjs ref <key>`); commits 0fcee33, 52e435d (2026-12-10). |
| Show original (compare) | Built | Master's phone beside the project's inside a read-only sandbox (no data/OS mutations), following scroll/keyboard/conditions and pausing cleanly on OS surfaces, kept as `compare=1`. It stays on across the project's pages (owner, 2026-12-15): Master's phone dims with "No difference" on an unchanged page and shows "No Original Reference" on a page only the project has; picking Master turns it off with a toast. |
| Start page (`?view=start`) | Built | Where first runs land and "+ Create new product profile" leads; sells the locked master and copies; Copy prompt; the samples' View opens their example project. `.md/workbench/start-page.md`. |
| Guided tour (Product Walkthrough, Ninode Guide) | Built | First run until finished or skipped; on Next the Ninode Guide cursor clicks or drags for the user, picking targets by rule. `.md/workbench/tour.md`. |
| Bring your app in (import) | Built (as a guide) | The agent follows `.md/workbench/importing-an-app.md` round by round; a suggested route, not a fixed procedure. |
| Developer hand-off | Built | `npm run handoff`; the agent asks the scope (page, flow, project). `.md/workbench/handoff.md`. |
| Simulated OS and phones | Built | Real iPhone, Pixel and Galaxy models measured from the iOS 26.3 simulator and Android 16 emulator; OS design system (iOS left, Android right); permissions with a happy-case default; app languages and text sizes. `src/platform/`, `.md/platform/device.md`. |
| One arrival rule | Built | Every way into a Master or project page (`src/platform/app/arrival.ts`, `src/studio/projects/arrival.ts`); pages declare `needs` and `arrive`. |
| Conformance & optional responsive check | Built | `npm run check:conformance` (layers, UI boundaries across Master + project pages with non-blocking exploration colour warnings on project branches, packs, TypeScript, knowledge) and optional headless Chrome `npm run check:responsive` (driving real OS/device/text-size/dark-mode/language controls). |
| Project root-screen entries via `setup.json` `entries[]` | Planned | Not built; Master `entrySlots` contract is ready. |
| Skipped Master steps via `redirects` map | Planned | Not built; would apply in `navigate()` and `returnToRoute()`. |
| Labels on links in agent-recorded `flow.json` paths | Planned | Not built; `flow.json` links currently hold `{ from, to }` only. |

## Hosted multi-user considerations (out of scope)

A hosted version would require identity/access control, server-side project storage preserving the `baseRev`/409 conflict contract, shared version history replacing per-project local Git, tenant isolation for packs/DS/knowledge, server-side JSON validation, and asset redistribution review.
