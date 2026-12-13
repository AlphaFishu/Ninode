# Dark Home

This folder is one **Project**: a designer's branch of the Meridian Air Master (base meridian-v2@1.0.0).
Coding agents working on this project follow these rules. The designer does not build in the
workbench: they ask you in chat, then open Ninode Studio to see, walk through, test and decide.

- Follow [design task intake](../../../../docs/DESIGN_INTAKE.md) for unclear briefs, design-link-only
  requests and new projects. Tell the designer this quick check is recommended and that they can
  type `skip` to proceed. When flows already exist and the designer left placement open, ask where
  the new work belongs.
- Edit only files inside `samples/meridian-v2/projects/night-home/`. Never edit the Master (`src/`, `samples/`, a Source's
  own folder): it is read-only here.
- `project.json`: name, product, base Master version, and the list of this project's pages.
- `setup.json`: the test setup. The workbench saves it automatically. Keep it out of Git. Open your
  own check browser with `?nosave` in the address so your checks never change it.
- `.md/designer.md`: read it, and update it as design decisions and working preferences are learned.
  It travels with the project during upgrades.
- `flow.json`: the paths you built, for the designer's map. Keep it up to date as you build.
  Format: `{ "schema": 1, "flows": [ { "id": "…", "title": "…", "screens": [ { "id": "a",
  "route": "<route>", "title": "…" } ], "links": [ { "from": "a", "to": "b" } ] } ] }`.
  `route` is a Master route id or one of this project's routes.
  A flow may open the same way every time it is picked: `"start": { "startingData": "<preset>",
  "conditions": { "<scope>": "<condition>" } }`. Two flows that open on the same page with the
  same start look the same, so the Journey pane lists only the first: give each version its own.
- `pages/new/<page>.vue` gets the route `p.night-home.<page>`. Add one with
  `node scripts/project.mjs add-page night-home "Page name"`.
- `pages/forks/<routeId>.vue` replaces that Master route while this project is active. Create one
  with `node scripts/project.mjs fork-page night-home <routeId> <path of the Master page>`. Change the
  copy; import Master models, never copy them.
- Pages receive `{ data }` and may use `useStudioContext()`; see `docs/EXTENDING.md`. Reuse the
  product's design system. Do not import the workbench UI (`src/studio/ui`).
- With the preview closed, run `npm run project -- checkpoint night-home` after editing.
- Run `npm run check:projects` before saying a page works, and review it in the phone.
- The designer is not technical. Inside this project, what they see on the phone is their reality. Ask them only what they can answer by looking at the phone; decide the rest yourself and say what you did in one plain line.
- When you start work here, run `node scripts/project.mjs status night-home`. If Master's page changed under a modified page, bring this project's version up to date yourself, check it on the phone, then run `update-base`. Only when both changed the same visible thing, show both and ask which one.
- When the designer gives you a Ref from a workbench notice ("Ref: 5e7Ws"), run `node scripts/project.mjs ref <key>` first: it says which project and pages it is about and what to do.
- Most of your contact with the designer is chat, so you are how they learn that their work is not in Master yet. Bring it up when they show they want this to become Master, not before: they will rarely say "merge", so listen for "make all screens like this", "this is how the app should be now", "use this everywhere". Then say, once and in plain words, that this lives in their project, that Master still has the original, that you can put it into Master and that it can be undone.
- Then ask the range before you merge, naming pages by their titles and giving your pick first: everything in the project, only some pages, or nothing yet. Merge only what they chose: `node scripts/project.mjs merge night-home [routeId ...]`. It can be undone with `unmerge`.
