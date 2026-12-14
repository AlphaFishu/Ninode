// Multi-phone responsive geometry checker (pure Node 22 + local Chrome CDP, zero external deps).
// Opens `?nosave=1` across the 4-corner phone stress matrix (smallest Android 360px, smallest iOS
// iPhone SE 375x667, largest iPhone Pro Max 440x956, plus XL text, dark mode and longest locale)
// and measures real rendered geometry: horizontal overflow, clipped text boxes, touch targets under
// OS minimums (44pt iOS / 48dp Android), and safe-area / bottom-bar collisions.
//
// Usage:
//   npm run check:responsive -- --product meridian-v2 [--project home-b] [--routes book,trips]
//     [--url http://127.0.0.1:5173] [--pseudo] [--out /tmp/responsive-report]
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const STRESS_CORNERS = [
  { id: "android-compact-xl", platform: "android", device: "galaxy-s24", deviceLabel: "Galaxy S24", textSize: "xl", textLabel: "XL", appearance: "light", localeMode: "default" },
  { id: "ios-se-xl", platform: "ios", device: "iphone-se", deviceLabel: "iPhone SE", textSize: "xl", textLabel: "XL", appearance: "light", localeMode: "default" },
  { id: "ios-promax-dark", platform: "ios", device: "iphone-17-pro-max", deviceLabel: "iPhone 17 Pro Max", textSize: "regular", textLabel: "R", appearance: "dark", localeMode: "default" },
  { id: "ios-standard-locale-xl", platform: "ios", device: "iphone-16", deviceLabel: "iPhone 16", textSize: "xl", textLabel: "XL", appearance: "light", localeMode: "longest" },
];

/** OS minimum interactive touch target (Apple HIG: 44pt, Material 3: 48dp). */
export const MIN_TOUCH_TARGET = { ios: 44, android: 48 };

const SAFE_SLUG = /^[a-z0-9][a-z0-9-]{0,79}$/i;
const SAFE_ROUTE = /^[a-z0-9][a-z0-9._-]{0,122}$/i;
const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);

/**
 * Ninode Studio is 100% local: refuse any non-loopback or non-http URL (no remote origins,
 * no file://, no credentials, no query/hash) before headless Chrome ever navigates to it.
 */
export function validateLocalBaseUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl));
  } catch {
    throw new Error(`Invalid --url "${rawUrl}": expected a local http://127.0.0.1:<port> URL.`);
  }
  if (parsed.protocol !== "http:") {
    throw new Error(`Refused --url "${rawUrl}": only local http:// loopback URLs are allowed.`);
  }
  if (!LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error(`Refused --url "${rawUrl}": host "${parsed.hostname}" is not local loopback.`);
  }
  if (parsed.username || parsed.password) {
    throw new Error(`Refused --url "${rawUrl}": credentials in URL are not allowed.`);
  }
  if (parsed.search || parsed.hash || (parsed.pathname && parsed.pathname !== "/")) {
    throw new Error(`Refused --url "${rawUrl}": pass only origin (http://127.0.0.1:<port>).`);
  }
  return parsed.origin;
}

/** Validates a route name so it can never traverse out of `outDir` when naming screenshots. */
export function validateSafeRoute(route) {
  const s = String(route ?? "").trim();
  if (!SAFE_ROUTE.test(s) || s.includes("..")) {
    throw new Error(`Refused unsafe route identifier "${s}".`);
  }
  return s;
}

/** Writes a file strictly inside `realOutDir`, refusing symlinks and path escapes. */
export function writeSafeOutFile(realOutDir, fileName, content) {
  if (!fileName || fileName.includes("/") || fileName.includes("\\") || fileName.includes("..")) {
    throw new Error(`Refused unsafe output filename "${fileName}".`);
  }
  const dst = path.join(realOutDir, fileName);
  if (!dst.startsWith(realOutDir + path.sep)) {
    throw new Error(`Output file escapes report directory: "${fileName}".`);
  }
  const existing = fs.lstatSync(dst, { throwIfNoEntry: false });
  if (existing && (existing.isSymbolicLink() || !existing.isFile())) {
    throw new Error(`Refusing to overwrite symlink or non-regular file: "${dst}".`);
  }
  fs.writeFileSync(dst, content);
}

/**
 * Pure threshold analyzer for measured screen geometry. Exported so unit tests can verify every
 * responsive failure rule deterministically without launching a browser.
 */
