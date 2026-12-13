import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  decodePageReference,
  derivePageId,
  encodePageReference,
  sha256Hex,
} from "../src/platform/engine/pageReferences/model.ts";

const root = fileURLToPath(new URL("..", import.meta.url));

test("pure JS SHA-256 matches Node crypto and derives deterministic 4-char uppercase hex page IDs", () => {
  const sample = "ninode-page-reference-v1:blank:empty";
  const expected = crypto.createHash("sha256").update(sample).digest("hex");
  assert.equal(sha256Hex(sample), expected);
  assert.equal(derivePageId("blank", "empty"), expected.slice(0, 4).toUpperCase());
  assert.match(derivePageId("blank", "empty"), /^[0-9A-F]{4}$/);
});

test("encodePageReference and decodePageReference round-trip and reject non-canonical or unknown input", () => {
  const homeId = derivePageId("demo", "home");
  const detailId = derivePageId("demo", "detail");
  const model = {
    registry: {
      version: 1,
      pages: [
        { id: homeId, entryCode: 1, route: "home", flow: "root", file: "home.vue" },
        { id: detailId, entryCode: 2, route: "detail", flow: "main", file: "detail.vue" },
      ],
    },
    presetCodes: { standard: 0, rich: 3 },
    stateCodes: { ready: 0, offline: 4 },
    journeyCodes: { happy: 0, pending: 2 },
    presentationCodes: { normal: 0, "confirm-dialog": 17 },
  };

  const ref = encodePageReference(model, {
    route: "detail",
    presetId: "rich",
    stateId: "offline",
    journeyId: "pending",
    presentationId: "confirm-dialog",
    previousRoute: "home",
    flag: true,
  });

  assert.equal(ref?.length, 11);
  assert.equal(ref?.startsWith(`${detailId}-`), true);

  const decoded = decodePageReference(model, ref);
  assert.equal(decoded.page.route, "detail");
  assert.equal(decoded.case?.preset, "rich");
  assert.equal(decoded.case?.state, "offline");
  assert.equal(decoded.case?.journey, "pending");
  assert.equal(decoded.case?.presentation, "confirm-dialog");
  assert.equal(decoded.case?.origin !== "direct" && decoded.case?.origin.route, "home");
  assert.equal(decoded.case?.flag, true);

  // 4-char page part only is accepted
  const shortDecoded = decodePageReference(model, homeId);
  assert.equal(shortDecoded.page.route, "home");
  assert.equal(shortDecoded.case, undefined);

  // Reject lowercase, whitespace, unknown page ID, and values >= 2^30
  assert.throws(() => decodePageReference(model, ref.toLowerCase()));
  assert.throws(() => decodePageReference(model, ` ${ref}`));
  assert.throws(() => decodePageReference(model, "FFFF"));
  // "ZZZZZZ" in base 36 is 36^6 - 1 > 2^30
  assert.throws(() => decodePageReference(model, `${detailId}-ZZZZZZ`), /30-bit range/);
});

test("every installed product page reference registry covers existing files with unique deterministic IDs", () => {
  const productsDir = path.join(root, "src/products");
  for (const id of fs.readdirSync(productsDir)) {
    const regPath = path.join(productsDir, id, "pageReferences/registry.json");
    if (!fs.existsSync(regPath)) continue;
    const registry = JSON.parse(fs.readFileSync(regPath, "utf8"));
    assert.equal(registry.version, 1);
    const seenIds = new Set();
    const seenCodes = new Set();
    const seenRoutes = new Set();
    for (const page of registry.pages) {
      assert.equal(page.id, derivePageId(id, page.route), `page ID mismatch for ${id}:${page.route}`);
      assert.equal(seenIds.has(page.id), false, `duplicate page ID ${page.id}`);
      assert.equal(seenCodes.has(page.entryCode), false, `duplicate entryCode ${page.entryCode}`);
      assert.equal(seenRoutes.has(page.route), false, `duplicate route ${page.route}`);
      assert.ok(fs.existsSync(path.join(root, page.file)), `missing component file ${page.file}`);
      seenIds.add(page.id);
      seenCodes.add(page.entryCode);
      seenRoutes.add(page.route);
    }
  }
});

test("a whole reference reads source, project, page: old ones stay valid as its tail", async () => {
  const { deriveProjectId, deriveSourceId, scopePageReference, splitPageReference, withProjectPages } =
    await import("../src/platform/engine/pageReferences/model.ts");
  const page = "B116-8VN08W";
  const master = scopePageReference("meridian-v2", null, page);
  assert.equal(master, `${deriveSourceId("meridian-v2")}-MASTER-${page}`);
  assert.match(master, /^[0-9A-F]{4}-MASTER-[0-9A-F]{4}-[0-9A-Z]{6}$/);
  const branch = scopePageReference("meridian-v2", "home-b", page);
  assert.equal(branch, `${deriveSourceId("meridian-v2")}-${deriveProjectId("meridian-v2", "home-b")}-${page}`);
  assert.match(branch, /^[0-9A-F]{4}-[0-9A-F]{6}-[0-9A-F]{4}-[0-9A-Z]{6}$/);
  assert.notEqual(master, branch);
  assert.deepEqual(splitPageReference(branch), {
    source: deriveSourceId("meridian-v2"),
    project: deriveProjectId("meridian-v2", "home-b"),
    page,
  });
  // Made before the scope existed: no source, no project, the same page.
  assert.deepEqual(splitPageReference(page), { source: null, project: null, page });
  assert.deepEqual(splitPageReference("B116"), { source: null, project: null, page: "B116" });

  // A project's own page gets an id from its route, round-trips, and never arrives "from" a code.
  const model = {
    registry: { version: 1, pages: [{ id: derivePageId("demo", "home"), entryCode: 1, route: "home", flow: "root", file: "home.vue" }] },
    presetCodes: { standard: 0 },
    stateCodes: { ready: 0 },
    journeyCodes: { happy: 0 },
    presentationCodes: { normal: 0 },
  };
  const wider = withProjectPages(model, "demo", [{ route: "p.try.new-page", file: "new-page.vue" }]);
  const made = encodePageReference(wider, {
    route: "p.try.new-page", presetId: "standard", stateId: "ready", journeyId: "happy", presentationId: "normal", previousRoute: "home",
  });
  assert.equal(made.slice(0, 4), derivePageId("demo", "p.try.new-page"));
  assert.equal(decodePageReference(wider, made).page.route, "p.try.new-page");
  assert.equal(encodePageReference(model, { route: "p.try.new-page", presetId: "standard", stateId: "ready", journeyId: "happy", presentationId: "normal", previousRoute: null }), null);
});

test("in a project that redesigned a page, the lookup names the project's page and Master's as the original", async () => {
  const { resolvePageRefAcrossProducts } = await import("../scripts/resolve-page-reference.mjs");
  // Home in the example project Home B, which redesigned it.
  const [match] = await resolvePageRefAcrossProducts(root, "211F-DFECE6-B116-8VN08W");
  assert.equal(match.projectFile, "samples/meridian-v2/projects/home-b/pages/forks/book.vue");
  assert.equal(match.decoded.page.file, "samples/meridian-v2/app/pages/BookPage.vue");
  // The same page in Master has no project page to name.
  const [master] = await resolvePageRefAcrossProducts(root, "211F-MASTER-B116-8VN08W");
  assert.equal(master.projectFile, null);
});
