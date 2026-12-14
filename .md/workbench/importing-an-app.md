# Importing a designer's app

How an agent brings a designer's own app into the studio as a Source of its own. Tools:
`npm run read-picture` (`scripts/read-picture.mjs`), `npm run add-design-system`,
`npm run add-product`, `npm run add-flow`, `scripts/project.mjs new`, and the `import` entry in
`src/studio/projects/agentPrompts.json` (the first reply and each round's message, written out).

## A guide, not a procedure (owner, 2026-12-11)

This page is a suggested route, not steps the designer must go through. They work the way they
want: all the screens at once, a different order, only the design system, their own naming, or
something this page never thought of. Follow them, and use the page for how to do each part well.
Offer the next round; never insist on it.

## What the designer gets (owner, 2026-12-11)

- A working copy of their app beside the samples, with its own Master, to try ideas on. Their app
  and their files are never changed.
- By default it is built up on the phone in rounds, from whatever they have. Each round shows
  what is there now and says what was guessed. They can stop, skip or reorder at any point.
- Not in the first version: the whole app at once, staying in step with Figma, tablet or web
  layouts, motion beyond tapping.

## The rounds, when the designer has no other plan

1. **The look.** `npm run add-design-system -- "<App> UI"`, then
   `npm run add-product -- "<App>" --ds <app>-ui` (the flag is `--ds`). Fill `foundations.json` from
   what they sent ([design-contract.md](design-contract.md) §7, [design-system-guide.md](design-system-guide.md)).
   The app appears in the Product Profile menu without a reload.
2. **The first screen**, usually Home, with the tab bar their pictures show.
3. **The second screen and the way between them**: `npm run add-flow -- <app> "<Screen>"`, the
   button that leads there, and the flow in `app/flows/journeys.ts` so it shows in Flows.
4. **A first project**, offered, never made unasked: `node scripts/project.mjs new "<Name>" --product <app>`.

After each round, that round's message from the `import` entry fits, with the guesses filled in and
a picture of the screen beside theirs. Adapt it to what they actually asked for.

## What to do with each kind of material

- **Screenshots** (and Figma frames exported as pictures): `npm run read-picture -- colours <file>`
  gives the exact colours; `at`, `crop` and `size` the rest. Measure, never eyeball:
  - Text size: match each text's width in the picture against the same font at a known size
    (canvas `measureText` in the studio page). Accurate to about 0.3 pt.
  - Position: list the rows of ink in their picture and in a full-size capture of yours, and move
    each line until they agree within about 2 pt.
  - Their logo and photos are their own content: lift them from the picture (crop, clean the text
    off a photo) and ask for the originals.
    Save them in `assets/` as `.webp` (`cwebp -q 86` for a photo, `cwebp -lossless` for a logo
    with a clear background), never `.jpg` or `.png`, as AGENTS.md asks of every picture.
- **Figma (clean or messy):** Every Figma file is built differently. Clean files have Variables and
  Auto Layout you can read directly; many real files are grouped chunks, copy-pasted frames,
  detached components, fixed-width boxes, and near-duplicate raw hexes. Never copy that mess
  literally (and never copy a fixed `390px` frame width into CSS): figure out the designer's intent,
  consolidate near-duplicate colours and sizes into `foundations.json`, build responsive layouts,
  and state what you normalized. When Figma is not connected, ask for frames exported at 3x and
  treat them as screenshots.
- **Research / brief only (no Figma or screenshots):** Some designers start from a short brief,
  competitor references, or notes and ask you to research and design the first pass. Build a clean
  working first round, name every assumption plainly, and refine it over rounds as they judge it on
  the phone.
- **A live website or app**: open it in the browser, take pictures, and read the computed styles
  (colours, fonts, sizes) instead of measuring.
- **A code repository**: read it only. Never install, build or run it ([security.md](security.md)).
  Take the tokens and how components are put together from the files. Once an app is in
  `workspace/profiles/`, it runs as code in the studio and in its checks, so an app or profile
  someone else made is looked over first (`SECURITY.md`, "Apps from someone else").
- **Written pages** (Confluence, documents): notes in the Source's `knowledge/app/`, not screens.

## How a screen is built from a picture

- The words and numbers are the picture's own. Nothing is invented: a colour, a font or a screen the
  material does not show is a placeholder, named in `foundations.json` `notes` or the page.
- A picture's positions count from the top of the screen. A page that runs under the status bar sets
  route `chrome.scrollUnderStatus`, pulls itself up by `--app-safe-top` and places things at
  `calc(var(--app-safe-top) + n)`, so phones with another notch still fit. A pushed screen with its
  own top bar sets it too, or the platform's top bar shows above it.
- The tabs the picture shows are `rootScreens`; a tab not in the pictures opens a page that says it
  is not brought in yet. The tab bar is the design system's own `TabBar` when the picture shows one.
- Values come from the design system. A value seen once that sits between two type roles may be set
  on the page with a comment saying it was measured.
- Done when a full-size capture beside their picture agrees line by line.

## What is guessed, and said each round

- **Font**: when the text matches the system font, use it and say so; ask for the font file.
- **Photos**: lifted from their picture; ask for the originals.
- **Colours not shown** (success, danger, warning): placeholders.
- **Screens and steps not shown**: placeholders, and the flow lists them as limits.
- **Dark mode**: brought in only when their app has one (a `dark` group in `foundations.json`,
  [design-contract.md](design-contract.md) §5). Without it the app stays light.

## Recheck only when

The `import` entry's messages, the scaffold scripts, or the kinds of material supported change.
