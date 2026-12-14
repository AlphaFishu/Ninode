# Guided tour ("Product Walkthrough")

`src/studio/tour/tour.ts` (steps and state), `src/studio/tour/TourOverlay.vue` (the overlay),
`src/studio/tour/tour.css`. Part of the workbench shell ([shell.md](shell.md)); owner, 2026-12-12,
after SaaS product tours.

## What it looks like

- The studio darkens, a rounded hole is cut around one thing, and a dark box beside it says what it
  is, headed "Product Walkthrough" with the step count and a progress line, Previous, Next and a
  close (Skip).
- The tour lives at the end of the page (above the studio's menus) and dims with a full-screen layer
  that has the spot cut out as a rounded hole.

## When it runs

- Someone new (first run) lands on the start page with its first step ("Welcome, this is your quick
  tour"), and it carries on when they open either of the author's samples. An address that asks for
  a page skips the landing, and the tour starts at their first View (`src/studio/workspace.ts`).
- It stays their first run until they finish or skip it once, however often they reload (owner,
  2026-12-12); OK on Skip, or Got it at the end, stores `tour` as done.
- A round outlined Tutorial button on the start page's finished-apps tile (green on hover) starts it
  any time.
- Typing "Start Ninode Tutorial" to the agent while the studio runs makes it run `npm run tour`
  (`scripts/tour.mjs`), which asks the dev server (`/__studio/tour`,
  `scripts/studio-projects-plugin.mjs`) to tell every open studio tab to start the tour again from
  the start page.
- Whenever it starts, the Console is switched on, its tab reset to Journey whatever was left open,
  and Show original turned off (owner, 2026-12-12 and 2026-12-13: friends landed on the Data tab
  they did not know), and the Journey / State / Data step switches the Console on again if they
  turned it off (`setUpStudioForTour` in `StudioShell.vue`).
- The studio steps always show a sample's project branch (owner, 2026-12-12: "i told you to select
  the project branch already"): as the phone step and the variants step open, with no project open
  (Master, or a product of the designer's own) the tour opens the project the sample's View opens,
  with its flow, however the designer got there (`openSampleProjectForTour` in `StudioShell.vue`;
  where each View lands is `src/studio/start/sampleLandings.ts`).

## Steps

Eleven steps (`id` in `tour.ts`): open a sample (`open-sample`), the phone, the project's variants
(its flow cards), the master's arrow (`master-map`), the map, Journey / State / Data (`logic`), Clear
cache, Build / Flows / Design System (`views`), the Project menu, then "+ Create new product profile"
in the profiles (opened for them, `create`) back to the start page, where the Copy prompt tile is
lit as how to get started (`prompt`), then a closing window: "You can always start from here" and
how to get the tour again.

## Clicks

- Whatever is lit is live: a click on it does its real job and moves the tour on, like Next (Clear
  cache only moves on, no window). Only a click on something that does a job counts (a button, a
  tab, a switch, a link): empty space in a lit panel does nothing (owner, 2026-12-12, the map and
  Journey panels). The phone is the one exception: any tap on it moves on, as tapping it is trying
  it (`anyClick`).
- Parts in a spot that belong to a later step are blocked: on the variants step a click on a card's
  arrow shakes the box and a red note hanging 8 px under the box, as wide as it, says the arrows come
  next (above the box when there is no room; owner, 2026-12-12: "this box should be red and below
  this box for readable"). On the map step the map's header (the part picker and Overview) is
  blocked the same way: "Pick a page in the map below." (owner, 2026-12-12).
- Previous goes back a step (not past the first studio step) and puts back what the step opened;
  steps that need Build switch back to it.
- Skip asks first, calmly, and says how to get it again; OK ends it for good.
- Steps point at the studio's own parts (a `data-tour` mark or a stable label), never at a product's
  pages; a spot the window does not have is passed after a few seconds.

## The Ninode Guide (Next clicks for you)

Most people press Next instead of clicking the screen (owner, 2026-12-13, from testing with users;
he had asked for it on 2026-12-12: "I want user to click a place or next which system will click
for you"). So on Next, a guide does the step's action for them:

- A green cursor (`--tour-guide`, #1fbf55) in the style of a multiplayer cursor, with a "Ninode
  Guide" name tag, flies in from the middle of the cutout's right edge, clicks the step's spot and
  leaves a green ripple; the tour moves on after the step's `linger`.
- Each step says what the guide does: `click` (a fixed selector), `pick(ctx)` (chosen by rule), or
  `moves(ctx)` (a list of clicks and drags). Targets are chosen by rule so the next step always has
  something to try: on the map, the first page that is not the current one and has Journey events
  (`ctx.pageHasJourney`, `src/studio/scenarios/registry.ts`); on the variants, a card not already
  selected whose page has events; on the Console, a Journey control.
- On the phone step the guide drags like a finger (real pointer events, so Meridian's page scrolls
  and Farnest's photo feed swipes to the next stay), then taps the Trips tab.
- It never copies a prompt: the last step only lights Copy prompt. Copying a prompt into an agent's
  chat is always the user's own act (owner, 2026-12-13: "i dont want to do prompt injection without
  user action").

## Words

Short, plain, spoken to a person. The title says where you are or what this is ("This is a map of
every page"); the body says what to click and what you get ("Click any page and the phone jumps
straight there.").
