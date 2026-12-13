import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { setProtectionHeaders } from "../scripts/browser-protection-plugin.mjs";

// A drawing or an XML document runs no code when opened on its own, however its address is
// spelled and however its headers are sent (the second re-check of 0.1.0, finding 3).
test("drawings and XML documents get the drawing rules in every header form; pages and data do not", async () => {
  const server = http.createServer((req, res) => {
    setProtectionHeaders(req, res);
    const kind = req.url.slice(1);
    if (kind === "flat") res.writeHead(200, ["Content-Type", "image/svg+xml"]);
    else if (kind === "flat-with-policy") {
      res.writeHead(200, "OK", ["Content-Type", "text/xml", "Content-Security-Policy", "default-src *"]);
    } else if (kind === "object") res.writeHead(200, { "content-type": "application/xhtml+xml" });
    else if (kind === "implicit") res.setHeader("Content-Type", "application/rss+xml; charset=utf-8");
    else if (kind === "data") res.setHeader("Content-Type", "application/json");
    else res.setHeader("Content-Type", "text/html");
    res.end("x");
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    const sandboxed = async (pathname) =>
      /sandbox/.test((await fetch(`http://127.0.0.1:${port}/${pathname}`)).headers.get("content-security-policy") ?? "");
    for (const pathname of ["flat", "flat-with-policy", "object", "implicit", "a.xml", "a.sv%67", "a.%78ml", "a.XHTML", "a.svgz"]) {
      assert.equal(await sandboxed(pathname), true, pathname);
    }
    for (const pathname of ["data", "page", "index.html"]) {
      assert.equal(await sandboxed(pathname), false, pathname);
    }
  } finally {
    server.close();
  }
});
