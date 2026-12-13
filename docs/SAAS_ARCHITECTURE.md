# Workbench architecture (SaaS shell)

## Vocabulary

Product, Design system (DS), Master, Project, Flow/path, Step, Starting data, Profile, Conditions, Trigger, Test, Setup, Workbench/Studio, Kernel, Playground, Prod, Shard. One meaning per word across code, UI, and notes. Master, authored flow, Project and A/B are defined in `.md/workbench/flow-maps.md` ("What is what"): Master is the product itself with its own derived map and is never written to; a redesign, an A/B design, a new page or a new path is made in a Project.

## Status of workbench areas

| Area | Status | Notes |
| --- | --- | --- |
| Top bar (product, project, responsive title/version, `⌘K`, views) | Built | Dynamic width measurement hides version first, then title. |
| Edge rails & Build layout (Map, Stage, transparent Test, Settings drawer) | Built | Collapsed 40 px rails; `<640 px` compact tabs; focus restoration. |
| Map panel (Master then Project, `MetroMini`, Overview chart) | Built | Remembers open slot per project; Master's map is derived from the overview and the authored flows (`flows/appMap.ts`) and follows navigation. |
| Test panel (`1 Journey`, `2 State`, `3 Data` + availability dots) | Built | Raised Run triggers with dashed connectors; radio outcomes; Data modules. |
| Settings drawer (`Preset · Account · Data` + frozen header) | Built | Protected built-in presets; custom Profile save & Save as new. |
| Flows view (Ninode layout, FlowChart highlight, floating details) | Built | Scroll-first, pinned domain bar & legend, Actual Size / Overview. |
| Design System view (scroll-first catalog, lazy shards, concept search) | Built | Five fixed groups; App vs OS separation; CatalogPreview scaling. |
| Projects CLI, isolated local Git history, dev save helper & security | Built | Revision-locked atomic saves, 409 conflict dialog, 403 private boundary. |
| Workspace-document failure recovery (`WorkspaceDocument`) | Built | 20 s timeout, fresh dev URL / build recovery entry, phone untouched. |
| Fork drift banner in workbench UI | Planned | Helper already computes and returns `drift`; banner UI not yet added. |
| Project root-screen entries via `setup.json` `entries[]` | Planned | Not built; Master `entrySlots` contract is ready. |
| Skipped Master steps via `redirects` map | Planned | Not built; would apply in `navigate()` and `returnToRoute()`. |
| Labels on links in agent-recorded `flow.json` paths | Planned | Not built; `flow.json` links currently hold `{ from, to }` only. |

## Hosted multi-user considerations (out of scope)

A hosted version would require identity/access control, server-side project storage preserving the `baseRev`/409 conflict contract, shared version history replacing per-project local Git, tenant isolation for packs/DS/knowledge, server-side JSON validation, and asset redistribution review.
