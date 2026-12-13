import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { EventEmitter } from "node:events";
import { Readable } from "node:stream";
import { createServer, preview } from "vite";
import studioProjectsPlugin, { isPrivateRequestUrl } from "../scripts/studio-projects-plugin.mjs";
import sourceAssets from "../scripts/source-assets-plugin.mjs";
import browserProtection from "../scripts/browser-protection-plugin.mjs";
import updateCheck from "../scripts/update-check-plugin.mjs";
import { addProjectPage, createProject } from "../scripts/project.mjs";

async function invokeMiddleware(server, { method = "GET", url, headers = {}, body }) {
  const req = Readable.from(body ? [Buffer.from(body)] : []);
  req.method = method;
  req.url = url;
  req.headers = { host: "127.0.0.1:5173", ...headers };
  req.socket = { encrypted: false };

  return new Promise((resolve) => {
    const outHeaders = {};
    const chunks = [];
    // An event emitter, so a file can be streamed into it the way the picture server does.
    const res = Object.assign(new EventEmitter(), {
      statusCode: 200,
      setHeader(k, v) {
        outHeaders[k.toLowerCase()] = v;
      },
      getHeader(k) {
        return outHeaders[k.toLowerCase()];
      },
      writeHead(code, hdrs = {}) {
        res.statusCode = code;
        for (const [k, v] of Object.entries(hdrs)) outHeaders[k.toLowerCase()] = v;
        return res;
      },
      write(chunk) {
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
        return true;
      },
      end(chunk) {
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
        resolve({
          status: res.statusCode,
          headers: outHeaders,
          text: Buffer.concat(chunks).toString("utf8"),
        });
      },
    });
    server.middlewares(req, res, () => {
      resolve({ status: 404, headers: outHeaders, text: "next" });
    });
  });
}

