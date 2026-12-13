import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import publicAssets, { isPrivatePublicPath } from "../scripts/public-assets-plugin.mjs";

function runBuildStart(rootDir, publicDir = path.join(rootDir, "public"), command = "build") {
  const plugin = publicAssets();
  plugin.configResolved({
    root: rootDir,
    publicDir,
    command,
    build: { copyPublicDir: command === "build" },
  });
  plugin.buildStart();
}

test("public-assets plugin allows normal assets and rejects credential-like names, symlinks, and hard links", () => {
  assert.equal(isPrivatePublicPath(".env"), true);
  assert.equal(isPrivatePublicPath("nested/server.pem"), true);
  assert.equal(isPrivatePublicPath("id_ed25519"), true);
  assert.equal(isPrivatePublicPath("assets/studio/icon.svg"), false);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-pub-"));
  try {
    const pub = path.join(tmp, "public");
    fs.mkdirSync(path.join(pub, "assets"), { recursive: true });
    fs.writeFileSync(path.join(pub, "assets/ok.txt"), "hello");
    assert.doesNotThrow(() => runBuildStart(tmp, pub));

    // Credential-like filename fails buildStart
    const envFile = path.join(pub, ".env.local");
    fs.writeFileSync(envFile, "SECRET=1");
    assert.throws(() => runBuildStart(tmp, pub), /Private files/);
    fs.rmSync(envFile);

    // Symlink fails buildStart
    const outside = path.join(tmp, "outside.txt");
    fs.writeFileSync(outside, "x");
    const link = path.join(pub, "assets/link.txt");
    // The development server checks public/ when it starts, as a build does.
    fs.symlinkSync(outside, link);
    assert.throws(() => runBuildStart(tmp, pub, "serve"));
    fs.rmSync(link);
    fs.symlinkSync(outside, link);
    assert.throws(() => runBuildStart(tmp, pub), /ordinary, unlinked/);
    fs.rmSync(link);

    // Hard link (nlink > 1) fails buildStart
    const hard = path.join(pub, "assets/hard.txt");
    fs.linkSync(outside, hard);
    assert.throws(() => runBuildStart(tmp, pub), /ordinary, unlinked/);
    fs.rmSync(hard);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
