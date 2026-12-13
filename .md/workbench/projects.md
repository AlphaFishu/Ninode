# How a project is opened and saved

The mechanics behind a project (a designer's branch of a Master). What a project *is*:
[flow-maps.md](flow-maps.md). Where it lives on disk and what it may edit: `AGENTS.md`,
`docs/ARCHITECTURE.md`. Code: `src/studio/projects/` (`useProjects.ts`, `api.ts`, `setup.ts`,
`pages.ts`, `pageRoute.mjs`, `flows.ts`), `scripts/studio-projects-plugin.mjs`,
`scripts/project.mjs`, `scripts/project-utils.mjs`, `scripts/project-history.mjs`.

## The files of a project

`project.json` (name, product, base Master version, its pages), `flow.json` (its paths),
`setup.json` (the test setup: starting data, start page, data, conditions), `pages/new/<page>.vue`
and `pages/forks/<route>.vue`, `assets/`, `AGENTS.md`, `.md/designer.md`. Agents write the pages
and the flow; the workbench writes only `setup.json` and the name.

## Arriving at a place

`src/studio/projects/arrival.ts` (owner, 2026-12-12: "it shouldn't be fixed just for this case").
Opening a place from outside it is an arrival, and every way in lands the same: the start page's
View, the project menu (Master, a project, another app), the pane's project list, a project the
agent archived. The phone opens the app at that place's start from the top (the start page's View instead starts the project flow its picture shows, as picking it in the pane does, on its first screen with nothing behind it) (Master: its start
page, Home unless the Master setup names another; a project: its `setup.json` start page) and the
pane starts fresh there (its pick and open steps for that place are dropped). Another app remounts
the studio, so the arrival waits in `arrival.ts` until the new studio opens; a remembered last
project never overrides it. A refresh is not an arrival: it comes back to the page it was on.

In a project the pane picks the flow the arrival started, else the flow the phone's screen belongs to. View may also ask that first screen to open on one item (`arrivalFocus` in the studio context, read once by a screen that has items, then cleared).

The pane never keeps its own "Master or project": it reads it from the phone (whether it shows the
originals), so it can never mark Master while the phone shows the project's pages.

## Pages

- `pages.ts` finds every project page when the dev server builds (`import.meta.glob`, development
  only: a production build has no project pages). `pageRoute.mjs` names them: a new page is the
  route `p.<slug>.<page>`; a fork takes the Master route it replaces.
- A new page that is a variation of a tab's home screen (one project holding several designs of
  Explore, each its own flow) names that tab in `project.json`: `"tab": "explore"`. Once the
  project opens it is a top-level screen like the tab's own: its chrome, the tab bar, that tab lit
  (`registerProjectRoute`, `tab` on the route). The manifest's `title` is applied then too.
- New pages of **every** project are registered as routes at start, so an address that names one
  works. A fork replaces its Master page only while its project is open and the original is not
  being shown (`resolveOverride`).
- A page file changing reloads the phone as usual. A project's JSON or Markdown changing does
  **not**: the dev server sends `studio:project-changed` instead, and the workbench re-reads the
  project, so saving never resets the phone.

## Opening

The workbench talks to the dev server at `/__studio/projects` (`api.ts`; local requests only, see
[security.md](security.md)). `useProjects.ts`:

1. Lists the projects of the product in front (`projectList`): for each, whether it is a sample's
   example (`example`), the pages it changed or made (`changes`) and what it put into Master
   (`merged`). The project menu turns this into one line per project (`changes.ts`).
2. `switchProject(slug)` fetches the project, sets `projectId` and `projectName`, applies its
   `setup.json` to the phone (starting data, start page, data, conditions) and goes to its start
   page. Opened from the address after a refresh, it stays on the page the phone was on.
3. `switchProject(null)` goes back to Master and applies Master's own setup, which is kept in the
   browser (the "sandbox"), not in a file.
4. The address carries `?project=<slug>` ([shell.md](shell.md), "A refresh keeps the place").

## Saving

- Any change to the test setup is saved by itself half a second later: to `setup.json` when a
  project is open, to the browser for Master. Applying a setup never triggers a save of itself.
- Every save carries the revision it started from. If the folder's `setup.json` is newer (an agent
  or another tab changed it), the server refuses it and nothing is written. The test setup is what
  the person is looking at, not design work, so nobody is asked: the tab in use takes the folder's
  latest revision and saves its own setup again, once, and the phone does not change
  (`saveSetupQuietly` in `setup.ts`).
- Only a real failure is shown (the retry is refused again, the file cannot be read, the server is
  gone): one notice line, "Couldn't save your test setup. Refresh to carry on.", with Refresh.
