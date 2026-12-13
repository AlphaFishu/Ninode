import test from "node:test";
import assert from "node:assert/strict";
import { searchCatalogConcepts, TOKEN_CONCEPTS } from "../src/studio/design-system/catalogSearch.ts";
import { starterCatalogNavigation } from "../src/design-systems/starter/catalog/shards.ts";
import { starterCatalogSearch } from "../src/design-systems/starter/catalog/search.ts";

test("catalog search finds concepts by visual description, ranks direct before related, and keeps App vs OS groups", () => {
  const greyBars = searchCatalogConcepts(
    "grey loading bars",
    starterCatalogSearch,
    starterCatalogNavigation,
  );
  assert.ok(greyBars.length >= 1);
  assert.equal(greyBars[0].concept.anchor, "starter-loading");
  assert.equal(greyBars[0].kind, "direct");
  assert.equal(greyBars[0].groupLabel, "Controls");

  // One-hop related entries come after direct hits with "Related · <group>" label.
  const firstRelated = greyBars.findIndex((r) => r.kind === "related");
  const lastDirect = greyBars.map((r) => r.kind).lastIndexOf("direct");
  assert.ok(firstRelated > lastDirect, "related matches must follow direct matches");
  assert.match(greyBars[firstRelated].groupLabel, /^Related · /);

  // App patterns vs OS patterns stay separate.
  const sheetHits = searchCatalogConcepts("sheet", starterCatalogSearch, starterCatalogNavigation);
  assert.equal(sheetHits[0].groupLabel, "App patterns");
  const statusHits = searchCatalogConcepts(
    "status bar",
    starterCatalogSearch,
    starterCatalogNavigation,
  );
  assert.equal(statusHits[0].groupLabel, "OS patterns");
});

test("catalog search matches semantic phrases, spelling variants, and close typos with related suggestions", () => {
  // Multi-word semantic phrase not literally in aliases ("half sheet" -> Sheets & toasts)
  const halfSheet = searchCatalogConcepts(
    "half sheet",
    starterCatalogSearch,
    starterCatalogNavigation,
  );
  assert.ok(halfSheet.length >= 1, "half sheet must match sheet pattern");
  assert.equal(halfSheet[0].concept.anchor, "starter-sheets");

  // Synonym ("popup" -> Sheets & toasts)
  const popup = searchCatalogConcepts("popup", starterCatalogSearch, starterCatalogNavigation);
  assert.ok(popup.some((m) => m.concept.anchor === "starter-sheets"));

  // Spelling variant ("color" -> "Colours")
  // The colour record is the tab's own, the same for every design system.
  const color = searchCatalogConcepts("color", [...TOKEN_CONCEPTS, ...starterCatalogSearch], starterCatalogNavigation);
  assert.equal(color[0].concept.anchor, "ds-colour");

  // Close typo ("buton" -> Buttons, "drwer" -> Sheets & toasts)
  const typoBtn = searchCatalogConcepts("buton", starterCatalogSearch, starterCatalogNavigation);
  assert.ok(typoBtn.some((m) => m.concept.anchor === "starter-buttons"));
  const typoDrawer = searchCatalogConcepts("drwer", starterCatalogSearch, starterCatalogNavigation);
  assert.ok(typoDrawer.some((m) => m.concept.anchor === "starter-sheets"));

  // Unrelated gibberish returns 0 results
  const none = searchCatalogConcepts("zzzzqqq", starterCatalogSearch, starterCatalogNavigation);
  assert.equal(none.length, 0);
});
