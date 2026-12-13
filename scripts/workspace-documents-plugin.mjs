/** Build-only fresh SFC entries for workspace recovery; no copied source tree. */
import fs from "node:fs";

export default function workspaceDocumentsPlugin() {
  const originals = new Map();
  return {
    name: "workspace-document-recovery",
    enforce: "pre",
    apply: "build",
    async resolveId(id, importer) {
      if (!id.endsWith(".vue?workspace-recovery")) return;
      const source = await this.resolve(id.slice(0, id.indexOf("?")), importer, {
        skipSelf: true,
      });
      if (!source) throw new Error("Workspace recovery source is unavailable: " + id);
      // Same directory preserves every relative model/provider import. A distinct
      // filename makes Vue compile a fresh script, rather than sharing the failed
      // script behind two facade chunks. No physical duplicate file is written.
      const entry = source.id.replace(/\.vue$/, ".workspace-recovery.vue");
      originals.set(entry, source.id);
      return entry;
    },
    load(id) {
      const source = originals.get(id);
      if (!source) return;
      this.addWatchFile(source);
      return fs.readFileSync(source, "utf8");
    },
  };
}
