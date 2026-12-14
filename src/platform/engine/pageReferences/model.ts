import type { PageReferenceModel, PageRegistration } from "../../app/types";

export const PAGE_REF_PRESET_MAX = 7;
export const PAGE_REF_STATE_MAX = 31;
export const PAGE_REF_JOURNEY_MAX = 7;
export const PAGE_REF_PRESENTATION_MAX = 1023;
export const PAGE_REF_ENTRY_MAX = 255;
export const PAGE_REF_FLAG_MAX = 1;
export const PAGE_REF_CASE_LIMIT = 1 << 30; // 2^30 = 1073741824

const PAGE_ID_PATTERN = /^[0-9A-F]{4}$/;
const FULL_REF_PATTERN = /^([0-9A-F]{4})-([0-9A-Z]{6})$/;

// Pure FIPS 180-4 SHA-256 (UTF-8 input) so page ID derivation works identically
// and synchronously in both browsers and Node without async WebCrypto plumbing.
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256Hex(message: string): string {
  const bytes = new TextEncoder().encode(message);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 =
        ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^
        ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^
        (w[i - 15] >>> 3);
      const s1 =
        ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^
        ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^
        (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((n) => n.toString(16).padStart(8, "0"))
    .join("");
}

export function derivePageId(productId: string, routeId: string): string {
  return sha256Hex(`ninode-page-reference-v1:${productId}:${routeId}`)
    .slice(0, 4)
    .toUpperCase();
}

// --- Where a page lives: source, then project, then the page ---------------------------------
// A whole reference reads SSSS-JJJJJJ-PPPP-CCCCCC: which product (source), which branch of it
// (project, or MASTER for the product itself), then the page and its case exactly as before.
// The page part never changed, so every reference made before the scope existed is still the
// tail of its new one and still decodes on its own.

/** Master's place in the project part: readable, and never a hash (the hash is hex only). */
export const MASTER_PROJECT_ID = "MASTER";
const SCOPED_PATTERN = /^([0-9A-F]{4})-(MASTER|[0-9A-F]{6})-(.+)$/;

export function deriveSourceId(productId: string): string {
  return sha256Hex(`ninode-source-v1:${productId}`).slice(0, 4).toUpperCase();
}

export function deriveProjectId(productId: string, projectSlug: string): string {
  return sha256Hex(`ninode-project-v1:${productId}:${projectSlug}`).slice(0, 6).toUpperCase();
}

/** Put the source and the project (null for Master) in front of a page reference. */
export function scopePageReference(
  productId: string,
  projectSlug: string | null,
  page: string,
): string {
  const project = projectSlug ? deriveProjectId(productId, projectSlug) : MASTER_PROJECT_ID;
  return `${deriveSourceId(productId)}-${project}-${page}`;
}

/** Take a reference apart. One made before the scope existed has no source and no project. */
export function splitPageReference(input: string): {
  source: string | null;
  project: string | null;
  page: string;
} {
  const core = input.split("@", 1)[0];
  const match = SCOPED_PATTERN.exec(core);
  return match
    ? { source: match[1], project: match[2], page: match[3] }
    : { source: null, project: null, page: core };
}

/**
 * Active visual & environment context appended optionally to a Page Reference (`SSSS-JJJJJJ-PPPP-CCCCCC@<view>`).
 * Keeps the 30-bit page case untouched and permanent while letting a copied Page ID capture the exact
 * phone, OS, language, text size, appearance, offline state, extra conditions and section states.
 */
export interface PageViewContext {
  platform: "ios" | "android";
  device: string;
  locale: string;
  textSize: string;
  appearance: "light" | "dark";
  offline?: boolean;
  conditions?: Record<string, string>;
  sections?: Record<string, string>;
}

const SAFE_TOKEN = /^[a-zA-Z0-9_-]{1,40}$/;
const FORBIDDEN_MAP_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const MAX_VIEW_CONTEXT_LEN = 512;
const MAX_VIEW_PAIRS = 20;

function isSafeMapKey(key: string): boolean {
  return SAFE_TOKEN.test(key) && !FORBIDDEN_MAP_KEYS.has(key);
}

function cleanPairs(map?: Record<string, string>): [string, string][] {
  if (!map) return [];
  return Object.entries(map)
    .filter(([k, v]) => isSafeMapKey(k) && SAFE_TOKEN.test(v))
    .slice(0, MAX_VIEW_PAIRS)
    .sort(([a], [b]) => a.localeCompare(b));
}

export function formatPageViewContext(ctx: PageViewContext): string {
  const parts = [ctx.platform, ctx.device, ctx.locale, ctx.textSize, ctx.appearance];
  if (ctx.offline) parts.push("offline");
  const conds = cleanPairs(ctx.conditions);
  if (conds.length) parts.push(`c=${conds.map(([k, v]) => `${k}:${v}`).join(",")}`);
  const secs = cleanPairs(ctx.sections);
  if (secs.length) parts.push(`s=${secs.map(([k, v]) => `${k}:${v}`).join(",")}`);
  return parts.join(".");
}

export function appendPageViewContext(reference: string, ctx: PageViewContext): string {
  return `${reference}@${formatPageViewContext(ctx)}`;
}

export function parsePageViewContext(input: string): PageViewContext | null {
  if (typeof input !== "string" || input.length > MAX_VIEW_CONTEXT_LEN) return null;
  const at = input.indexOf("@");
  if (at < 0) return null;
  const raw = input.slice(at + 1).trim();
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length < 5 || parts.length > 16) return null;
  const [platform, device, locale, textSize, appearance, ...rest] = parts;
  if (platform !== "ios" && platform !== "android") return null;
  if (appearance !== "light" && appearance !== "dark") return null;
  if (!SAFE_TOKEN.test(device) || !SAFE_TOKEN.test(locale) || !SAFE_TOKEN.test(textSize)) return null;
  const out: PageViewContext = { platform, device, locale, textSize, appearance };
  for (const seg of rest) {
    if (seg === "offline") {
      out.offline = true;
    } else if (seg.startsWith("c=") || seg.startsWith("s=")) {
      const pairs: Record<string, string> = Object.create(null);
      for (const pair of seg.slice(2).split(",").slice(0, MAX_VIEW_PAIRS)) {
        const [k, v] = pair.split(":");
        if (k && v && isSafeMapKey(k) && SAFE_TOKEN.test(v)) pairs[k] = v;
      }
      if (Object.keys(pairs).length) {
        if (seg.startsWith("c=")) out.conditions = { ...pairs };
        else out.sections = { ...pairs };
      }
    }
  }
  return out;
}

