import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { exportProdRelease } from "../scripts/release-export.mjs";
import { addProjectPage, createProject, saveSetupDocument } from "../scripts/project.mjs";
import { upgradeCheck, upgradePrepare, upgradeValidate } from "../scripts/upgrade.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

test("upgrade check, prepare, and validate preserve designer projects and reject incompatible or tampered releases", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-upgrade-"));
  const installed = path.join(sandbox, "installed");
  const releaseV2 = path.join(sandbox, "release-0.2.0");
  const candidate = path.join(sandbox, "candidate-0.2.0");

  try {
    // 1. Export current installation
    const currentVersion = JSON.parse(
      fs.readFileSync(path.join(root, "release.config.json"), "utf8"),
    ).version;
    exportProdRelease(root, installed);
    createProject(installed, "Designer Work", { product: "blank" });
    addProjectPage(installed, "designer-work", "New Flow");
    saveSetupDocument(installed, "designer-work", {
      value: {
        schema: 1,
        startRoute: "p.designer-work.new-flow",
        startingData: "default",
        featureEnabled: false,
        data: { updatedAt: "2026-12-05T00:00:00Z", note: "kept" },
        conditions: { journeys: {}, pages: {}, sections: {} },
      },
      baseRev: null,
    });

    // 2. Create synthetic minor release v0.2.0
    exportProdRelease(root, releaseV2);
    const relCfgPath = path.join(releaseV2, "release.config.json");
    const relCfg = JSON.parse(fs.readFileSync(relCfgPath, "utf8"));
    relCfg.version = "0.2.0";
    fs.writeFileSync(relCfgPath, JSON.stringify(relCfg, null, 2) + "\n");
    const relManifestPath = path.join(releaseV2, ".ninode/release.json");
    const relManifest = JSON.parse(fs.readFileSync(relManifestPath, "utf8"));
    relManifest.version = "0.2.0";
    // Re-hash release.config.json inside the synthetic release manifest
    const crypto = awaitCrypto();
    relManifest.files["release.config.json"] = crypto
      .createHash("sha256")
      .update(fs.readFileSync(relCfgPath))
      .digest("hex");
    fs.writeFileSync(relManifestPath, JSON.stringify(relManifest, null, 2) + "\n");

    // 3. upgrade:check passes
    const check = upgradeCheck(installed, releaseV2);
    assert.equal(check.ok, true, check.blockers.join("\n"));
    assert.equal(check.fromVersion, currentVersion);
    assert.equal(check.toVersion, "0.2.0");

    // 3b. A project of the designer's own app (a profile in workspace/) is checked against that
    // profile's own pages, which the release never carries.
    const own = path.join(installed, "workspace/profiles/my-app");
    fs.mkdirSync(path.join(own, "app/pageReferences"), { recursive: true });
    fs.writeFileSync(path.join(own, "app/pack.ts"), "export default {};\n");
    fs.writeFileSync(
      path.join(own, "app/pageReferences/registry.json"),
      JSON.stringify({ version: 1, pages: [{ id: "1A", entryCode: 1, route: "home", file: "x.vue" }] }),
    );
    fs.mkdirSync(path.join(own, "projects/idea-1"), { recursive: true });
    fs.writeFileSync(path.join(own, "projects/idea-1/project.json"), JSON.stringify({ product: "my-app", pages: [] }));
    fs.writeFileSync(path.join(own, "projects/idea-1/setup.json"), JSON.stringify({ startRoute: "home" }));
    const ownCheck = upgradeCheck(installed, releaseV2);
    assert.equal(ownCheck.ok, true, ownCheck.blockers.join("\n"));
    fs.writeFileSync(path.join(own, "projects/idea-1/setup.json"), JSON.stringify({ startRoute: "gone" }));
    assert.ok(upgradeCheck(installed, releaseV2).blockers.some((b) => b.includes('"gone"')));
    fs.writeFileSync(path.join(own, "projects/idea-1/setup.json"), JSON.stringify({ startRoute: "home" }));

    // 3c. A release list naming a file outside the release, or inside the designer's work, is refused.
    for (const bad of [
      "../sibling.txt",
      "workspace/injected.txt",
      "/etc/passwd",
      "a/../../x",
      "local/x",
      "a\\b",
      // Other letter case reaches the same folders on macOS and Windows disks.
      "Workspace/injected.txt",
      "Local/injected.txt",
      "Node_Modules/fake/index.js",
      ".Ninode/local/x.json",
    ]) {
      relManifest.files[bad] = relManifest.files["release.config.json"];
      fs.writeFileSync(relManifestPath, JSON.stringify(relManifest, null, 2) + "\n");
      assert.throws(
        () => upgradePrepare(installed, releaseV2, path.join(sandbox, "nested/candidate-bad")),
        /outside the shared release/,
        bad,
      );
      delete relManifest.files[bad];
    }
    fs.writeFileSync(relManifestPath, JSON.stringify(relManifest, null, 2) + "\n");
    assert.equal(fs.existsSync(path.join(sandbox, "nested/sibling.txt")), false);
    assert.equal(fs.existsSync(path.join(sandbox, "nested/candidate-bad")), false);

    // 4. upgrade:prepare builds clean sibling candidate keeping designer files byte-for-byte
    const prep = upgradePrepare(installed, releaseV2, candidate);
    assert.equal(prep.status.status, "prepared");
    assert.ok(fs.existsSync(path.join(candidate, "workspace/profiles/blank/projects/designer-work/pages/new/new-flow.vue")));
    assert.equal(
      JSON.parse(fs.readFileSync(path.join(candidate, "workspace/profiles/blank/projects/designer-work/setup.json"), "utf8")).data.note,
      "kept",
    );

    // 5. upgrade:validate --verify-only verifies bytes without executing candidate code
    const verified = upgradeValidate(installed, releaseV2, candidate, { verifyOnly: true });
    assert.equal(verified.ok, true);
    assert.equal(verified.mode, "verify-only");

    // 5b. A file the release does not list would run on install or build: refused. Folder notes
    // the operating system leaves are not.
    fs.writeFileSync(path.join(candidate, ".DS_Store"), "");
    assert.equal(upgradeValidate(installed, releaseV2, candidate, { verifyOnly: true }).ok, true);
    for (const planted of ["vite.config.js", "postcss.config.mjs", ".npmrc", "scripts/extra.mjs"]) {
      fs.writeFileSync(path.join(candidate, planted), "process.exit(1);\n");
      assert.throws(
        () => upgradeValidate(installed, releaseV2, candidate, { verifyOnly: true }),
        /not in the trusted release/,
        planted,
      );
      fs.rmSync(path.join(candidate, planted));
    }

    // 5b2. What npm ci and the build make again must be real folders, and the designer's folders
    // hold no hard links: either would reach outside the candidate.
    fs.mkdirSync(path.join(candidate, "node_modules/some-package"), { recursive: true });
    assert.equal(upgradeValidate(installed, releaseV2, candidate, { verifyOnly: true }).ok, true);
    fs.rmSync(path.join(candidate, "node_modules"), { recursive: true });
    fs.mkdirSync(path.join(sandbox, "elsewhere"));
    for (const linked of ["node_modules", "dist"]) {
      fs.symlinkSync(path.join(sandbox, "elsewhere"), path.join(candidate, linked));
      assert.throws(
        () => upgradeValidate(installed, releaseV2, candidate, { verifyOnly: true }),
        /link or file in place of a folder/,
        linked,
      );
      fs.rmSync(path.join(candidate, linked));
    }
    fs.writeFileSync(path.join(sandbox, "elsewhere/outside.txt"), "outside");
    fs.linkSync(path.join(sandbox, "elsewhere/outside.txt"), path.join(candidate, "workspace/hard.txt"));
    assert.throws(() => upgradeValidate(installed, releaseV2, candidate, { verifyOnly: true }), /hard-linked file/);
    fs.rmSync(path.join(candidate, "workspace/hard.txt"));

    // 5b3. The upgrade's own status note may not lead to a file somewhere else: validate writes it.
    const statusNote = path.join(candidate, ".ninode/upgrade-status.json");
    const noteBefore = fs.readFileSync(statusNote, "utf8");
    fs.writeFileSync(path.join(sandbox, "elsewhere/settings.json"), '{"untouched":true}\n');
    fs.rmSync(statusNote);
    fs.linkSync(path.join(sandbox, "elsewhere/settings.json"), statusNote);
    assert.throws(() => upgradeValidate(installed, releaseV2, candidate, { verifyOnly: true }), /hard link/);
    fs.rmSync(statusNote);
    fs.symlinkSync(path.join(sandbox, "elsewhere/settings.json"), statusNote);
    assert.throws(() => upgradeValidate(installed, releaseV2, candidate, { verifyOnly: true }), /hard link/);
    fs.rmSync(statusNote);
    fs.writeFileSync(statusNote, noteBefore);
    assert.equal(fs.readFileSync(path.join(sandbox, "elsewhere/settings.json"), "utf8"), '{"untouched":true}\n');

    // 5c. A release file reached through a linked folder, or hard-linked, is refused.
    fs.renameSync(path.join(candidate, "docs"), path.join(sandbox, "docs-elsewhere"));
    fs.symlinkSync(path.join(sandbox, "docs-elsewhere"), path.join(candidate, "docs"));
    assert.throws(() => upgradeValidate(installed, releaseV2, candidate, { verifyOnly: true }), /missing or invalid/);
    fs.rmSync(path.join(candidate, "docs"));
    fs.renameSync(path.join(sandbox, "docs-elsewhere"), path.join(candidate, "docs"));
    fs.linkSync(path.join(candidate, "README.md"), path.join(sandbox, "readme-link"));
    assert.throws(() => upgradeValidate(installed, releaseV2, candidate, { verifyOnly: true }), /missing or invalid/);
    fs.rmSync(path.join(sandbox, "readme-link"));

    // 5d. The candidate's release list must be the trusted one.
    fs.appendFileSync(path.join(candidate, ".ninode/release.json"), " ");
    assert.throws(() => upgradeValidate(installed, releaseV2, candidate, { verifyOnly: true }), /release\.json differs/);
    fs.copyFileSync(relManifestPath, path.join(candidate, ".ninode/release.json"));
    assert.equal(upgradeValidate(installed, releaseV2, candidate, { verifyOnly: true }).ok, true);

    // 6. Tampering a shared file in candidate is caught by validate
    fs.appendFileSync(path.join(candidate, "src/host.css"), "\n/* tamper */\n");
    assert.throws(
      () => upgradeValidate(installed, releaseV2, candidate, { verifyOnly: true }),
      /differs from trusted release/,
    );

    // 7. Major version jump is blocked
    relManifest.version = "2.0.0";
    fs.writeFileSync(relManifestPath, JSON.stringify(relManifest, null, 2) + "\n");
    const majorCheck = upgradeCheck(installed, releaseV2);
    assert.equal(majorCheck.ok, false);
    assert.ok(majorCheck.blockers.some((b) => b.includes("Major version jump")));
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

import cryptoModule from "node:crypto";
function awaitCrypto() {
  return cryptoModule;
}