export function analyzeResponsiveMetrics(snapshot) {
  const errors = [];
  const warnings = [];
  const minTouch = MIN_TOUCH_TARGET[snapshot.platform === "android" ? "android" : "ios"];
  const label = `${snapshot.route} [${snapshot.corner}]`;

  if (snapshot.viewportOverflowPx > 2) {
    errors.push(
      `${label}: horizontal overflow of ${Math.round(snapshot.viewportOverflowPx)}px on ${snapshot.device} (${snapshot.viewportWidth}px wide).`,
    );
  }
  for (const item of snapshot.overflowingBlocks ?? []) {
    if (item.overflowPx > 2) {
      errors.push(`${label}: element "${item.selector}" overflows horizontally by ${Math.round(item.overflowPx)}px.`);
    }
  }
  for (const item of snapshot.clippedText ?? []) {
    if (item.clippedPx > 3) {
      errors.push(
        `${label}: text "${item.text}" (${item.selector}) is clipped vertically by ${Math.round(item.clippedPx)}px.`,
      );
    }
  }
  for (const item of snapshot.safeAreaCollisions ?? []) {
    errors.push(`${label}: "${item.selector}" collides with ${item.zone} (${item.detail}).`);
  }
  for (const item of snapshot.smallTouchTargets ?? []) {
    if (item.width < minTouch || item.height < minTouch) {
      warnings.push(
        `${label}: touch target "${item.label || item.selector}" is ${Math.round(item.width)}x${Math.round(item.height)}px (below ${minTouch}px ${snapshot.platform} minimum).`,
      );
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p)) ?? null;
}

