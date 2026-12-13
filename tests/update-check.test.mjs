import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkForUpdates, compareSemver, dismissUpdateNotice } from "../scripts/check-updates.mjs";

function makeTempApp(releaseConfig) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-update-"));
  fs.writeFileSync(path.join(dir, "release.config.json"), JSON.stringify(releaseConfig, null, 2));
  return dir;
}

test("update check is inactive when upstream is null and makes zero requests", async () => {
  const dir = makeTempApp({ product: "ninode-studio", version: "0.1.0", contract: 1, projectSchema: 1, upstream: null });
  let calls = 0;
  try {
    const res = await checkForUpdates(dir, {
      fetcher: async () => {
        calls += 1;
        return { version: "9.9.9", commit: "0".repeat(40) };
      },
    });
    assert.equal(res.status, "inactive");
    assert.equal(calls, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("update check compares semver, caches once per local day including failures, and respects dismissal", async () => {
  assert.ok(compareSemver("0.2.0", "0.1.9") > 0);
  assert.equal(compareSemver("0.1.0", "0.1.0"), 0);
  assert.ok(compareSemver("0.1.0", "0.1.1") < 0);

  const dir = makeTempApp({
    product: "ninode-studio",
    version: "0.1.0",
    contract: 1,
    projectSchema: 1,
    upstream: { provider: "github", repository: "org/repo", branch: "main" },
  });
  try {
    let calls = 0;
    const day1 = new Date(2026, 11, 5, 10, 0, 0);
    const day2 = new Date(2026, 11, 6, 9, 0, 0);

    // 1. Reports available when remote version is higher
    const first = await checkForUpdates(dir, {
      now: day1,
      fetcher: async () => {
        calls += 1;
        return { version: "0.2.0", commit: "a".repeat(40), releaseUrl: "https://example.invalid/tree/aaa" };
      },
    });
    assert.equal(first.status, "available");
    assert.equal(first.latestVersion, "0.2.0");
    assert.equal(calls, 1);

    // 2. Second check same local day uses cache without calling fetcher
    const second = await checkForUpdates(dir, {
      now: day1,
      fetcher: async () => {
        calls += 1;
        return { version: "0.3.0", commit: "b".repeat(40) };
      },
    });
    assert.equal(second.fromCache, true);
    assert.equal(second.latestVersion, "0.2.0");
    assert.equal(calls, 1);

    // 3. Dismissal persists for the day
    assert.equal(dismissUpdateNotice(dir, "2026-12-05"), true);
    const afterDismiss = await checkForUpdates(dir, { now: day1 });
    assert.equal(afterDismiss.dismissedForDay, "2026-12-05");

    // 4. Next local day runs fresh check; failures are also cached for that day
    const failed = await checkForUpdates(dir, {
      now: day2,
      fetcher: async () => {
        calls += 1;
        throw new Error("Offline");
      },
    });
    assert.equal(failed.status, "error");
    assert.equal(calls, 2);

    const cachedFail = await checkForUpdates(dir, {
      now: day2,
      fetcher: async () => {
        calls += 1;
        return { version: "0.9.0", commit: "c".repeat(40) };
      },
    });
    assert.equal(cachedFail.fromCache, true);
    assert.equal(cachedFail.status, "error");
    assert.equal(calls, 2);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("update check refuses odd upstream settings, sends no token, caps answers, and runs one at a time", async () => {
  const base = { product: "ninode-studio", version: "0.1.0", contract: 1, projectSchema: 1 };
  const good = { provider: "github", repository: "org/repo", branch: "main" };
  const day = new Date(2026, 11, 5, 10, 0, 0);
  let calls = 0;
  const fetcher = async () => {
    calls += 1;
    return { version: "0.2.0", commit: "a".repeat(40), releaseUrl: "https://example.invalid/" };
  };

  // 1. A repository, branch or provider that is not plainly GitHub's is refused before any request.
  for (const upstream of [
    { ...good, provider: "gitlab" },
    { ...good, repository: "../evil" },
    { ...good, repository: "org/repo/extra" },
    { ...good, repository: "org/.." },
    { ...good, branch: "../main" },
    { ...good, branch: "main?x=1" },
  ]) {
    const dir = makeTempApp({ ...base, upstream });
    try {
      const res = await checkForUpdates(dir, { now: day, fetcher });
      assert.equal(res.status, "error", JSON.stringify(upstream));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
  assert.equal(calls, 0);

  // 2. A reply without a real version or commit is an error, not an update.
  {
    const dir = makeTempApp({ ...base, upstream: good });
    try {
      const res = await checkForUpdates(dir, { now: day, fetcher: async () => ({ version: "<b>9</b>", commit: "x" }) });
      assert.equal(res.status, "error");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }

  // 3. The real request: no sign-in token even when one is set, a time limit, and a size limit.
  const realFetch = globalThis.fetch;
  const savedToken = process.env.GITHUB_TOKEN;
  process.env.GITHUB_TOKEN = "secret-token";
  const seen = [];
  try {
    globalThis.fetch = async (url, init) => {
      seen.push({ url: String(url), init });
      const body = new URL(String(url)).hostname === "api.github.com"
        ? JSON.stringify({ commit: { sha: "b".repeat(40) } })
        : JSON.stringify({ version: "0.3.0" });
      return new Response(body, { status: 200, headers: { "content-type": "application/json" } });
    };
    const dir = makeTempApp({ ...base, upstream: good });
    try {
      const res = await checkForUpdates(dir, { now: day });
      assert.equal(res.status, "available");
      assert.equal(res.latestVersion, "0.3.0");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    assert.equal(seen.length, 2);
    for (const { init } of seen) {
      assert.equal(JSON.stringify(init.headers).includes("secret-token"), false);
      assert.ok(init.signal instanceof AbortSignal);
    }

    globalThis.fetch = async () =>
      new Response("x".repeat(200 * 1024), { status: 200, headers: { "content-type": "application/json" } });
    const big = makeTempApp({ ...base, upstream: good });
    try {
      const res = await checkForUpdates(big, { now: day });
      assert.equal(res.status, "error");
      assert.match(res.message, /too large/);
    } finally {
      fs.rmSync(big, { recursive: true, force: true });
    }
  } finally {
    globalThis.fetch = realFetch;
    if (savedToken === undefined) delete process.env.GITHUB_TOKEN;
    else process.env.GITHUB_TOKEN = savedToken;
  }

  // 4. While another check holds the lock, no second request is made; a lock left behind by a
  //    stopped check is taken over after a minute.
  {
    const dir = makeTempApp({ ...base, upstream: good });
    try {
      const lock = path.join(dir, ".ninode/local/.update-check.lock");
      fs.mkdirSync(lock, { recursive: true });
      calls = 0;
      const busy = await checkForUpdates(dir, { now: day, fetcher });
      assert.equal(calls, 0);
      assert.equal(busy.status, "error");
      const old = new Date(Date.now() - 5 * 60_000);
      fs.utimesSync(lock, old, old);
      const res = await checkForUpdates(dir, { now: day, fetcher });
      assert.equal(calls, 1);
      assert.equal(res.status, "available");
      assert.equal(fs.existsSync(lock), false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});
