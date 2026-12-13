# How knowledge is kept (sharding)

The rule for every page under `.md/` and `docs/`. Code: `scripts/knowledge.mjs`, the index
`.md/README.md`, and the release's index `scripts/release/templates/knowledge.md`.

## Why shards

An agent reads before it works, and reading costs. So knowledge is cut into small pages, one per
part, and the index says which page is for which job. An agent reads the task, `AGENTS.md`, the
index, then **only the pages the task needs**. A page nobody needs to open for a task is not read.

## Where a fact goes

| Folder | Holds | Example |
| --- | --- | --- |
| `.md/platform/` | How the platform works inside: what happens, in what order, and who decides | How a page transition is chosen |
| `.md/os-patterns/` | How to build a screen part the OS shapes | Where a bottom bar sits above the home indicator |
| `.md/workbench/` | How the tool around the phone behaves, and the contracts it keeps | What the Journey pane shows |
| `.md/design-systems/<id>/`, or a profile's or sample's own `knowledge/design-system/` | One design system: where each value came from and why | A token taken from the team's file |
| `.md/products/<id>/`, or a profile's or sample's own `knowledge/app/` | One product: its features, decisions and sources | Why a flow has a step |
| `docs/` | Pages for people: architecture, extending, upgrading and update checks, releases, design intake, and the log of checks actually run (`validation/`, one file per month; how: `VALIDATION.md`) | |
| `.md/owner/`, `.md/project/` | Private to the owner and this build; never in a release | |

- **How it works** goes to `platform/`; **how to build with it** goes to `os-patterns/` or
  `workbench/`. One fact lives in one page; other pages link to it.
- **The samples are references.** Meridian and Farnest's own notes say what each sample shows and
  why it was built that way. A fact about the platform never lives in a sample's notes: an agent
  working on another product would not read them.

## The shape of a page

1. A title that names the part, and one line naming the code it describes.
2. Sections by the question a reader arrives with ("How a page change is animated"), not by file.
3. Plain statements of what is true now, with the file or name to look at. No history: what
   changed and when is in the validation log (`docs/validation/`) and in the commits.
   A page may carry a short "Why it is this way" section with the author's concerns behind a
   partition: that is intent a later reader needs, not history.
4. A rule the owner stated carries who and when: "(owner, 2026-12-10)".
5. `## Recheck only when`: what would make the page wrong, so nobody rereads it for nothing.
6. One or two screens long. When a page answers two different jobs, split it and index both.

A product or design-system page also keeps four kinds of statement apart: an observed source fact
(with where and when it was read), a local decision, an assumption or open question, and a check
actually performed. Never write a source fact or a passed check that did not happen.

## Keeping it true

- **Same change as the code.** A change to how something works changes its page in the same
  commit. A new page is added to `.md/README.md` and, if it ships, to the release's index.
- **The check reads the code.** `node scripts/knowledge.mjs --check` verifies product knowledge
  (catalogs, decisions, paths), that every page that ships is listed in both indexes, and
  **coverage**: every platform file, every workbench file, every member of the door a page uses
  and every member of the OS controller must be named in a page (`.md/platform/README.md`,
  `code-map.md`). `--coverage` prints only that list. So a new part fails the check until a page explains it; the list of what exists never depends on anyone's memory.
- Other lookups: `--brief <feature>` prints one feature's record, `--search <text>` finds features
  and decisions, `--decisions` and `--decision <id>` read a product's decisions.
- **Corrected by the owner:** fix the page that owns the topic first, then the code.

## Recheck only when

A knowledge folder is added or removed, the check changes what it reads, or what ships changes.
