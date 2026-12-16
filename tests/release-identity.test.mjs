import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { checkReleaseIdentity } from "../scripts/check-release.mjs";

const NO_REPLY = "1234+someone@users.noreply.github.com";
const PERSONAL = "someone@example.com";

function git(cwd, args, env = {}) {
  const res = spawnSync("git", args, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, GIT_CONFIG_GLOBAL: os.devNull, GIT_CONFIG_SYSTEM: os.devNull, ...env },
  });
  assert.equal(res.status, 0, res.stderr);
  return res.stdout;
}

function scratchRepo(email) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-identity-"));
  git(dir, ["init", "-q"]);
  git(dir, ["config", "user.name", "Someone"]);
  git(dir, ["config", "user.email", email]);
  fs.writeFileSync(path.join(dir, "file.txt"), "x");
  git(dir, ["add", "file.txt"]);
  return dir;
}

test("a release is refused while a commit, the commit identity or a tag would publish a personal address", (t) => {
  // The test's own environment must not decide the identity.
  for (const key of ["GIT_AUTHOR_EMAIL", "GIT_COMMITTER_EMAIL", "GIT_AUTHOR_NAME", "GIT_COMMITTER_NAME", "EMAIL"]) {
    if (process.env[key] !== undefined) {
      const before = process.env[key];
      delete process.env[key];
      t.after(() => (process.env[key] = before));
    }
  }
  const beforeGlobal = process.env.GIT_CONFIG_GLOBAL;
  const beforeSystem = process.env.GIT_CONFIG_SYSTEM;
  process.env.GIT_CONFIG_GLOBAL = os.devNull;
  process.env.GIT_CONFIG_SYSTEM = os.devNull;
  t.after(() => {
    if (beforeGlobal === undefined) delete process.env.GIT_CONFIG_GLOBAL;
    else process.env.GIT_CONFIG_GLOBAL = beforeGlobal;
    if (beforeSystem === undefined) delete process.env.GIT_CONFIG_SYSTEM;
    else process.env.GIT_CONFIG_SYSTEM = beforeSystem;
  });

  // 1. The folder would commit with a personal address.
  const personal = scratchRepo(PERSONAL);
  t.after(() => fs.rmSync(personal, { recursive: true, force: true }));
  const refused = checkReleaseIdentity(personal);
  assert.equal(refused.ok, false);
  assert.match(refused.errors.join("\n"), /would publish the author address "someone@example\.com"/);
  assert.match(refused.errors.join("\n"), /would publish the committer address/);

  // 2. A no-reply identity with clean commits and tags passes.
  const clean = scratchRepo(NO_REPLY);
  t.after(() => fs.rmSync(clean, { recursive: true, force: true }));
  git(clean, ["commit", "-q", "-m", "release"]);
  git(clean, ["tag", "-a", "v1", "-m", "v1"]);
  assert.deepEqual(checkReleaseIdentity(clean), { ok: true, errors: [] });

  // 3. An earlier commit and an annotated tag made with a personal address are both named.
  const mixed = scratchRepo(PERSONAL);
  t.after(() => fs.rmSync(mixed, { recursive: true, force: true }));
  git(mixed, ["commit", "-q", "-m", "leaky"]);
  git(mixed, ["tag", "-a", "v1", "-m", "v1"]);
  git(mixed, ["config", "user.email", NO_REPLY]);
  const named = checkReleaseIdentity(mixed);
  assert.equal(named.ok, false);
  assert.match(named.errors.join("\n"), /Commit [0-9a-f]+ carries the address "someone@example\.com"/);
  assert.match(named.errors.join("\n"), /Tag v1 carries the tagger address "someone@example\.com"/);
  assert.doesNotMatch(named.errors.join("\n"), /would publish/);
});
