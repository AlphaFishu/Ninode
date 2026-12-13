// Browser protections on every response of the studio's local server (`npm run dev` and
// `npm run preview`), so another website cannot frame the studio or read its files as pictures or
// scripts. Checked by tests/studio-preview-security.test.mjs; recorded in .md/workbench/security.md.
//
// Deliberately not set: rules that limit where a page may fetch or load from. A designer's own app
// may show pictures or fonts from the web, and an app someone else made is code to review before it
// runs at all (SECURITY.md), since the same code also runs in the studio's checks.

/**
 * Frames: only the studio itself and the preview panes of VS Code-based editors (VS Code, Cursor,
 * Antigravity), which show a local page inside their own window. No website can frame it.
 */
const FRAME_ANCESTORS = "frame-ancestors 'self' vscode-webview: vscode-file:";

export const PAGE_POLICY = `${FRAME_ANCESTORS}; base-uri 'self'; object-src 'none'`;
/**
 * A drawing (SVG), or any other document a browser can run code in apart from the studio's own
 * pages (XML, XHTML), opened on its own runs no code and loads nothing.
 */
export const SVG_POLICY = `default-src 'none'; style-src 'unsafe-inline'; sandbox; ${FRAME_ANCESTORS}`;
/** File endings of such documents. */
const ACTIVE_DOCUMENT = /\.(svgz?|xml|xhtml|xht|xsl|xslt)$/;

/** The address's path as the file servers read it: decoded (`.sv%67` is `.svg`), any case. */
function decodedPath(url) {
  let pathname = (url ?? "").split(/[?#]/, 1)[0];
  for (let i = 0; i < 3; i++) {
    let decoded;
    try {
      decoded = decodeURIComponent(pathname);
    } catch {
      break;
    }
    if (decoded === pathname) break;
    pathname = decoded;
  }
  return pathname.toLowerCase();
}

/** Sent as a drawing or an XML document: image/svg+xml, text/xml, application/xml, application/…+xml. */
const isActiveType = (value) =>
  /^\s*(image\/svg\+xml|text\/xml|application\/([\w.-]+\+)?xml)\s*(;|$)/i.test(
    String(Array.isArray(value) ? value[0] : (value ?? "")),
  );

/** The value of `name` in headers given as an object, a flat [name, value, …] list or [name, value] pairs. */
function headerIn(headers, name) {
  if (Array.isArray(headers)) {
    if (headers.length && Array.isArray(headers[0])) {
      return headers.find((pair) => String(pair[0]).toLowerCase() === name)?.[1];
    }
    for (let i = 0; i + 1 < headers.length; i += 2) {
      if (String(headers[i]).toLowerCase() === name) return headers[i + 1];
    }
    return undefined;
  }
  const key = headers && typeof headers === "object" && Object.keys(headers).find((k) => k.toLowerCase() === name);
  return key ? headers[key] : undefined;
}

/** Put the drawing policy in place of any policy the headers carry. */
function replacePolicy(headers) {
  if (Array.isArray(headers)) {
    if (headers.length && Array.isArray(headers[0])) {
      for (const pair of headers) if (String(pair[0]).toLowerCase() === "content-security-policy") pair[1] = SVG_POLICY;
    } else {
      for (let i = 0; i + 1 < headers.length; i += 2) {
        if (String(headers[i]).toLowerCase() === "content-security-policy") headers[i + 1] = SVG_POLICY;
      }
    }
  } else if (headers && typeof headers === "object") {
    for (const key of Object.keys(headers)) {
      if (key.toLowerCase() === "content-security-policy") headers[key] = SVG_POLICY;
    }
  }
}

/**
 * Whatever the address looked like, a response sent as a drawing or an XML document leaves with
 * the drawing rules: checked when the headers go out, which every response passes through, in
 * whatever form the headers are given.
 */
function guardSvgResponses(res) {
  const writeHead = res.writeHead;
  if (typeof writeHead !== "function") return;
  res.writeHead = function (statusCode, ...rest) {
    const headers = typeof rest[0] === "string" ? rest[1] : rest[0];
    const type = headerIn(headers, "content-type") ?? this.getHeader?.("content-type");
    if (isActiveType(type)) {
      this.setHeader("Content-Security-Policy", SVG_POLICY);
      replacePolicy(headers);
    }
    return writeHead.call(this, statusCode, ...rest);
  };
}

export function setProtectionHeaders(req, res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Content-Security-Policy", ACTIVE_DOCUMENT.test(decodedPath(req.url)) ? SVG_POLICY : PAGE_POLICY);
  guardSvgResponses(res);
}

const protect = (req, res, next) => {
  setProtectionHeaders(req, res);
  next();
};

export default function browserProtection() {
  return {
    name: "ninode-browser-protection",
    enforce: "pre",
    configureServer(server) {
      server.middlewares.use(protect);
    },
    configurePreviewServer(server) {
      server.middlewares.use(protect);
    },
  };
}
