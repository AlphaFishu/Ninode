import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkUiBoundaries } from "../scripts/check-ui-boundaries.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

test("UI boundary guard passes on the real repository tree", () => {
  const result = checkUiBoundaries(root);
  assert.equal(result.ok, true, result.errors.join("\n"));
});

test("UI boundary guard fails on planted import, token, raw colour/px, :hover, and CSS scope violations", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-ui-bound-"));
  try {
    fs.cpSync(path.join(root, "src"), path.join(tmp, "src"), { recursive: true });

    // 1. Product importing workbench UI
    fs.writeFileSync(
      path.join(tmp, "src/products/blank/BadImport.ts"),
      `import { UiButton } from "../../studio/ui";\nexport const x = UiButton;\n`,
    );
    // 2. Unscoped workbench CSS rule
    fs.appendFileSync(
      path.join(tmp, "src/studio/ui/components.css"),
      `\n.leaked-global { color: red; }\n`,
    );
    // 3. Design system reading --studio-* token, defining private token, using raw colour/px, and :hover
    fs.appendFileSync(
      path.join(tmp, "src/design-systems/starter/surface.css"),
      `\n.app-ui[data-ds="starter"] .bad:hover {\n  --starter-private: #123456;\n  color: var(--studio-accent);\n  background: #ff0000;\n  padding: 18px;\n  font-size: 15px;\n  border-radius: 12px;\n}\n`,
    );
    // 4. Workbench UI reading DS token
    fs.writeFileSync(
      path.join(tmp, "src/studio/ui/BadToken.ts"),
      `export const bad = "var(--starter-ink)";\n`,
    );

    const result = checkUiBoundaries(tmp);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("BadImport.ts") && e.includes("workbench code")));
    assert.ok(result.errors.some((e) => e.includes("leaked-global") && e.includes("@scope")));
    assert.ok(result.errors.some((e) => e.includes("surface.css") && e.includes("--studio-*")));
    assert.ok(result.errors.some((e) => e.includes("surface.css") && e.includes("private token")));
    assert.ok(result.errors.some((e) => e.includes("surface.css") && e.includes("raw colour")));
    assert.ok(result.errors.some((e) => e.includes("surface.css") && e.includes("raw px value")));
    assert.ok(result.errors.some((e) => e.includes("surface.css") && e.includes(":hover")));
    assert.ok(result.errors.some((e) => e.includes("BadToken.ts") && e.includes("product DS tokens")));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