/**
 * A project's own pages are not in the product's registry. Their id is derived from the route
 * the same way, and their entry code is 0: arriving from one reads as a direct entry.
 */
export function withProjectPages(
  model: PageReferenceModel,
  productId: string,
  pages: readonly { route: string; file?: string }[],
): PageReferenceModel {
  const added: PageRegistration[] = [];
  for (const { route, file } of pages) {
    if (model.registry.pages.some((entry) => entry.route === route)) continue;
    const id = derivePageId(productId, route);
    if ([...model.registry.pages, ...added].some((entry) => entry.id === id)) {
      throw new Error(`Page ID ${id} of project page "${route}" is already taken in ${productId}.`);
    }
    added.push({ id, entryCode: 0, route, flow: "project", file: file ?? "" });
  }
  return added.length
    ? { ...model, registry: { ...model.registry, pages: [...model.registry.pages, ...added] } }
    : model;
}

export interface PageCaseInput {
  preset: number;
  state: number;
  journey: number;
  presentation: number;
  entryCode: number;
  flag: number;
}

export function assertCaseBounds(input: PageCaseInput): void {
  const check = (name: string, value: number, max: number) => {
    if (!Number.isInteger(value) || value < 0 || value > max) {
      throw new Error(
        `Page reference ${name} (${value}) is outside 0..${max}; an explicit new codec version is required.`,
      );
    }
  };
  check("preset", input.preset, PAGE_REF_PRESET_MAX);
  check("state", input.state, PAGE_REF_STATE_MAX);
  check("journey", input.journey, PAGE_REF_JOURNEY_MAX);
  check("presentation", input.presentation, PAGE_REF_PRESENTATION_MAX);
  check("entryCode", input.entryCode, PAGE_REF_ENTRY_MAX);
  check("flag", input.flag, PAGE_REF_FLAG_MAX);
}

export function encodePageCase(input: PageCaseInput): string {
  assertCaseBounds(input);
  const packed =
    ((input.preset & 0x7) |
      ((input.state & 0x1f) << 3) |
      ((input.journey & 0x7) << 8) |
      ((input.presentation & 0x3ff) << 11) |
      ((input.entryCode & 0xff) << 21) |
      ((input.flag & 0x1) << 29)) >>>
    0;
  return packed.toString(36).toUpperCase().padStart(6, "0");
}

