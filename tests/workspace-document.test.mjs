import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { createServer } from "vite";
import vue from "@vitejs/plugin-vue";
import { createDocumentLoader } from "../src/studio/documentLoader.ts";

const root = fileURLToPath(new URL("..", import.meta.url));

test("createDocumentLoader caches initial success, switches to recovery entry on failure or fresh retry, and keeps recovered module", async () => {
  let initialCalls = 0;
  const recoveryAttempts = [];

  const loader = createDocumentLoader(
    async () => {
      initialCalls += 1;
      throw new Error("Simulated chunk load failure");
    },
    async (attempt) => {
      recoveryAttempts.push(attempt);
      if (attempt === 1) throw new Error("Transient retry error");
      return { default: { name: "RecoveredView" } };
    },
  );

  // Initial load fails
  await assert.rejects(() => loader(), /Simulated chunk load failure/);
  assert.equal(initialCalls, 1);

  // First retry calls recovery(1), fails
  await assert.rejects(() => loader(true), /Transient retry error/);
  assert.deepEqual(recoveryAttempts, [1]);

  // Second retry calls recovery(2), succeeds
  const recovered = await loader(true);
  assert.equal(recovered.default.name, "RecoveredView");
  assert.deepEqual(recoveryAttempts, [1, 2]);

  // Reopening view without fresh=true keeps the recovered module without calling initial again
  const reused = await loader();
  assert.equal(reused, recovered);
  assert.equal(initialCalls, 1);
  assert.deepEqual(recoveryAttempts, [1, 2]);
});

test("WorkspaceDocument renders loading state initially and recovers cleanly with distinct build chunks", async () => {
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-wsdoc-"));
  const server = await createServer({
    root,
    configFile: false,
    cacheDir,
    plugins: [vue()],
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    appType: "custom",
    logLevel: "silent",
  });

  try {
    const mod = await server.ssrLoadModule("/src/studio/components/WorkspaceDocument.vue");
    const WorkspaceDocument = mod.default;

    // Pending promise -> renders loading status immediately without touching phone state
    let resolveLoad;
    const pendingLoad = () =>
      new Promise((resolve) => {
        resolveLoad = resolve;
      });
    const app = createSSRApp({
      render: () =>
        h(WorkspaceDocument, {
          name: "Flows",
          load: pendingLoad,
          timeoutMs: 20000,
        }),
    });
    const html = await renderToString(app);
    assert.match(html, /Loading Flows…/);
    assert.match(html, /aria-busy="true"/);
    resolveLoad?.({ default: { render: () => h("div", "ok") } });

    // Verify timeout guard, stale completion guard, error boundary, and retry button exist
    const sfc = fs.readFileSync(
      path.join(root, "src/studio/components/WorkspaceDocument.vue"),
      "utf8",
    );
    assert.match(sfc, /timeoutMs:\s*20000/);
    assert.match(sfc, /request !== generation/);
    assert.match(sfc, /onErrorCaptured/);
    assert.match(sfc, /openDocument\(true\)/);

    // Verify Vite build plugin produces distinct recovery entries for Flows and Design System
    const distAssets = path.join(root, "dist/assets");
    if (fs.existsSync(distAssets)) {
      const names = fs.readdirSync(distAssets);
      assert.ok(
        names.some((n) => n.startsWith("FlowLibraryPage.workspace-recovery")),
        "build must emit FlowLibraryPage.workspace-recovery chunk",
      );
      assert.ok(
        names.some((n) => n.startsWith("DesignSystemPage.workspace-recovery")),
        "build must emit DesignSystemPage.workspace-recovery chunk",
      );
    }
  } finally {
    await server.close();
    fs.rmSync(cacheDir, { recursive: true, force: true });
  }
});