- A browser opened with `?nosave` in the address never writes a setup (`setup.json` or the Master
  sandbox). Agents open their check browser this way.
- A project keeps its own local history of design files (`project-history.mjs`); an example
  project inside a sample does not, the studio's repository is its history.
- `drift` reports a fork whose Master page changed after it was forked, and `driftRef` the key of
  the Journey pane's warning about it (computed by the server; null when nothing drifted).

## Rename, duplicate, archive, bring back (owner, 2026-12-11)

Commands in `scripts/project.mjs`, run by an agent when the designer asks (typed, or pasted from
the project menu). Each takes the project's name or its id; nothing is ever deleted.

- `rename <project> "Name"`: changes the name only. The id (the folder) stays, so page IDs and
  links to the project stay valid. Refuses a sample's example and a name another project of the
  same Source already has.
- `duplicate <project> ["Name"]`: a copy to try another direction, in the designer's own
  `projects/` folder of the same product: `workspace/profiles/<profile>/projects/<new id>/`, or
  `workspace/author-samples/<sample>/projects/<new id>/` for a sample (its example included). The copy gets
  its own id, its own pages' routes (`p.<id>.<page>`), its own history, and `copiedFrom`; what
  the original put into Master stays the original's.
- `archive <project>`: moves the whole folder to the `archived/` folder beside its `projects/` and stamps
  `archivedAt`. It leaves the list; the project menu shows it under Archived. Refuses a sample's
  example. A studio that had it open goes back to Master.
- `restore <project>`: brings an archived project back where it was, as it was.
- Moving or copying a folder points its pages' imports of Master and the design system again from
  the new place (`rewriteImportsForMove`). `list` prints the archived ones after the others.
- The studio hears of a project appearing or going through the dev server's watcher
  (`studio:project-changed`), so its menu changes without a reload.

## Where a project stands, and merging it into Master

Commands in `scripts/project.mjs`, run by an agent; when to use them with a designer:
[working-with-a-designer.md](working-with-a-designer.md).

- `status <slug>`: each page of the project in a line: `modified` with whether Master's page is
  the same as when the project started, changed since, or gone; or `new`. The workbench shows the
  same thing: a tag in the breadcrumb of every page the project touched (`Modified`, `Custom design`) and a warning in the
  Journey pane's Project section when Master changed under a modified page.
- `ref <key>`: looks up the key a workbench notice ends with ("Ref: 5e7Ws"; 5 letters and digits,
  the same for the same problem, `noticeRef`). Goes through every project and prints the project,
  each page concerned with Master's file and the project's file, what it means and what to do;
  "No open notice has this ref" (exit 1) once it is resolved. `status` prints the same `Ref:` line.
- `update-base <slug> <routeId>`: after an agent has carried Master's change into the project's
  version of a page, records that the page is up to date again.
- `merge <slug> [routeId ...]`: writes the project's modified pages into Master: all of them, or
  only the ones named. It checks everything first and writes nothing unless all of it can be
  written: it stops, naming the pages, when Master's page changed after the project started (bring
  it up to date, `update-base`, merge again); a whole-project merge also stops when the project
  has a page Master does not have yet (place it in the product first). The merged pages leave the
  project, which is kept and records the merge.
- `unmerge <slug>`: undoes the project's latest merge: Master's pages are exactly what they were
  and the project has its changes again. It stops if Master's page changed after the merge.
- A merge keeps what it replaced inside the project (`merged/<id>/`, as `.vue.txt` copies so no
  check or page lookup reads them) until it is undone. Master's version number is not changed by a
  merge: that stays the owner's decision.

## Where the platform and the workbench meet

The engine knows nothing about project files. The workbench hands it what it needs once, through
`setProjectHooks` (`useProjects.ts` calls it; `usePrototypeStudio.ts` keeps the hooks):

| Hook | The engine uses it to |
| --- | --- |
| `switchProject` | Open or leave a project when anything calls `studio.switchProject(slug)` |
| `saveProject` | Save now when anything calls `studio.saveProject()`; with no hook it answers false |
| `resolveOverride` | Ask, for the page in front, whether the open project has a fork of it. The fork is shown unless `originalOnly` is true |
| `registerProjectRoute` | Add a project's own page to the routes |
| `onDataChanged` | Be told that data changed, which is what schedules the autosave |

`originalOnly` is the one flag that says "show Master's pages, not the project's". The Journey
pane sets it (Master picked); nothing else should. Show original does not: it puts Master's phone
beside the project's (`comparing`).

## Recheck only when

A project file is added, how a page is found or replaced changes, the setup save rule changes, or what `merge` writes and when it stops changes.