test("preview security blocks private paths in all URL forms, validates trust headers, and allows project pages/assets", async () => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-sec-"));
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-sec-cache-"));
  try {
    fs.mkdirSync(path.join(ws, "src/products/demo"), { recursive: true });
    fs.mkdirSync(path.join(ws, "workspace/profiles/demo/handoffs"), { recursive: true });
    fs.mkdirSync(path.join(ws, "local"), { recursive: true });
    fs.mkdirSync(path.join(ws, ".md/owner"), { recursive: true });
    fs.mkdirSync(path.join(ws, "public/assets/studio"), { recursive: true });
    fs.writeFileSync(
      path.join(ws, "src/products/demo/pack.ts"),
      `export default { id: "demo", name: "Demo", version: "1.0.0", homeRoute: "home" };\n`,
    );
    fs.writeFileSync(path.join(ws, "local/secret.txt"), "private");
    fs.writeFileSync(path.join(ws, ".md/owner/nino-preferences.md"), "private owner note");
    fs.writeFileSync(path.join(ws, "workspace/USER_PREFERENCES.md"), "private prefs");
    fs.writeFileSync(path.join(ws, "workspace/profiles/demo/handoffs/home.md"), "private handoff");
    fs.writeFileSync(path.join(ws, "public/assets/studio/logo.txt"), "public-ok");

    createProject(ws, "Sec Check", { product: "demo" });
    addProjectPage(ws, "sec-check", "Hero");
    fs.writeFileSync(path.join(ws, "workspace/profiles/demo/projects/sec-check/setup.json"), "{}");
    fs.writeFileSync(path.join(ws, "workspace/profiles/demo/projects/sec-check/assets/sample.txt"), "asset-ok");

    // Static URL classification checks (positive & negative controls)
    assert.equal(isPrivateRequestUrl("/local/secret.txt", ws), true);
    assert.equal(isPrivateRequestUrl("/.md/owner/nino-preferences.md", ws), true);
    assert.equal(isPrivateRequestUrl("/workspace/USER_PREFERENCES.md", ws), true);
    assert.equal(isPrivateRequestUrl("/workspace/profiles/demo/handoffs/home.md", ws), true);
    assert.equal(isPrivateRequestUrl("/workspace/profiles/demo/archived/old/pages/new/a.vue", ws), true);
    assert.equal(isPrivateRequestUrl("/workspace/author-samples/demo/handoffs/home.md", ws), true);
    assert.equal(isPrivateRequestUrl("/workspace/profiles/demo/app/pack.ts", ws), false);
    assert.equal(isPrivateRequestUrl("/workspace/profiles/demo/projects/sec-check/setup.json", ws), true);
    assert.equal(isPrivateRequestUrl("/workspace/profiles/demo/projects/sec-check/project.json", ws), true);
    assert.equal(isPrivateRequestUrl("/workspace/profiles/demo/projects/sec-check/.md/designer.md", ws), true);
    assert.equal(isPrivateRequestUrl(`/@fs${path.join(ws, "workspace/profiles/demo/projects/sec-check/setup.json")}`, ws), true);
    assert.equal(isPrivateRequestUrl("/workspace/profiles/demo/projects/sec-check/pages/new/hero.vue", ws), false);
    assert.equal(isPrivateRequestUrl("/workspace/profiles/demo/projects/sec-check/assets/sample.txt", ws), false);
    // The old flat folder is never served, and the same rule holds for everything else in a project.
    assert.equal(isPrivateRequestUrl("/projects/older/setup.json", ws), true);
    assert.equal(isPrivateRequestUrl("/projects/older/pages/new/hero.vue", ws), true);
    assert.equal(isPrivateRequestUrl("/workspace/profiles/demo/projects/sec-check/.git/config", ws), true);
    assert.equal(isPrivateRequestUrl("/workspace/profiles/demo/projects/sec-check", ws), true);
    assert.equal(isPrivateRequestUrl("/workspace/profiles/demo/projects", ws), true);
    assert.equal(isPrivateRequestUrl("/workspace/profiles", ws), true);
    assert.equal(isPrivateRequestUrl("/assets/studio/logo.txt", ws), false);

    // Symlink placed inside project assets pointing to private file must also be blocked
    fs.symlinkSync(
      path.join(ws, "local/secret.txt"),
      path.join(ws, "workspace/profiles/demo/projects/sec-check/assets/leak.txt"),
    );
    assert.equal(isPrivateRequestUrl("/workspace/profiles/demo/projects/sec-check/assets/leak.txt", ws), true);

    const server = await createServer({
      root: ws,
      configFile: false,
      cacheDir,
      plugins: [studioProjectsPlugin()],
      optimizeDeps: { noDiscovery: true, include: [] },
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      appType: "custom",
      logLevel: "silent",
    });

    try {
      // Private files return 403
      const priv = await invokeMiddleware(server, { url: "/workspace/profiles/demo/projects/sec-check/setup.json" });
      assert.equal(priv.status, 403);
      assert.match(priv.text, /private to the local project/);

      const privFs = await invokeMiddleware(server, {
        url: `/@fs${path.join(ws, "local/secret.txt")}`,
      });
      assert.equal(privFs.status, 403);

      // Public project asset still passes middleware cleanly
      const pubAsset = await invokeMiddleware(server, {
        url: "/workspace/profiles/demo/projects/sec-check/assets/sample.txt",
      });
      assert.notEqual(pubAsset.status, 403);

      // Helper API trust checks
      const noHeader = await invokeMiddleware(server, { url: "/__studio/projects" });
      assert.equal(noHeader.status, 403);

      const badHost = await invokeMiddleware(server, {
        url: "/__studio/projects",
        headers: { host: "evil.example:5173", "x-studio-request": "1" },
      });
      assert.equal(badHost.status, 403);

      const crossSite = await invokeMiddleware(server, {
        url: "/__studio/projects",
        headers: { "x-studio-request": "1", "sec-fetch-site": "cross-site" },
      });
      assert.equal(crossSite.status, 403);

      const okList = await invokeMiddleware(server, {
        url: "/__studio/projects",
        headers: { "x-studio-request": "1", "sec-fetch-site": "same-origin" },
      });
      assert.equal(okList.status, 200);
      assert.equal(JSON.parse(okList.text).projects[0].slug, "sec-check");

      // PUT without Origin -> 403; PUT with bad Content-Type -> 415
      const putNoOrigin = await invokeMiddleware(server, {
        method: "PUT",
        url: "/__studio/projects/sec-check/project.json",
        headers: { "x-studio-request": "1", "content-type": "application/json" },
        body: "{}",
      });
      assert.equal(putNoOrigin.status, 403);

      const putWrongCt = await invokeMiddleware(server, {
        method: "PUT",
        url: "/__studio/projects/sec-check/project.json",
        headers: {
          "x-studio-request": "1",
          origin: "http://127.0.0.1:5173",
          "content-type": "text/plain",
        },
        body: "{}",
      });
      assert.equal(putWrongCt.status, 415);
    } finally {
      await server.close();
    }
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
    fs.rmSync(cacheDir, { recursive: true, force: true });
  }
});

