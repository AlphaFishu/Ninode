import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkpointDesign, projectRevision } from "../scripts/project-history.mjs";

test("project history creates isolated repo, tracks design files only, pauses on foreign staged files, and opts out on custom Git config", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-history-"));
  try {
    fs.mkdirSync(path.join(dir, "pages/new"), { recursive: true });
    fs.writeFileSync(path.join(dir, "project.json"), '{"schema":1}\n');
    fs.writeFileSync(path.join(dir, "setup.json"), '{"private":true}\n');
    fs.writeFileSync(path.join(dir, "pages/new/one.vue"), "<template>1</template>\n");

    const rev1 = checkpointDesign(dir);
    assert.ok(rev1);
    assert.equal(projectRevision(dir), rev1);

    // setup.json must NOT be tracked
    const tracked = spawnSync("git", ["ls-files"], { cwd: dir, encoding: "utf8" }).stdout;
    assert.match(tracked, /project\.json/);
    assert.match(tracked, /\.md\/designer\.md/);
    assert.doesNotMatch(tracked, /setup\.json/);

    // Staging a file outside the design set pauses automatic versioning with an explicit error
    fs.writeFileSync(path.join(dir, "outside.txt"), "foreign");
    spawnSync("git", ["add", "-f", "outside.txt"], { cwd: dir });
    assert.throws(() => checkpointDesign(dir), /Automatic versioning paused/);

    // Unstage foreign file -> resumes cleanly
    spawnSync("git", ["reset", "HEAD", "outside.txt"], { cwd: dir });
    fs.writeFileSync(path.join(dir, "pages/new/one.vue"), "<template>2</template>\n");
    const rev2 = checkpointDesign(dir);
    assert.ok(rev2 && rev2 !== rev1);

    // Adding a custom config option (like a remote) causes safe opt-out (returns null)
    fs.appendFileSync(path.join(dir, ".git/config"), '\n[remote "origin"]\n\turl = https://example.invalid/repo.git\n');
    assert.equal(projectRevision(dir), null);
    assert.equal(checkpointDesign(dir), null);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