async function waitForJson(url, timeoutMs = 10_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
    } catch {
      // retry until Chrome / Vite is ready
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

class CdpSession {
  constructor(ws) {
    this.ws = ws;
    this.seq = 1;
    this.pending = new Map();
    ws.addEventListener("message", (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }
  static async connect(wsUrl) {
    const ws = new WebSocket(wsUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener("open", resolve, { once: true });
      ws.addEventListener("error", (e) => reject(new Error(`CDP WebSocket error: ${e.message ?? e}`)), { once: true });
    });
    return new CdpSession(ws);
  }
  send(method, params = {}) {
    const id = this.seq++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    }
    return res.result?.value;
  }
  close() {
    this.ws.close();
  }
}

const MEASURE_EXPR = `(function(pseudo) {
  const vp = document.querySelector(".device-canvas:not(.device-canvas--following) .device-viewport");
  const scroller = vp?.querySelector("[data-scroll-viewport]");
  if (!vp || !scroller) return { missing: true };

  if (pseudo) {
    const walker = document.createTreeWalker(scroller, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) {
      if (n.textContent && n.textContent.trim().length >= 3 && !n.parentElement?.closest("script,style,svg")) {
        nodes.push(n);
      }
    }
    for (const node of nodes) {
      const raw = node.textContent;
      if (!raw.includes("⟦")) {
        const extra = Math.max(2, Math.round(raw.trim().length * 0.4));
        node.textContent = raw.trim() + " " + "x".repeat(extra) + "⟦";
      }
    }
  }

  const vpRect = vp.getBoundingClientRect();
  const scRect = scroller.getBoundingClientRect();
  const scale = vpRect.width / (vp.offsetWidth || vpRect.width || 1);
  const toPt = (px) => px / (scale || 1);
  const viewportOverflowPx = Math.max(0, scroller.scrollWidth - scroller.clientWidth);

  const overflowingBlocks = [];
  const clippedText = [];
  const smallTouchTargets = [];
  const safeAreaCollisions = [];

  const describe = (el) => {
    const tag = el.tagName.toLowerCase();
    const cls = typeof el.className === "string" && el.className.trim()
      ? "." + el.className.trim().split(/\\s+/).slice(0, 2).join(".")
      : "";
    return tag + cls;
  };

  for (const el of scroller.querySelectorAll("*")) {
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) continue;

    // 1. Non-scrollable horizontal overflow beyond phone viewport
    const ox = style.overflowX;
    if (ox !== "auto" && ox !== "scroll" && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0) {
      if (rect.right > scRect.right + 2) {
        overflowingBlocks.push({ selector: describe(el), overflowPx: el.scrollWidth - el.clientWidth });
      }
    }

    // 2. Vertically clipped text inside overflow:hidden boxes (ignoring deliberate line-clamp)
    const hasClamp = style.webkitLineClamp && style.webkitLineClamp !== "none" && style.webkitLineClamp !== "0";
    if (
      style.overflowY === "hidden" &&
      !hasClamp &&
      style.textOverflow !== "ellipsis" &&
      el.childElementCount === 0 &&
      el.textContent &&
      el.textContent.trim().length > 0 &&
      el.scrollHeight > el.clientHeight + 3
    ) {
      clippedText.push({
        selector: describe(el),
        text: el.textContent.trim().slice(0, 40),
        clippedPx: el.scrollHeight - el.clientHeight,
      });
    }

    // 3. Small interactive touch targets
    const interactive = el.matches("button, a[href], input:not([type=hidden]), select, textarea, [role=button]");
    if (interactive && !el.disabled) {
      const w = toPt(rect.width);
      const h = toPt(rect.height);
      if (w < 48 || h < 48) {
        smallTouchTargets.push({
          selector: describe(el),
          label: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 32),
          width: w,
          height: h,
        });
      }
    }
  }

  // 4. Bottom bar vs content check: interactive button clipped off viewport right edge
  const bottomBar = vp.querySelector(".device-page-bottom");
  if (bottomBar) {
    const bRect = bottomBar.getBoundingClientRect();
    if (bRect.height > 0 && bRect.bottom > vpRect.bottom + 2) {
      safeAreaCollisions.push({
        selector: ".device-page-bottom",
        zone: "bottom viewport edge",
        detail: "extends " + Math.round(toPt(bRect.bottom - vpRect.bottom)) + "px past phone bottom",
      });
    }
  }

  return {
    missing: false,
    viewportWidth: vp.offsetWidth,
    viewportOverflowPx,
    overflowingBlocks: overflowingBlocks.slice(0, 10),
    clippedText: clippedText.slice(0, 10),
    smallTouchTargets: smallTouchTargets.slice(0, 15),
    safeAreaCollisions,
  };
})`;

export async function runResponsiveCheck({
  rootDir,
  baseUrl,
  product = "meridian-v2",
  project = null,
  routes = [],
  pseudo = false,
  outDir = null,
}) {
  const chromeBin = findChromeBinary();
  if (!chromeBin) {
    throw new Error("No Chrome/Chromium binary found (set CHROME_PATH or install Google Chrome).");
  }
  if (!SAFE_SLUG.test(String(product))) {
    throw new Error(`Refused unsafe --product "${product}".`);
  }
  if (project !== null && !SAFE_SLUG.test(String(project))) {
    throw new Error(`Refused unsafe --project "${project}".`);
  }
  const safeRoutes = routes.map((r) => validateSafeRoute(r));

  let viteProc = null;
  let targetUrl = baseUrl ? validateLocalBaseUrl(baseUrl) : null;
  if (!targetUrl) {
    const port = 5260 + Math.floor(Math.random() * 200);
    targetUrl = `http://127.0.0.1:${port}`;
    viteProc = spawn(
      process.execPath,
      [path.join(rootDir, "node_modules/vite/bin/vite.js"), "--host", "127.0.0.1", "--port", String(port), "--strictPort"],
      { cwd: rootDir, stdio: "ignore" },
    );
    await waitForJson(`${targetUrl}/__studio/projects`, 15_000).catch(async () => {
      // Fall back to waiting for index HTML
      const deadline = Date.now() + 15_000;
      while (Date.now() < deadline) {
        try {
          const r = await fetch(targetUrl);
          if (r.ok) return;
        } catch {
          // wait
        }
        await new Promise((r) => setTimeout(r, 200));
      }
      throw new Error(`Vite dev server failed to start at ${targetUrl}`);
    });
  }

  const cdpPort = 9300 + Math.floor(Math.random() * 300);
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-chrome-"));
  const chrome = spawn(
    chromeBin,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-first-run",
      "--no-default-browser-check",
      `--user-data-dir=${userDataDir}`,
      `--remote-debugging-port=${cdpPort}`,
      "--window-size=1440,1080",
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  let session = null;
  try {
    const targets = await waitForJson(`http://127.0.0.1:${cdpPort}/json/list`, 10_000);
    const pageTarget = targets.find((t) => t.type === "page") ?? targets[0];
    if (!pageTarget?.webSocketDebuggerUrl) throw new Error("Chrome CDP returned no page target.");
    session = await CdpSession.connect(pageTarget.webSocketDebuggerUrl);
    await session.send("Page.enable");
    await session.send("Runtime.enable");

    const params = new URLSearchParams({ product, nosave: "1" });
    if (project) params.set("project", project);
    const firstHash = safeRoutes[0] ? `#/${safeRoutes[0]}` : "";
    await session.send("Page.navigate", { url: `${targetUrl}/?${params}${firstHash}` });

    // Wait for studio phone viewport to mount
    for (let i = 0; i < 40; i++) {
      const ready = await session.eval(`Boolean(document.querySelector(".device-viewport [data-scroll-viewport]"))`);
      if (ready) break;
      await new Promise((r) => setTimeout(r, 200));
    }

    const discoveredRoutes = safeRoutes.length
      ? safeRoutes
      : [
          validateSafeRoute(
            (await session.eval(`(location.hash || "").replace(/^#\\//, "") || "home"`)),
          ),
        ];

    let realOutDir = null;
    if (outDir) {
      const absOut = path.resolve(outDir);
      const outStat = fs.lstatSync(absOut, { throwIfNoEntry: false });
      if (outStat && (outStat.isSymbolicLink() || !outStat.isDirectory())) {
        throw new Error(`Refusing symlink or non-directory --out path: "${absOut}".`);
      }
      fs.mkdirSync(absOut, { recursive: true });
      realOutDir = fs.realpathSync.native(absOut);
    }
    const results = [];

    let currentOsAppearance = "light";
    const applyStudioCorner = async (corner) => {
      // 1. Switch real phone model (and its OS platform + real safe-area insets) via DeviceSizePicker
      await session.eval(`(async function() {
        const trigger = document.querySelector('[aria-label="Phone model and resolution"]');
        if (trigger) {
          trigger.click();
          await new Promise((r) => setTimeout(r, 120));
          const wanted = ${JSON.stringify(corner.deviceLabel)}.toLowerCase();
          const opts = [...document.querySelectorAll('[role="option"], .ui-select-opt, .ui-select-menu button')];
          const match = opts.find((el) => (el.textContent || "").toLowerCase().includes(wanted));
          if (match) match.click();
          else document.body.click();
        }
      })()`);
      await new Promise((r) => setTimeout(r, 180));

      // 2. Switch real accessibility text size (R / L / XL) when the DS declares steps
      await session.eval(`(function() {
        const group = document.querySelector('[aria-label="Phone text size"]');
        if (!group) return;
        const buttons = [...group.querySelectorAll("button")];
        const target = buttons.find((b) => (b.textContent || "").trim().toLowerCase() === ${JSON.stringify(corner.textLabel)}.toLowerCase())
          || (buttons.length ? (${JSON.stringify(corner.textSize)} === "xl" ? buttons[buttons.length - 1] : buttons[0]) : null);
        target?.click();
      })()`);

      // 3. Switch real app language (default = first, longest = last / longest-copy locale such as German)
      await session.eval(`(async function() {
        const group = document.querySelector('[aria-label="App language"]');
        if (!group) return;
        const segBtns = [...group.querySelectorAll("button")];
        if (segBtns.length > 1) {
          const btn = ${JSON.stringify(corner.localeMode)} === "longest" ? segBtns[segBtns.length - 1] : segBtns[0];
          btn?.click();
        } else if (group.tagName === "BUTTON") {
          group.click();
          await new Promise((r) => setTimeout(r, 100));
          const opts = [...document.querySelectorAll('[role="option"], .ui-select-opt')];
          const pick = ${JSON.stringify(corner.localeMode)} === "longest" ? opts[opts.length - 1] : opts[0];
          pick?.click();
        }
      })()`);

      // 4. Switch real OS appearance (Light / Dark) via Settings › Device & OS only when changed
      if (corner.appearance !== currentOsAppearance) {
        await session.eval(`(async function() {
          const openBtn = document.querySelector('[aria-label="Open Settings"]');
          if (openBtn) {
            openBtn.click();
            await new Promise((r) => setTimeout(r, 140));
          }
          const devTab = [...document.querySelectorAll('[role="tab"], button')].find((b) =>
            /Device\\s*&\\s*OS/i.test(b.textContent || ""),
          );
          devTab?.click();
          await new Promise((r) => setTimeout(r, 120));
          const apGroup = document.querySelector('[aria-label="Phone appearance"]');
          if (apGroup) {
            const btn = [...apGroup.querySelectorAll("button")].find((b) =>
              (b.textContent || "").trim().toLowerCase() === ${JSON.stringify(corner.appearance)},
            );
            btn?.click();
            await new Promise((r) => setTimeout(r, 100));
          }
          const closeBtn = document.querySelector('[aria-label*="Hide Settings"], [aria-label*="Close Settings"], [aria-label="Close"], .studio-drawer-head button');
          if (closeBtn) closeBtn.click();
          else window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        })()`);
        currentOsAppearance = corner.appearance;
      }
      await new Promise((r) => setTimeout(r, 220));
    };

    for (const route of discoveredRoutes) {
      const url = `${targetUrl}/?${params}#/${route}`;
      await session.send("Page.navigate", { url });
      await new Promise((r) => setTimeout(r, 450));

      for (const corner of STRESS_CORNERS) {
        await applyStudioCorner(corner);
        const raw = await session.eval(`${MEASURE_EXPR}(${JSON.stringify(pseudo)})`);
        const snapshot = {
          route,
          corner: corner.id,
          platform: corner.platform,
          device: corner.device,
          textSize: corner.textSize,
          appearance: corner.appearance,
          ...raw,
        };
        const verdict = analyzeResponsiveMetrics(snapshot);
        results.push({ snapshot, verdict });

        if (realOutDir) {
          const shot = await session.send("Page.captureScreenshot", { format: "png" });
          writeSafeOutFile(realOutDir, `${route}--${corner.id}.png`, Buffer.from(shot.data, "base64"));
        }
      }
    }

    if (realOutDir) {
      writeSafeOutFile(realOutDir, "report.json", JSON.stringify(results, null, 2));
    }
    return {
      ok: results.every((r) => r.verdict.ok),
      results,
      errors: results.flatMap((r) => r.verdict.errors),
      warnings: results.flatMap((r) => r.verdict.warnings),
    };
  } finally {
    session?.close();
    const waitExit = (proc) =>
      proc && proc.exitCode === null
        ? new Promise((resolve) => {
            const t = setTimeout(resolve, 1500);
            proc.once("exit", () => {
              clearTimeout(t);
              resolve();
            });
            proc.kill("SIGTERM");
          })
        : Promise.resolve();
    await Promise.all([waitExit(chrome), waitExit(viteProc)]);
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    } catch {
      // macOS Chrome background helper may still hold a transient lock in /tmp
    }
  }
}

function parseArgs(argv) {
  const opts = { product: "meridian-v2", project: null, routes: [], baseUrl: null, pseudo: false, outDir: null };
  const nextVal = (flag, idx) => {
    const val = argv[idx + 1];
    if (!val || val.startsWith("--")) throw new Error(`Missing value for ${flag}.`);
    return val;
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--product") opts.product = nextVal(a, i++);
    else if (a === "--project") opts.project = nextVal(a, i++);
    else if (a === "--routes") opts.routes = nextVal(a, i++).split(",").map((s) => s.trim()).filter(Boolean);
    else if (a === "--url") opts.baseUrl = nextVal(a, i++);
    else if (a === "--pseudo") opts.pseudo = true;
    else if (a === "--out") opts.outDir = nextVal(a, i++);
  }
  return opts;
}

function isDirectCliRun() {
  if (!process.argv[1]) return false;
  try {
    return (
      fs.realpathSync.native(path.resolve(process.argv[1])) ===
      fs.realpathSync.native(fileURLToPath(import.meta.url))
    );
  } catch {
    return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
  }
}

if (isDirectCliRun()) {
  const rootDir = fileURLToPath(new URL("..", import.meta.url));
  const opts = parseArgs(process.argv.slice(2));
  const report = await runResponsiveCheck({ rootDir, ...opts });
  for (const w of report.warnings) console.warn("WARN:", w);
  if (!report.ok) {
    for (const e of report.errors) console.error("ERROR:", e);
    process.exit(1);
  }
  console.log(
    `Responsive check passed (${report.results.length} screen/corner check(s), ${report.warnings.length} touch-target warning(s)).`,
  );
}