// Each way round the wall found in the 0.1.0 security review (Gemini 4 Neon in Google Antigravity, 2026-12-12) stays closed.
test("the private-file wall holds against /__studio/../, other letter case, profile extras, links and extensionless names", async () => {
  const ws = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ninode-wall-")));
  const outside = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ninode-outside-")));
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-wall-cache-"));
  const write = (rel, text) => {
    fs.mkdirSync(path.dirname(path.join(ws, rel)), { recursive: true });
    fs.writeFileSync(path.join(ws, rel), text);
  };
  try {
    write("src/products/demo/pack.ts", `export default { id: "demo", name: "Demo", version: "1.0.0", homeRoute: "home" };\n`);
    write("local/secret.txt", "TOP_SECRET_LOCAL");
    write("local/secret.ts", `export const secret = "TOP_SECRET_TS";\n`);
    write(".ninode/release.json", "{}");
    write("workspace/USER_PREFERENCES.md", "PRIVATE_PREFS");
    write("workspace/profiles/pics/app/pack.ts", `export default { id: "pics" };\n`);
    write("workspace/profiles/pics/sources/confidential-prd.md", "CONFIDENTIAL_PRD");
    write("workspace/profiles/pics/knowledge/app/notes.md", "PRIVATE_NOTES");
    write("workspace/profiles/pics/assets/ok.svg", "<svg xmlns='http://www.w3.org/2000/svg'/>");
    write("public/assets/studio/logo.txt", "public-ok");
    fs.writeFileSync(path.join(outside, "outside.json"), `{"leak":"OUTSIDE_ROOT"}`);
    fs.writeFileSync(path.join(outside, "outside.txt"), "OUTSIDE_ROOT");

    createProject(ws, "Sec Check", { product: "demo" });
    addProjectPage(ws, "sec-check", "Hero");
    write("workspace/profiles/demo/projects/sec-check/setup.json", `{"secretSetup":"PRIVATE_SETUP"}`);
    fs.symlinkSync(
      path.join(ws, "local/secret.ts"),
      path.join(ws, "workspace/profiles/demo/projects/sec-check/pages/new/extless.ts"),
    );
    fs.symlinkSync(path.join(outside, "outside.txt"), path.join(ws, "public/outside-link.txt"));
    fs.linkSync(path.join(ws, "local/secret.txt"), path.join(ws, "public/hard.txt"));
    fs.symlinkSync(outside, path.join(ws, "workspace/profiles/pics/assets/ext-dir"));
    fs.linkSync(path.join(ws, "local/secret.txt"), path.join(ws, "workspace/profiles/pics/assets/hard.json"));

    const priv = (url) => isPrivateRequestUrl(url, ws);
    // A /__studio/ prefix does not skip the check.
    assert.equal(priv("/__studio/../local/secret.txt"), true);
    assert.equal(priv("/__studio/../workspace/USER_PREFERENCES.md"), true);
    // Other letter case reaches the same files on macOS and Windows disks.
    assert.equal(priv("/Local/secret.txt"), true);
    assert.equal(priv("/Workspace/USER_PREFERENCES.md"), true);
    assert.equal(priv("/.Ninode/release.json"), true);
    assert.equal(priv("/workspace/profiles/demo/Projects/sec-check/setup.json"), true);
    assert.equal(priv("/WORKSPACE/PROFILES/DEMO/PROJECTS/SEC-CHECK/SETUP.JSON"), true);
    // Only a profile's app, design system and pictures are served.
    assert.equal(priv("/workspace/profiles/pics/sources/confidential-prd.md"), true);
    assert.equal(priv("/workspace/profiles/pics/knowledge/app/notes.md"), true);
    assert.equal(priv("/workspace/profiles/pics/app/pack.ts"), false);
    assert.equal(priv("/workspace/profiles/pics/assets/ok.svg"), false);
    // An address without its extension is judged by the file Vite would serve.
    assert.equal(priv("/workspace/profiles/demo/projects/sec-check/pages/new/extless"), true);
    assert.equal(priv("/workspace/profiles/demo/projects/sec-check/pages/new/hero"), false);
    // public/ holds only ordinary files.
    assert.equal(priv("/outside-link.txt"), true);
    assert.equal(priv("/hard.txt"), true);
    assert.equal(priv("/assets/studio/logo.txt"), false);

    const server = await createServer({
      root: ws,
      configFile: false,
      cacheDir,
      plugins: [browserProtection(), sourceAssets(), studioProjectsPlugin()],
      optimizeDeps: { noDiscovery: true, include: [] },
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      appType: "custom",
      logLevel: "silent",
    });
    try {
      for (const url of [
        "/__studio/../local/secret.txt",
        "/__studio/../workspace/profiles/demo/projects/sec-check/setup.json",
        "/Local/secret.txt",
        "/workspace/profiles/pics/sources/confidential-prd.md",
        "/workspace/profiles/demo/projects/sec-check/pages/new/extless",
        "/outside-link.txt",
      ]) {
        const res = await invokeMiddleware(server, { url });
        assert.equal(res.status, 403, url);
      }
      // A product's pictures: nothing through a linked folder or a hard-linked copy.
      for (const url of ["/assets/products/pics/ext-dir/outside.json", "/assets/products/pics/hard.json"]) {
        const res = await invokeMiddleware(server, { url });
        assert.doesNotMatch(res.text, /OUTSIDE_ROOT|TOP_SECRET/, url);
      }
      // Every response tells the browser: no framing by other sites, no guessing file types, no
      // loading these files from another site.
      const page = await invokeMiddleware(server, { url: "/assets/studio/logo.txt" });
      assert.equal(page.headers["x-content-type-options"], "nosniff");
      assert.equal(page.headers["cross-origin-resource-policy"], "same-origin");
      assert.equal(page.headers["referrer-policy"], "no-referrer");
      assert.match(page.headers["content-security-policy"], /frame-ancestors 'self'/);
      const refused = await invokeMiddleware(server, { url: "/Local/secret.txt" });
      assert.match(refused.headers["content-security-policy"], /frame-ancestors/);
      // A drawing gets the drawing rules however its address is spelled.
      for (const url of ["/assets/studio/x.svg", "/assets/studio/x.sv%67", "/assets/studio/x.%73vg", "/x.SVG"]) {
        const res = await invokeMiddleware(server, { url });
        assert.match(res.headers["content-security-policy"] ?? "", /sandbox/, url);
      }
      // An ordinary drawing is served, but can run no code.
      const svg = await invokeMiddleware(server, { url: "/assets/products/pics/ok.svg" });
      assert.equal(svg.status, 200);
      assert.equal(svg.headers["x-content-type-options"], "nosniff");
      assert.match(svg.headers["content-security-policy"], /sandbox/);
    } finally {
      await server.close();
    }
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
    fs.rmSync(outside, { recursive: true, force: true });
    fs.rmSync(cacheDir, { recursive: true, force: true });
  }
});

