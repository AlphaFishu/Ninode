import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { claimDirectoryLock } from "../scripts/local-write.mjs";
import { withDocumentLock } from "../scripts/project-utils.mjs";
import { readAtPath } from "../src/platform/app/dataPath.ts";

test("withDocumentLock reclaims stale locks left by crashed processes while rejecting fresh active locks", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-lock-"));
  const lockDir = path.join(dir, "doc.lock");

  try {
    // 1. Stale lock (2 hours old) is reclaimed cleanly
    fs.mkdirSync(lockDir);
    const oldTime = new Date(Date.now() - 2 * 3600 * 1000);
    fs.utimesSync(lockDir, oldTime, oldTime);

    const out = withDocumentLock(lockDir, () => "recovered");
    assert.equal(out, "recovered");
    assert.equal(fs.existsSync(lockDir), false, "lock directory must be released after callback");

    // 2. Fresh lock (< 60s old) is NOT stolen and throws 409
    fs.mkdirSync(lockDir);
    assert.equal(claimDirectoryLock(lockDir), null, "fresh lock must not be reclaimed directly");
    assert.throws(
      () => withDocumentLock(lockDir, () => "should-not-run"),
      (err) => err?.status === 409 && /locked/i.test(err?.message ?? ""),
    );
    assert.equal(fs.existsSync(lockDir), true, "fresh lock must remain intact");

    // 3. Direct claimDirectoryLock also reclaims stale locks
    fs.utimesSync(lockDir, oldTime, oldTime);
    const release = claimDirectoryLock(lockDir);
    assert.equal(typeof release, "function");
    release();
    assert.equal(fs.existsSync(lockDir), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("readAtPath reads nested keys safely and refuses prototype-chain keys", () => {
  const data = { guest: { name: "Nino", tier: 2 } };
  assert.equal(readAtPath(data, "guest.name"), "Nino");
  assert.equal(readAtPath(data, "guest.tier"), 2);
  assert.equal(readAtPath(data, "guest.missing"), undefined);
  assert.equal(readAtPath(data, "__proto__.polluted"), undefined);
  assert.equal(readAtPath(data, "constructor.name"), undefined);
  assert.equal(readAtPath(data, "guest.constructor"), undefined);
});