export function decodePageCase(code: string): PageCaseInput {
  if (!/^[0-9A-Z]{6}$/.test(code)) {
    throw new Error(`Invalid page reference case code: ${code}`);
  }
  const value = Number.parseInt(code, 36);
  if (!Number.isSafeInteger(value) || value < 0 || value >= PAGE_REF_CASE_LIMIT) {
    throw new Error(`Page reference case value out of 30-bit range: ${code}`);
  }
  const decoded: PageCaseInput = {
    preset: value & 0x7,
    state: (value >>> 3) & 0x1f,
    journey: (value >>> 8) & 0x7,
    presentation: (value >>> 11) & 0x3ff,
    entryCode: (value >>> 21) & 0xff,
    flag: (value >>> 29) & 0x1,
  };
  if (encodePageCase(decoded) !== code) {
    throw new Error(`Non-canonical page reference case code: ${code}`);
  }
  return decoded;
}

export function encodePageReference(
  model: PageReferenceModel,
  params: {
    route: string;
    presetId: string;
    stateId: string;
    journeyId: string;
    presentationId: string;
    previousRoute: string | null;
    flag?: boolean;
  },
): string | null {
  const page = model.registry.pages.find((entry) => entry.route === params.route);
  if (!page) return null;
  const preset = model.presetCodes[params.presetId] ?? 0;
  const state = model.stateCodes[params.stateId] ?? 0;
  const journey = model.journeyCodes[params.journeyId] ?? 0;
  const presentation = model.presentationCodes[params.presentationId] ?? 0;
  const prevPage = params.previousRoute
    ? model.registry.pages.find((entry) => entry.route === params.previousRoute)
    : undefined;
  const entryCode = prevPage ? prevPage.entryCode : 0;
  const flag = params.flag ? 1 : 0;
  return `${page.id}-${encodePageCase({ preset, state, journey, presentation, entryCode, flag })}`;
}

export interface DecodedPageReference {
  page: PageRegistration;
  raw: string;
  case?: {
    preset: string;
    state: string;
    journey: string;
    presentation: string;
    origin: PageRegistration | "direct";
    flag: boolean;
  };
}

function reverseLookup(table: Record<string, number>, code: number, label: string): string {
  const found = Object.entries(table).find(([, value]) => value === code);
  if (!found) throw new Error(`Unknown ${label} code: ${code}`);
  return found[0];
}

export function decodePageReference(
  model: PageReferenceModel,
  input: string,
): DecodedPageReference {
  if (typeof input !== "string" || input !== input.trim()) {
    throw new Error("Page reference must not contain leading or trailing whitespace.");
  }
  if (PAGE_ID_PATTERN.test(input)) {
    const page = model.registry.pages.find((entry) => entry.id === input);
    if (!page) throw new Error(`Unknown page ID: ${input}`);
    return { page, raw: input };
  }
  const match = FULL_REF_PATTERN.exec(input);
  if (!match) throw new Error(`Malformed page reference: ${input}`);
  const [, pageId, casePart] = match;
  const page = model.registry.pages.find((entry) => entry.id === pageId);
  if (!page) throw new Error(`Unknown page ID: ${pageId}`);

  const bits = decodePageCase(casePart);
  const preset = reverseLookup(model.presetCodes, bits.preset, "preset");
  const state = reverseLookup(model.stateCodes, bits.state, "page state");
  const journey = reverseLookup(model.journeyCodes, bits.journey, "journey outcome");
  const presentation = reverseLookup(
    model.presentationCodes,
    bits.presentation,
    "presentation",
  );
  let origin: PageRegistration | "direct" = "direct";
  if (bits.entryCode !== 0) {
    const originPage = model.registry.pages.find((entry) => entry.entryCode === bits.entryCode);
    if (!originPage) throw new Error(`Unknown origin entry code: ${bits.entryCode}`);
    origin = originPage;
  }
  const flag = bits.flag === 1;
  const reencoded = encodePageReference(model, {
    route: page.route,
    presetId: preset,
    stateId: state,
    journeyId: journey,
    presentationId: presentation,
    previousRoute: origin === "direct" ? null : origin.route,
    flag,
  });
  if (reencoded !== input) {
    throw new Error(`Page reference failed canonical round-trip check: ${input}`);
  }
  return {
    page,
    raw: input,
    case: { preset, state, journey, presentation, origin, flag },
  };
}

export function assertNextEntryCode(pages: readonly PageRegistration[]): number {
  const max = pages.reduce((acc, p) => Math.max(acc, p.entryCode), 0);
  const next = max + 1;
  if (next > PAGE_REF_ENTRY_MAX) {
    throw new Error(
      `Page entry code ${next} exceeds maximum (${PAGE_REF_ENTRY_MAX}). Introduce an explicit new page-reference codec version.`,
    );
  }
  return next;
}
