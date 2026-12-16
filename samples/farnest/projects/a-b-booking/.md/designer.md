# Designer guidance

Keep project-specific design decisions, working preferences and review notes here.
Read and update this file as the designer clarifies how to work on the project.
Keep personal account data, credentials and preview setup out of this file.
This file belongs to the project and travels with it during upgrades.

## What this project is

An example that ships with the Farnest sample: one A/B test of booking a stay, with each
variation as its own flow in this one project (owner, 2026-12-10: "each A/B can be a variation in
the same project", not a project per variation). Master is the control. Each flow opens on a page
that looks different from the others' first page, so a click on a flow shows a different design.

- **Master (control):** Explore is a scrolling list of large photo cards priced per night. Listing
  detail opens on a photo gallery; the Reserve bar shows the nightly rate. Confirm and pay lists
  the price details in the middle of the page.

- **A · Total price first** (forks of Master's pages: `pages/forks/`). The money leads.
  - Listing detail: no photo hero. Under a plain top bar come the place and
    title, then a deep-pine panel with the total for the dates in large type, every line that makes
    it (nights × rate, cleaning fee, service fee, travel credit) and "You pay". Photos follow as a
    strip. "Same dates, compared" lists the three stays closest in total, with how much more or less
    each costs. One full-width button: "Reserve · $842 total".
  - Explore (the flow's first stop): with dates chosen, a list ranked by total, lowest first: thumbnail, place, rating, and
    the total on the right with the nightly rate under it. Without dates there is no total, so the
    Master cards show.
  - Confirm and pay: the price details and total come right under the stay, before "Your trip".
    Travel credit comes off as "You pay", which is what the button charges.
  - The total is the same figure everywhere: nights × nightly rate + cleaning fee + service fee.
    Farnest's data has no taxes, so it is the whole price.

- **B · Photo first** (this project's own pages: `pages/new/`, because A already forks the same
  Master pages). The photograph is the screen.
  - Explore (`explore-photo-first.vue`, the flow's first stop; it stands in for the Explore tab
    through `"tab": "explore"` in `project.json`, so it has the tab bar with Explore lit): one stay
    fills the screen; a swipe or one trackpad flick slides to the next stay, while the name, price and heart stay in place and change to it. Search and chips float over the photo.
  - Listing detail: the gallery fills the first screen; everything else is a white sheet that pulls
    up over it.
  - Confirm and pay: the stay's photograph is a tall band on top with place, dates and total.
  - B's pages lead to B's pages (Explore → its Listing detail → its Confirm and pay).

## Hypotheses and what to measure

- A: fewer people leave at checkout when the price never jumps between screens. Measure checkout
  completion and exits on Confirm and pay.
- B: when the photograph leads, more people open a stay and more of them reserve. Measure stays
  opened per Explore visit, Reserve taps per listing view, checkout completion.

## Sources (looked up 2026-12-10)

- A leading home-rental platform made the total price (fees included, before taxes) the default
  from April 2025, after two years as an opt-in switch used by 17 million guests (Bloomberg Law,
  2025-04-21).
- The US FTC rule on unfair or deceptive fees (in force 2025-05-12) covers short-term lodging: the
  total must be shown more prominently than other figures (ABC7, 2025).
- A leading home-rental platform reports 19% more bookings for listings with its professional
  photos (observational, from its own hosting pages).
- No major booking app uses a full-screen swipe feed for stays today; the large travel apps lead
  with large image cards.

All photographs are the sample's own; neither variation adds any.
