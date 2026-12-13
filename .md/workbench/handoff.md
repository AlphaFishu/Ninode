# Developer hand-off

"Prepare the developer hand-off for <project>; I'm on the page …" gives a developer what to build
without anyone reading the project (owner, 2026-12-11, release feature 6). The line only says where
the designer is: the agent's reply asks what it should cover, from the real choices (this page,
each flow with its pages in order, the whole project), and the designer answers in chat. It is a written page, made from facts the studio
already holds: nothing extra runs in the studio, and it cannot break when the design moves on;
make a new one instead.

## Facts first

    npm run handoff -- <source> <route or page ID> [--project <slug>] --scopes   the choices to ask
    npm run handoff -- <source> <route or page ID> [--project <slug>]            one page
    npm run handoff -- <source> --flow <flow id> [--project <slug>]               a flow
    npm run handoff -- <source> --all --project <slug>                            the whole project

`scripts/handoff.mjs` reads the page and prints, as Markdown: its file, the parts it is built from
(design system, the app's own, platform), every design value it uses with its value (and its dark
value where the design system has one), its page states, conditions and outside events, the data
fields it reads with an example from the starting data, where it leads (from the flows and the
page's code), and in a project what differs from Master. It reads only. Never write a value,
state or field into the hand-off that the facts or the files do not show; where something is not
decided, say so under "Not decided".

`--scopes` lists the page, the flows it is in (the project's own first, from `flow.json`, then the
app's), the project's other flows, and the whole project (pages redesigned and new). A flow comes
page by page in order, with how it opens and its links; in a project, a page the project does not
change gets one line ("no work here") so the flow reads whole. The whole project lists its flows
first, then each page it changes or adds. Write one hand-off with a section per page; the order
below applies to each page, with "What it is" and the flow map once at the top.

## Writing it

For a developer who has never seen the studio. Plain words, their terms (screen, component, state,
API field), no studio words (Master, project, Source, page ID) except once, under "Where this comes
from". In this order:

1. **What it is**: two or three sentences: what the screen is for, where it sits in the app, how a
   person gets there.
2. **Pictures**: the screen in its main state, and each state that looks different. Take them at
   full phone size from your own check browser (`?nosave=1`).
3. **Build it from**: a table of parts: name, from the design system or new for this screen, what
   it does here. Name new parts plainly; they are the developer's work.
4. **Design values**: the values that shape the screen, grouped (colour, type, spacing, corners,
   shadow, motion), each as the design system's name and its value. The full list goes last as
   an appendix.
5. **States**: each state, when it shows and what it shows (loading, empty, offline, errors…).
6. **Conditions and events**: what changes how the screen behaves, and what happens on each.
7. **Data**: the fields it reads, their kind and limits, and an example as JSON from the facts.
8. **Where it leads**: each action and where it goes.
9. **What changed** (a project only): what differs from the current app, in plain words, from
   reading both files; the parts and values it adds.
10. **Not decided**: what the design does not answer yet.
11. **Where this comes from**: source, project, page ID, and the link that opens the page (in a
    project, the comparison: `?product=<id>&project=<slug>&compare=1#/<route>`).

Save it as `<home>/handoffs/<master or project slug>/<route, flow id or "project">.md`, where `<home>` is
`workspace/profiles/<profile>` or, for one of the author's samples, `workspace/author-samples/<sample>`
(the designer's own folder, never shipped), with its pictures beside it, and tell the designer where it is in one line.

## Recheck only when

The facts the tool reads change (parts, design values, page states, conditions, data fields,
flows), or the order of the hand-off changes.
