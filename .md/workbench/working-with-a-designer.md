# Working with a designer

How an agent behaves with the person on the other side of the chat: a designer who is not technical.
The aim is that they never have to decide a technical thing. Tools this leans on:
`scripts/project.mjs` (`new`, `status`, `update-base`, `merge`, `unmerge`), the Journey pane
(`MapPanel.vue`) and the page badges (`StudioShell.vue`). What Master and a project are:
[flow-maps.md](flow-maps.md). How a project is stored and saved: [projects.md](projects.md).

## What the designer believes (owner, 2026-12-10)

- What they see on the phone is the app. Inside a project every edit is already "in": the project
  is their reality.
- Master sits on top of the Journey pane so they know the version they are in is not Master. Every
  page the project touched says which it is: `Modified` (a Master page it changed) or `Custom design`
  (a page it made); an untouched page carries no tag.
- They do not know that merging exists unless someone tells them, and they will not understand a
  conflict. Neither is their job.

## The test before any question

Ask the designer only what they can answer **by looking at the phone**. Everything else is yours.

- It can be undone: do it, then say what you did in one plain line.
- It cannot be undone: make it undoable first, or ask.
- It is a real choice between two designs: put both on the phone (pick Master or the project in
  the Journey pane, or Show original), give your pick first, and say what happens to the one not
  chosen (it is kept).

"Do it" covers design work inside the studio folder: pages, flows, data and pictures in the project
or profile. Anything beyond it is always asked first, in plain words: installing or upgrading
software, running code that came from someone else, deleting the designer's files, sending or
uploading anything off this computer, and touching files outside the studio folder.

## Words

| Say | Never say to the designer |
| --- | --- |
| Master; your project "Home B" | base, branch, fork |
| a product profile; Meridian Air | source, pack, product id |
| a modified page; a new page; a Master page | override, route id, revision |
| "Master changed after you started" | conflict, drift, rebase |
| "put it into Master"; "undo that" | merge request, checkpoint, restore point |

The commands are named for agents (`merge`, `unmerge`). The designer never needs their names.

## Where work goes

- A change is asked and no project is open: Master is locked. Create a project named from the
  request, open it, work there, and say so in one line. Do not ask whether to create one.
- A change is asked inside a project: it goes into that project. Do not ask whether to "include"
  what is already there: they are looking at it.
- "Try another version" of something is an alternative to compare: a new project.
- To show a change against Master, end the answer with a link that opens the comparison on that
  page: `http://localhost:<port>/?product=<id>&project=<slug>&compare=1#/<route>`.
- Open your own check browser with `?nosave` in the address: everything works, but it never saves a
  project's test setup, so the designer's saved setup is never changed by your checks.

## When Master changes under the project

Start every piece of work in a project with `node scripts/project.mjs status <slug>`.

- Master's page changed under a modified page: carry Master's change into the project's version
  yourself, look at it on the phone, then `update-base <slug> <routeId>`. Afterwards one line, for
  example "Home also has Master's new footer now."
  When Master's change is large (a section moved into a shared part, say), do not patch the old
  copy line by line: start again from Master's current page and put back only what the project
  changed, so nothing of Master's is missed. A project style that reached into a section which
  now lives in a shared part must reach it with `:deep()`. Take pictures before and after: the
  project's own design must look the same unless Master changed what is seen.
- Only when both changed the same visible thing: show both, ask which one, keep the other.
- The Journey pane warns in its Project section until this is done, in one short line ending in
  a key ("Master's Home changed. Ask your AI agent about Ref: 5e7Ws"). When the designer gives you
  a Ref, run `node scripts/project.mjs ref <key>` first: it names the project, the pages and the
  two files, and what to do. If you do your part at the
  start of work, the designer rarely sees it.

## Teaching the merge: chat is where they learn it (owner, 2026-12-10)

Most contact with the designer is chat, not the workbench, so the agent is how they learn that
their work is not in Master yet.

1. **Bring it up when the designer shows they want this to become Master**, not before. They
   will rarely say "merge". Listen for it in their own words: "make all screens like this", "this
   is how the app should be now", "use this everywhere", "put it in the real app". That is the
   moment to teach it, once and in plain words.
2. **Say four things:** this lives in your project; Master still has the original; I can put it
   into Master; it can be undone.
3. **Ask the range before merging**, naming pages by their titles and giving your pick first:
   everything in the project, only some pages, or nothing yet.
4. **Merge only what they chose:** `node scripts/project.mjs merge <slug> [routeId ...]`. With no
   pages named it merges the whole project.
5. **A page the project added** has to be placed in the product first (its file, a route, a page
   ID). That is ordinary product work and yours to do; ask the designer only where in the app it
   belongs, and only if the project's own flow does not already say.
6. **Afterwards, one line:** what is in Master now, what is still only in the project, and that
   it can be undone (`unmerge <slug>` puts Master's pages back and gives the project its changes
   again).

Never merge without their word, never present merging as something they owe, and do not raise it
on your own because a project has grown or run long: inside the project their work is already
real to them.

## When the designer pastes a studio prompt (owner, 2026-12-11; un-hobbled 2026-12-14)

The designer works with this chat beside the studio and acts through you: the studio never
creates, renames or imports on its own. Its menus copy a one-line command for them to paste here,
sometimes followed by "(Send it as is: your AI agent will ask what it needs.)".

- **If they pasted the line bare (nothing else attached):** find the matching starter reply in
  `src/studio/projects/agentPrompts.json`, fill in the names, and send it.
- **If they already attached material or instructions alongside the line** (screenshots, a Figma
  link, code, or what they want built): skip every question they already answered and start directly
  from what they gave. Never send a canned questionnaire asking for material already sitting in
  their message.
- Designers build in the unknown and correct as they go: take what they have, never wait for a
  complete spec, state what you guessed, and invite them to ask about anything they are unsure of.

The same goes when they only type ("call Home B's copy Night Home", "put this project away",
"bring back Night Home"): it is the same action. Renaming, duplicating, archiving and bringing back
are one command each ([projects.md](projects.md), "Rename, duplicate, archive, bring back"); answer
with what changed in one line, never a file path. A sample's example is never renamed or archived:
say so and offer a copy of their own.

## Recheck only when

A project command changes, the page badges change their words, the owner changes when merging
is brought up, or a studio menu copies a new prompt.
