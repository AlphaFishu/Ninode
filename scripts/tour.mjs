#!/usr/bin/env node
/**
 * "Start Ninode Tutorial": the designer types it to their agent while Ninode Studio runs, and the
 * agent runs `npm run tour`. This asks the running studio's dev server to start the guided tour
 * again in every open studio tab (from the start page, on either sample). It changes no
 * file. Pass a port (`npm run tour -- 5191`) or it looks on this computer's usual studio ports.
 */
const asked = Number(process.argv[2]);
const ports = Number.isInteger(asked) && asked > 0 ? [asked] : Array.from({ length: 27 }, (_, i) => 5173 + i);

async function tryPort(port) {
  try {
    const res = await fetch(`http://localhost:${port}/__studio/tour`, {
      method: "POST",
      headers: { "x-studio-request": "1" },
      signal: AbortSignal.timeout(800),
    });
    if (!res.ok) return false;
    const body = await res.json().catch(() => ({}));
    return body.ok === true;
  } catch {
    return false;
  }
}

for (const port of ports) {
  if (await tryPort(port)) {
    console.log(`The tour is starting in the open Ninode Studio tab (localhost:${port}).`);
    process.exit(0);
  }
}
console.log("Ninode Studio isn't running here. Start it (npm run dev), open it in the browser, then ask again.");
process.exit(1);
