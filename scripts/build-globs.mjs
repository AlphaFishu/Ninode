// In a build, every folder search (`import.meta.glob`) must never find a file in a folder that is
// not shared: workspace/ and any Source marked `localOnly: true`. The code is read as code, not as
// text, so only real calls are changed, and a search the build cannot check stops the build.
//
// A pattern that searches from inside such a folder is dropped. Every remaining search gets one
// "skip" pattern per folder, which works because it then searches from above that folder. Vite
// expands the searches afterwards; the "skip" patterns never reach the bundle.
import path from "node:path";
import ts from "typescript";
import { parse as parseSfc } from "@vue/compiler-sfc";

const WILDCARD = /[*?[\]{}()!+@]/;

/** True when `rel` is one of `dirs` or inside one, without regard to letter case. */
export function insideAnyFolder(rel, dirs) {
  const lower = rel.toLowerCase();
  return dirs.some((dir) => {
    const d = dir.toLowerCase();
    return lower === d || lower.startsWith(d + "/");
  });
}

/** The folder a pattern searches from: everything before its first wildcard. */
function searchBase(pattern) {
  const parts = [];
  for (const part of pattern.split("/")) {
    if (WILDCARD.test(part)) break;
    parts.push(part);
  }
  return parts.join("/");
}

const isGlobCall = (node) =>
  ts.isCallExpression(node) &&
  ts.isPropertyAccessExpression(node.expression) &&
  node.expression.name.text === "glob" &&
  ts.isMetaProperty(node.expression.expression) &&
  node.expression.expression.keywordToken === ts.SyntaxKind.ImportKeyword;

const literalText = (node) =>
  node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) ? node.text : null;

/** The script parts of a file, with where each starts. A whole .vue file has up to two. */
function scriptParts(code, file, { sfc, tsx }) {
  if (sfc) {
    const { descriptor } = parseSfc(code, { filename: file });
    return [descriptor.script, descriptor.scriptSetup]
      .filter(Boolean)
      .map((block) => ({
        text: block.content,
        offset: block.loc.start.offset,
        kind: block.lang === "tsx" || block.lang === "jsx" ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
      }));
  }
  return [{ text: code, offset: 0, kind: tsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS }];
}

/**
 * The file with every folder search kept out of `withheld` (repo-relative folders), or null when
 * nothing changed. `problems` lists searches the build cannot check: the caller stops the build.
 * `roots` are the studio folder as given and as its real path; the first is the one Vite uses.
 * `sfc` says the code is a whole .vue file; `tsx` that its script may hold JSX.
 */
export function keepSearchesOut(code, { file, roots, withheld, sfc = false, tsx = false }) {
  const problems = [];
  if (!withheld.length || !code.includes("import.meta.glob")) return { code: null, problems };
  const skip = withheld.map((dir) => `!/${dir.replace(/[*?[\]{}()!\\]/g, "\\$&")}/**`);
  const edits = [];
  const inside = (abs) =>
    roots.some((root) => {
      const rel = path.relative(root, abs).split(path.sep).join("/");
      return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel) && insideAnyFolder(rel, withheld);
    });
  for (const part of scriptParts(code, file, { sfc, tsx })) {
    const source = ts.createSourceFile(file, part.text, ts.ScriptTarget.Latest, true, part.kind);
    const visit = (node) => {
      if (isGlobCall(node)) {
        const first = node.arguments[0];
        const items = first && ts.isArrayLiteralExpression(first) ? [...first.elements] : [first];
        const patterns = items.map(literalText);
        const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
        if (!first || patterns.some((p) => p === null)) {
          const shown = path.relative(roots[0], file).split(path.sep).join("/");
          problems.push(`${shown.startsWith("..") ? file : shown}, line ${line}: a folder search that is not a plain list of patterns`);
        } else if (patterns.length) {
          const kept = patterns.filter((pattern) => {
            if (pattern.startsWith("!")) return true;
            const base = searchBase(pattern);
            const abs = base.startsWith("/")
              ? path.join(roots[0], base)
              : base.startsWith("./") || base.startsWith("../")
                ? path.resolve(path.dirname(file), base)
                : null;
            return !(abs && inside(abs));
          });
          const positive = kept.filter((pattern) => !pattern.startsWith("!"));
          const start = part.offset + (positive.length ? first.getStart(source) : node.getStart(source));
          const end = part.offset + (positive.length ? first.getEnd() : node.getEnd());
          // Nothing left to search: the search finds nothing, as it would with no such folder.
          const text = positive.length ? JSON.stringify([...new Set([...kept, ...skip])]) : "({})";
          edits.push({ start, end, text });
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  if (!edits.length) return { code: null, problems };
  let out = code;
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    out = out.slice(0, edit.start) + edit.text + out.slice(edit.end);
  }
  return { code: out, problems };
}