test("npm run preview carries the same browser protections", async () => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-preview-"));
  try {
    fs.mkdirSync(path.join(ws, "dist"));
    fs.writeFileSync(path.join(ws, "dist/index.html"), "<!doctype html><title>x</title>");
    fs.writeFileSync(path.join(ws, "dist/icon.svg"), "<svg xmlns='http://www.w3.org/2000/svg'/>");
    const server = await preview({
      root: ws,
      configFile: false,
      plugins: [browserProtection()],
      preview: { host: "127.0.0.1", port: 0, strictPort: false },
      logLevel: "silent",
    });
    try {
      const { port } = server.httpServer.address();
      const res = await fetch(`http://127.0.0.1:${port}/`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("x-content-type-options"), "nosniff");
      assert.match(res.headers.get("content-security-policy") ?? "", /frame-ancestors 'self'/);
      // A drawing reached by an encoded address is still sent with the drawing rules.
      for (const name of ["icon.svg", "icon.sv%67", "icon.%73vg"]) {
        const svg = await fetch(`http://127.0.0.1:${port}/${name}`);
        assert.equal(svg.headers.get("content-type"), "image/svg+xml", name);
        assert.match(svg.headers.get("content-security-policy") ?? "", /sandbox/, name);
      }
    } finally {
      await server.close();
    }
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test("the update call takes the same trust checks as the project helper and is never stored", async () => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-updates-"));
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-updates-cache-"));
  try {
    // No upstream: the check answers "inactive" and contacts nothing.
    fs.writeFileSync(path.join(ws, "release.config.json"), JSON.stringify({ version: "0.1.0", upstream: null }));
    const server = await createServer({
      root: ws,
      configFile: false,
      cacheDir,
      plugins: [updateCheck()],
      optimizeDeps: { noDiscovery: true, include: [] },
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      appType: "custom",
      logLevel: "silent",
    });
    try {
      const studio = { "x-studio-request": "1", "sec-fetch-site": "same-origin" };
      const ok = await invokeMiddleware(server, { url: "/__studio/updates", headers: studio });
      assert.equal(ok.status, 200);
      assert.equal(JSON.parse(ok.text).status, "inactive");
      assert.equal(ok.headers["cache-control"], "no-store");
      for (const headers of [
        {},
        { ...studio, "sec-fetch-site": "cross-site" },
        { ...studio, host: "evil.example:5173" },
        { ...studio, origin: "http://evil.example" },
      ]) {
        const res = await invokeMiddleware(server, { url: "/__studio/updates", headers });
        assert.equal(res.status, 403, JSON.stringify(headers));
      }
      const dismissCrossSite = await invokeMiddleware(server, {
        method: "POST",
        url: "/__studio/updates/dismiss",
        headers: { ...studio, "sec-fetch-site": "cross-site" },
      });
      assert.equal(dismissCrossSite.status, 403);
    } finally {
      await server.close();
    }
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
    fs.rmSync(cacheDir, { recursive: true, force: true });
  }
});

test("the second wall spells private folders by the real path too, and pictures need a folder at its own place", async () => {
  const real = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ninode-real-")));
  const linkParent = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-link-"));
  const linkedRoot = path.join(linkParent, "studio");
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-link-cache-"));
  try {
    fs.symlinkSync(real, linkedRoot);
    const config = studioProjectsPlugin().config({ root: linkedRoot });
    const deny = config.server.fs.deny;
    assert.ok(deny.includes(`${real}/local/**`), "real path spelled");
    assert.ok(deny.includes(`${linkedRoot}/local/**`), "given path spelled");

    // workspace/ is a link to another folder inside the root: its pictures are not served.
    fs.mkdirSync(path.join(real, "elsewhere/profiles/pics/app"), { recursive: true });
    fs.mkdirSync(path.join(real, "elsewhere/profiles/pics/assets"), { recursive: true });
    fs.writeFileSync(path.join(real, "elsewhere/profiles/pics/app/pack.ts"), "export default {};\n");
    fs.writeFileSync(path.join(real, "elsewhere/profiles/pics/assets/ok.json"), '{"reached":"LINKED"}');
    fs.symlinkSync(path.join(real, "elsewhere"), path.join(real, "workspace"));
    const server = await createServer({
      root: real,
      configFile: false,
      cacheDir,
      plugins: [sourceAssets()],
      optimizeDeps: { noDiscovery: true, include: [] },
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      appType: "custom",
      logLevel: "silent",
    });
    try {
      const res = await invokeMiddleware(server, { url: "/assets/products/pics/ok.json" });
      assert.doesNotMatch(res.text, /LINKED/);
    } finally {
      await server.close();
    }
  } finally {
    fs.rmSync(linkParent, { recursive: true, force: true });
    fs.rmSync(real, { recursive: true, force: true });
    fs.rmSync(cacheDir, { recursive: true, force: true });
  }
});
