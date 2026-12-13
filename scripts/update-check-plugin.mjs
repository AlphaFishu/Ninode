import { checkForUpdates, dismissUpdateNotice, localCalendarDay } from "./check-updates.mjs";
import { assertTrustHeaders } from "./studio-projects-plugin.mjs";

export default function updateCheckPlugin() {
  let rootDir = process.cwd();

  return {
    name: "ninode-update-check",
    apply: "serve",
    configResolved(config) {
      rootDir = config.root;
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = (req.url || "/").split("?")[0];
        if (pathname !== "/__studio/updates" && pathname !== "/__studio/updates/dismiss") {
          return next();
        }
        // The same checks as the project helper: loopback host, the studio's own header, and no
        // request from another site. The answer is never stored by the browser.
        res.setHeader("Cache-Control", "no-store");
        try {
          assertTrustHeaders(req);
        } catch {
          res.statusCode = 403;
          res.end("Forbidden");
          return;
        }
        try {
          if (req.method === "GET" && pathname === "/__studio/updates") {
            const state = await checkForUpdates(rootDir);
            res.statusCode = 200;
            res.setHeader("content-type", "application/json; charset=utf-8");
            res.end(JSON.stringify(state));
            return;
          }
          if (req.method === "POST" && pathname === "/__studio/updates/dismiss") {
            dismissUpdateNotice(rootDir, localCalendarDay());
            res.statusCode = 200;
            res.setHeader("content-type", "application/json; charset=utf-8");
            res.end(JSON.stringify({ ok: true }));
            return;
          }
          res.statusCode = 405;
          res.end("Method not allowed");
        } catch {
          res.statusCode = 500;
          res.end("Update check error");
        }
      });
    },
  };
}
