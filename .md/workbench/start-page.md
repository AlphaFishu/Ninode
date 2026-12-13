# Start page

`?view=start`: `src/studio/start/StartPage.vue`, styled by `start-page.css` and `start-bento.css`;
the sample phone body is `StartPhone.vue`. Part of the workbench shell ([shell.md](shell.md)).

## What it is for

- Where "+ Create new product profile" leads, and where someone new lands (owner, 2026-12-12: "this
  page should be landing page when anyone new run product for the first time"). Until they finish or
  skip the tour once, an address that asks for nothing opens here with the tour's first step,
  however often they reload (owner, 2026-12-12: "until user finish tutorial or click skip once, that
  count as done first time"; `src/studio/workspace.ts`, the tour in [tour.md](tour.md)).
- It is a new, empty product profile under Build: the top bar shows Build only and no side rails;
  the project menu reads "New product profile · Empty", and any pick in it leaves the page for Build
  (`src/studio/components/TopBar.vue`, `src/studio/components/ProjectSwitcher.vue`). Leaving it adds
  a history step, so browser Back returns to it (`src/studio/workspace.ts`).
- The page does no work itself: it copies the prompt and opens a sample.
- Every line sells the studio's real pitch: your real app comes in as a master copy nobody edits,
  ideas go on copies of it, you tap through and decide; never a screenshot-to-app generator.

## Layout

- A showroom presented like a product page: one bento window with nothing to scroll.
- It keeps its bento down to 600 px wide (owner, 2026-12-12): under 1000 px it is laid out on a
  1000 px stage (600 to 800 px high) and scaled down as one picture, text included. Below 600 px the
  tiles stack in two columns and the page scrolls (`start-bento.css`, `max-width: 599px`).
- The owner picked it from twenty-one curated designs on 2026-12-12 (J1.33; the others are gone, and
  so is the design bar).
- A light bento with its own look, not the workbench's: light grey tiles with tight gaps, dark tiles
  in two corners, one green. The styles keep the layers it was built in (the light wall, then
  material pictures, then his final notes), later ones overriding.

## Tiles

- "Welcome," in white over "to Ninode Studio" and "Get started in three steps.".
- The import prompt as one tile that copies on a click (`IMPORT_APP_PROMPT` in
  `src/studio/projects/copyPrompt.ts`, an arrow drawn to Copy prompt).
- "AI Native Design" on dark glass curves; struck-out "screenshots / mockups".
- "Try the author's finished apps": a line on how they were made, each app's name, a View button and
  its phone, and the round Tutorial button. Hovering an app lifts its phone on a soft spring (a small
  overshoot, a slight outward lean, a deeper shadow) and lets it glide back without a bounce; no
  motion when the computer asks for reduced motion (owner, 2026-12-12: "more natural and less rigid").
- "100% Local" on a dark storage board.
- "Taps like a real phone. And runs on your app's real logic."
- "Your design system, working for real" with real interface parts the page draws in Apple's Liquid
  Glass style ("glass ui" means Liquid Glass, not glass objects; a generated picture of it "looks
  cheap"), sized by one unit that shrinks when the tile is short so they never cover the title.
- Three steps, each with one object on the right (a cable, fanned glass screens, two screens merging
  for "Tap, decide & merge").
- Pictures were made in his Gemini and live in `src/studio/start/bento/`.

## Where View lands

- Each app's phone shows where its View lands (owner, 2026-12-12: open a project for someone new, "i
  dont think they know how to navigate"): a screen captured from the studio phone (iPhone 16, 2x,
  square corners: switch off `.device-frame::after` and the rounding of `.device-viewport` and
  `.device-os-surface`), filed as
  `src/studio/start/bento/heroes/<product id>/<project slug>/<flow id>.webp`.
- View opens that project and starts that flow as picking it in the pane does: its starting data and
  conditions, then its first screen (Meridian Air: A/B · Home B's "search first" Home, his pick;
  Farnest: A/B · Booking's photo-first Explore).
- A name ending `@<item id>` also asks that first screen to open on the item, through the single-use
  `arrivalFocus` in the studio context: Farnest's photo feed opens on the Lofoten cabin from View only
  (owner, 2026-12-12: "only if is click from new project page"); every other way in starts on the
  first stay.
- An app without one shows its Home from `src/studio/start/previews/<product id>.webp` and opens its
  Master. Recapture when those screens change.
- Where each View lands is read in one place, `src/studio/start/sampleLandings.ts`, shared with the
  tour.
