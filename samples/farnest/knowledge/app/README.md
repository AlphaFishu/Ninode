# Farnest (Original Sample Product)

**About this sample (from its author):** a sample app made to demonstrate Ninode Studio. Not for commercial use: not to be shipped, sold or used as a product by anyone (owner, 2026-12-11).

Original interactive hospitality mobile app built as local decisions inside Ninode Studio with 5 root tabs (`Explore`, `Wishlists`, `Trips`, `Messages`, `Profile`) and full stay discovery, regional map, search, filtering, booking, checkout, host chat, and notification journeys.

- **Design system:** `farnest-ui` (`samples/farnest/knowledge/design-system/README.md`)
- **Media format:** All Farnest listing photography lives in `samples/farnest/assets/` as `.webp` (1:1 square, no `.jpg` or `.png`) to keep repository size compact.
- **Image provenance:** All display photography in `samples/farnest/assets/*.webp` is AI-generated architectural imagery created with Gemini (`gemini-3.1-flash-image`) — zero stock or third-party listing photos.
- **No external source:** All screens, flows, copy, and visual tokens are local prototype decisions created specifically for Farnest.

## What this reference shows

Farnest is a **reference**, not a designer's product: open it to see how a platform feature is
used in a real page. How each feature works is in `.md/platform/`; this list only says where to look.

| To see | Open |
| --- | --- |
| A page that grows out of the bar that was tapped (`presentation: "expand"`), and closing it back to where it was entered (`captureReturn`, `closeTo`) | `app/pack.ts` (the `search` route), `app/pages/SearchPage.vue` |
| A header that sticks, and headers that collapse as the page scrolls | `app/pack.ts` (`explore` is sticky, the other four tabs collapse) |
| An action that waits, is refused, or stays pending (`runOperation`), and the OS notification after it | `app/pages/ConfirmPayPage.vue` |
| A pending action finished later by a trigger (`resolvePending`), in a trigger group shown only when there is something pending (`when`) | `app/scenarios.ts` ("Host decision") |
| A chat thread with a pinned composer, a title from live data (`usePageTitle`) and a popup it reports (`usePagePresentation`) | `app/pages/MessageThreadPage.vue` |
| A primary action pinned above the home indicator (`AppBottomBar`) | `app/pages/ListingDetailPage.vue`, `app/pages/SearchPage.vue` |
| Asking for a permission and sending the user to the OS Settings when it is blocked | `app/pages/ProfilePage.vue` |
| A page reacting to being offline (`studio.os.isOffline`) | `app/pages/ExplorePage.vue`, `app/pages/ConfirmPayPage.vue` |
| The parts every design system supplies to the platform (top bar, tab bar, sheet, toast, skeleton, full-screen loading, error presentation) | `design-system/components/` |
| Text size steps a design system declares | `design-system/text-size.json` |
