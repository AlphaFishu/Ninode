// Resolve TypeScript's extensionless relative imports for Node's native TS test runner.
// Application/Vite resolution is unchanged; only test processes import this hook.
import { registerHooks } from "node:module";
import { existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (
        error.code !== "ERR_MODULE_NOT_FOUND" ||
        !specifier.startsWith(".") ||
        !context.parentURL?.startsWith("file:")
      )
        throw error;
      for (const suffix of [".ts", ".mjs", ".js", "/index.ts"]) {
        const candidate = new URL(specifier + suffix, context.parentURL);
        if (existsSync(candidate) && statSync(fileURLToPath(candidate)).isFile())
          return nextResolve(candidate.href, context);
      }
      throw error;
    }
  },
});
