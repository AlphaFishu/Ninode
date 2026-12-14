# Knowledge index

Read the current task, then `AGENTS.md`, then this index, then only the shards the task needs.

## How the platform works
- [platform/README.md](platform/README.md) — The four platform folders, and everything a page can read or call, by group, with the page that explains each.
- [platform/motion.md](platform/motion.md) — How a page change, a sheet, the keyboard and a toast are animated, who decides, and what a design system may set.
- [platform/os-system.md](platform/os-system.md) — The OS around the app: home, Settings, app switcher, permissions on iOS and Android, offline, notifications, what a refresh keeps.
- [platform/navigation.md](platform/navigation.md) — Which pages exist, every way of moving, the address, checkpoints and scroll memory.
- [platform/actions-and-data.md](platform/actions-and-data.md) — The one data object, an action that waits (`runOperation`), what cancels work, language, and what is stored where.
- [platform/device.md](platform/device.md) — The phone itself: frames, size on screen, text size, the mouse as a finger, fields and the keyboard.
- [platform/product-pack.md](platform/product-pack.md) — How a product plugs in: every part of the pack, what the platform does with it, and what a page receives.
- [platform/design-system-adapter.md](platform/design-system-adapter.md) — How a design system plugs in: the adapter field by field, the parts the platform mounts, and how `foundations.json` becomes CSS.
- [platform/conditions-and-presentation.md](platform/conditions-and-presentation.md) — Where a test choice is kept, what a page state does to the page, popups a page reports, and the two toasts.
- [platform/os-screens.md](platform/os-screens.md) — The inside of the OS screens: status bar, home, the home bar's gestures, Settings screen by screen, app switcher, permission dialog, keyboard layouts.
- [platform/cross-feature-invariants.md](platform/cross-feature-invariants.md) — Cross-feature "When X meets Y" rules across OS lifecycle (iOS/Android), offline gating, force-quit, branch RAM bounds, resets, Compare sandboxing, and async triggers.

## OS patterns
- [os-patterns/README.md](os-patterns/README.md) — Behaviour the OS owns and the platform provides: read the pattern's shard before building it.
- [os-patterns/screen.md](os-patterns/screen.md) — Safe areas, a page fills the screen, the phone never scrolls, no seams, the mouse drags like a finger.
- [os-patterns/navigation.md](os-patterns/navigation.md) — Push and back, top bar, tab bar on root screens only, page titles from data.
- [os-patterns/bottom-bar.md](os-patterns/bottom-bar.md) — Composer, reserve bar or primary action pinned at the bottom with `AppBottomBar`.
- [os-patterns/keyboard.md](os-patterns/keyboard.md) — iOS and Android keyboards, return key per field, what taps do.
- [os-patterns/chat.md](os-patterns/chat.md) — Chat thread: pushed, bottom-anchored, pinned composer, keyboard stays after send.
- [os-patterns/sheet.md](os-patterns/sheet.md) — Platform sheet (`AppSheet`): detents, drag, dismiss, pinned footer, iOS and Android shape.
- [os-patterns/in-app-browser.md](os-patterns/in-app-browser.md) — Web page opened in the app; not built yet.
- [os-patterns/feedback.md](os-patterns/feedback.md) — Loading (full screen, skeleton, said in steps), toast, and the countdown on what leaves by itself.

## Workbench contracts
- [workbench/shell.md](workbench/shell.md) — Zones, top bar, edge rails, Map panel, phone tools, Test panel, Settings drawer, and navigation map.
- [workbench/start-page.md](workbench/start-page.md) — The start page: where someone new lands, its bento tiles, how it scales, and where each sample's View lands.
- [workbench/tour.md](workbench/tour.md) — The guided tour (Product Walkthrough): when it runs, its ten steps, what a click does, and its words.
- [workbench/flow-chart.md](workbench/flow-chart.md) — Ninode flowchart card, arrow, grouping, and highlight rules.
- [workbench/flow-maps.md](workbench/flow-maps.md) — What Master, an authored flow, a Project and A/B are; Journey pane steps, Flows view, single current step tracking, and authoring rules.
- [workbench/journey-state-data.md](workbench/journey-state-data.md) — Independent JOURNEY, STATE, and DATA dimensions and ScenePlan rules.
- [workbench/profiles-and-resets.md](workbench/profiles-and-resets.md) — In-place edits, Profile library, Refresh, Run from start, Previous step, and Clear cache scopes.
- [workbench/page-references.md](workbench/page-references.md) — Page references: source, project, page (`SSSS-JJJJJJ-PPPP-CCCCCC`), permanent page ids and the case codec.
- [workbench/security.md](workbench/security.md) — Local preview trust boundaries, simulation limits, release/upgrade safety, and source rules.
- [workbench/catalog.md](workbench/catalog.md) — Scroll-first Design System view, approach loading, search, preview scaling, and five fixed groups.
- [workbench/design-contract.md](workbench/design-contract.md) — Single authoritative rulebook for design systems: contract slots, platform vs DS ownership, isolation, catalog search, onboarding, and checklist.
- [workbench/design-system-guide.md](workbench/design-system-guide.md) — Where a design system record is stored, how tokens are named, how an entry in the Design System tab is written.
- [workbench/design-system-import.md](workbench/design-system-import.md) — Bringing tokens in from Figma or another design system: where each goes and how to label it.
- [workbench/design-system-old-names.md](workbench/design-system-old-names.md) — Names used before 2026-12-10, for older records only.
- [workbench/knowledge.md](workbench/knowledge.md) — How knowledge is sharded: where a fact goes, the shape of a page, and the check that reads the code.
- [workbench/code-map.md](workbench/code-map.md) — Where the workbench's code is: each part of the window, its files, and the page that says how it behaves.
- [workbench/projects.md](workbench/projects.md) — How a project is opened and saved: its files, how its pages are found, the address, autosave and conflicts.
- [workbench/working-with-a-designer.md](workbench/working-with-a-designer.md) — How an agent behaves with a non-technical designer: what to ask and what to decide, the words to use, and when and how to bring up merging into Master.
- [workbench/product-onboarding.md](workbench/product-onboarding.md) — The checklist for building a product's Master: inventory, rules, domains, flows, page references, checks.
- [workbench/importing-an-app.md](workbench/importing-an-app.md) — How an agent brings a designer's own app in as a Source: the rounds, what to do with screenshots, Figma, a website or a repository, and what is guessed.
- [workbench/handoff.md](workbench/handoff.md) — The developer hand-off: the facts tool (`npm run handoff`), what the page says and in what order, where it is saved.
- [workbench/ui-library.md](workbench/ui-library.md) — The workbench's own UI library: how it is kept apart from the phone, its style layers, and which part to use for what.

## Design systems
- [design-systems/README.md](design-systems/README.md) — How design-system knowledge shards are organized.

## Products
- [products/README.md](products/README.md) — How product knowledge shards, catalogs, and decisions are organized.
