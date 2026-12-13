import type { CatalogConcept, CatalogGroup } from "../../platform/app/types";

export interface CatalogSearchMatch {
  concept: CatalogConcept;
  kind: "direct" | "related";
  groupLabel: string;
  score: number;
}

export function groupForAnchor(
  anchor: string,
  navigation: readonly CatalogGroup[],
  fallback?: string,
): string {
  for (const group of navigation) {
    if (group.links.some(([id]) => id === anchor)) return group.title;
  }
  return fallback || "Catalog";
}

// Semantic synonym clusters so designers can search by everyday UI terms,
// visual shape, or platform words without guessing an exact component name.
const SEMANTIC_GROUPS: readonly (readonly string[])[] = [
  ["sheet", "half sheet", "full sheet", "bottom sheet", "drawer", "modal", "popup", "dialog", "overlay", "detent", "tray", "action sheet"],
  ["toast", "snackbar", "banner", "alert", "notice", "callout", "notification", "warning", "feedback"],
  ["button", "cta", "action", "submit", "link", "press", "tap", "reserve", "confirm"],
  ["input", "field", "text field", "textbox", "form", "search", "stepper", "counter", "toggle", "switch", "checkbox", "radio", "select", "dropdown", "picker"],
  ["badge", "pill", "chip", "tag", "status", "favorite", "superhost", "tier", "laurel"],
  ["card", "tile", "panel", "box", "container", "listing", "surface"],
  ["row", "list", "cell", "item", "disclosure", "chevron", "menu", "settings"],
  ["tab", "tab bar", "tabbar", "bottom nav", "bottom bar", "navigation", "nav", "header", "top bar", "navbar", "back", "footer"],
  ["loading", "skeleton", "shimmer", "placeholder", "spinner", "empty", "error", "offline", "maintenance", "retry", "state", "slot"],
  ["color", "palette", "swatch", "token", "theme", "ink", "brand", "accent", "fill", "tint", "shade", "contrast"],
  ["typography", "font", "type", "text", "heading", "title", "body", "caption", "numeral", "number", "price", "scale"],
  ["spacing", "space", "padding", "margin", "gap", "grid", "layout", "radius", "corner", "rounded", "border", "line", "divider", "shadow", "elevation", "safe area", "inset"],
  ["motion", "animation", "transition", "duration", "ease", "easing", "fast", "slow", "parallax", "slide", "spring"],
  ["icon", "glyph", "svg", "symbol", "vector", "logo", "mark"],
  ["status bar", "home indicator", "dynamic island", "notch", "keyboard", "os", "ios", "android", "system", "chrome"],
];

const SPELLING_MAP: Record<string, string> = {
  colour: "color",
  colours: "color",
  grey: "gray",
  centre: "center",
  centred: "centered",
  behaviour: "behavior",
  behaviours: "behavior",
  catalogue: "catalog",
};

function normalizeWord(raw: string): string {
  const lower = raw.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!lower) return "";
  const spelled = SPELLING_MAP[lower] ?? lower;
  if (spelled.length >= 5 && spelled.endsWith("ies")) return `${spelled.slice(0, -3)}y`;
  if (spelled.length >= 4 && spelled.endsWith("es") && !spelled.endsWith("ses")) {
    return spelled.slice(0, -1);
  }
  if (spelled.length >= 4 && spelled.endsWith("s") && !spelled.endsWith("ss")) {
    return spelled.slice(0, -1);
  }
  return spelled;
}

function normalizePhrase(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((w) => SPELLING_MAP[w] ?? w)
    .filter(Boolean)
    .join(" ");
}

function tokenize(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .map(normalizeWord)
    .filter(Boolean);
}

// Build fast lookup from normalized word/phrase -> related semantic words.
const SYNONYM_INDEX = new Map<string, Set<string>>();
for (const group of SEMANTIC_GROUPS) {
  const normalizedGroup = group.map(normalizePhrase);
  const groupWords = new Set<string>();
  for (const entry of normalizedGroup) {
    groupWords.add(entry);
    for (const tok of tokenize(entry)) groupWords.add(tok);
  }
  for (const key of groupWords) {
    let bucket = SYNONYM_INDEX.get(key);
    if (!bucket) {
      bucket = new Set<string>();
      SYNONYM_INDEX.set(key, bucket);
    }
    for (const sibling of groupWords) bucket.add(sibling);
  }
}

/** Optimal string alignment (Damerau-Levenshtein) distance with early bailout. */
function editDistance(a: string, b: string, maxDist: number): number {
  const al = a.length;
  const bl = b.length;
  if (Math.abs(al - bl) > maxDist) return maxDist + 1;
  if (a === b) return 0;

  const prev2 = new Array<number>(bl + 1).fill(0);
  const prev1 = new Array<number>(bl + 1).fill(0);
  const curr = new Array<number>(bl + 1).fill(0);
  for (let j = 0; j <= bl; j++) prev1[j] = j;

  for (let i = 1; i <= al; i++) {
    curr[0] = i;
    let rowMin = i;
    for (let j = 1; j <= bl; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(prev1[j] + 1, curr[j - 1] + 1, prev1[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, prev2[j - 2] + 1);
      }
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    for (let j = 0; j <= bl; j++) {
      prev2[j] = prev1[j];
      prev1[j] = curr[j];
    }
  }
  return prev1[bl];
}

interface TermMatchQuality {
  kind: "exact" | "semantic" | "fuzzy" | "none";
  score: number;
}

function matchTermAgainstConcept(
  term: string,
  normTerm: string,
  haystackRaw: string,
  haystackWords: readonly string[],
  nameWords: readonly string[],
  aliasWords: readonly string[],
): TermMatchQuality {
  // 1. Exact substring or normalized stem match
  if (haystackRaw.includes(term) || (normTerm && haystackWords.includes(normTerm))) {
    if (nameWords.includes(normTerm)) return { kind: "exact", score: 42 };
    if (aliasWords.includes(normTerm)) return { kind: "exact", score: 34 };
    return { kind: "exact", score: 24 };
  }

  // 2. Prefix match on concept words (e.g. "nav" -> "navigation", "trans" -> "transition")
  if (normTerm.length >= 2) {
    if (nameWords.some((w) => w.startsWith(normTerm))) return { kind: "exact", score: 32 };
    if (aliasWords.some((w) => w.startsWith(normTerm))) return { kind: "exact", score: 26 };
    if (haystackWords.some((w) => w.startsWith(normTerm))) return { kind: "exact", score: 18 };
  }

  // 3. Semantic synonym cluster match (e.g. "popup" -> "sheet", "half" + "sheet" -> "bottom sheet")
  const synonyms = SYNONYM_INDEX.get(normTerm) ?? SYNONYM_INDEX.get(term);
  if (synonyms) {
    for (const syn of synonyms) {
      if (syn === normTerm) continue;
      if (haystackRaw.includes(syn) || haystackWords.includes(syn)) {
        if (nameWords.includes(syn) || aliasWords.includes(syn)) {
          return { kind: "semantic", score: 22 };
        }
        return { kind: "semantic", score: 15 };
      }
    }
  }

  // 4. Close typo / fuzzy edit-distance match (e.g. "fasi" -> "fast", "buton" -> "button")
  if (normTerm.length >= 3) {
    const maxDist = normTerm.length <= 5 ? 1 : 2;
    let bestDist = maxDist + 1;
    let inNameOrAlias = false;

    for (const word of haystackWords) {
      if (word.length < 3) continue;
      const dist = editDistance(normTerm, word, maxDist);
      if (dist < bestDist) {
        bestDist = dist;
        inNameOrAlias = nameWords.includes(word) || aliasWords.includes(word);
      }
    }

    // Also check fuzzy match against semantic synonyms so a typo like "drwer" finds "sheet"
    if (bestDist > maxDist) {
      for (const [synKey, siblings] of SYNONYM_INDEX) {
        if (synKey.includes(" ") || synKey.length < 3) continue;
        const dist = editDistance(normTerm, synKey, maxDist);
        if (dist <= maxDist) {
          for (const sib of siblings) {
            if (haystackWords.includes(sib) || haystackRaw.includes(sib)) {
              return { kind: "fuzzy", score: dist === 1 ? 11 : 7 };
            }
          }
        }
      }
    }

    if (bestDist <= maxDist) {
      const base = bestDist === 1 ? 14 : 9;
      return { kind: "fuzzy", score: inNameOrAlias ? base + 4 : base };
    }
  }

  return { kind: "none", score: 0 };
}

/**
 * Semantic + fuzzy concept search:
 * 1. Direct matches first (exact, stem, prefix, and semantic synonym hits),
 * 2. One-hop `concept.related` entries from direct hits,
 * 3. Closest partial-term or fuzzy-typo suggestions when few/no direct hits exist.
 * Never filters the underlying document.
 */
export function searchCatalogConcepts(
  query: string,
  concepts: readonly CatalogConcept[],
  navigation: readonly CatalogGroup[] = [],
): CatalogSearchMatch[] {
  const normalized = normalizePhrase(query);
  if (!normalized) return [];
  const rawTerms = normalized.split(/\s+/).filter(Boolean);
  const normTerms = rawTerms.map(normalizeWord).filter(Boolean);
  if (!rawTerms.length) return [];

  const byAnchor = new Map(concepts.map((c) => [c.anchor, c]));
  const direct: CatalogSearchMatch[] = [];
  const suggested: CatalogSearchMatch[] = [];

  // Phrase-level semantic synonyms (e.g. "half sheet" -> sheet cluster)
  const phraseSynonyms = SYNONYM_INDEX.get(normalized);

  for (const concept of concepts) {
    const name = normalizePhrase(concept.name);
    const aliases = concept.aliases.map(normalizePhrase);
    const looks = normalizePhrase(concept.looksLike);
    const used = normalizePhrase(concept.usedFor);
    const group = groupForAnchor(concept.anchor, navigation, concept.group);
    const haystackRaw = `${name} ${aliases.join(" ")} ${looks} ${used} ${group.toLowerCase()}`;
    const nameWords = tokenize(concept.name);
    const aliasWords = concept.aliases.flatMap(tokenize);
    const haystackWords = Array.from(new Set(tokenize(haystackRaw)));

    const termMatches = rawTerms.map((t, i) =>
      matchTermAgainstConcept(t, normTerms[i] ?? t, haystackRaw, haystackWords, nameWords, aliasWords),
    );

    const exactCount = termMatches.filter((m) => m.kind === "exact").length;
    const semanticCount = termMatches.filter((m) => m.kind === "semantic").length;
    const fuzzyCount = termMatches.filter((m) => m.kind === "fuzzy").length;
    const matchedCount = exactCount + semanticCount + fuzzyCount;

    let phraseSynonymHit = false;
    if (phraseSynonyms) {
      for (const syn of phraseSynonyms) {
        if (haystackRaw.includes(syn) || haystackWords.includes(syn)) {
          phraseSynonymHit = true;
          break;
        }
      }
    }

    const allStrong = exactCount + semanticCount === rawTerms.length || phraseSynonymHit;

    if (allStrong) {
      let score = termMatches.reduce((sum, m) => sum + m.score, 0);
      if (name === normalized) score += 100;
      else if (name.startsWith(normalized)) score += 85;
      else if (aliases.some((a) => a === normalized)) score += 80;
      else if (name.includes(normalized)) score += 70;
      else if (aliases.some((a) => a.includes(normalized))) score += 60;
      else if (looks.includes(normalized)) score += 45;
      else if (used.includes(normalized)) score += 35;
      else if (phraseSynonymHit && exactCount > 0) score += 40;
      else if (phraseSynonymHit) score += 28;

      direct.push({
        concept,
        kind: "direct",
        groupLabel: group,
        score,
      });
    } else if (matchedCount > 0) {
      // Partial multi-word hit (e.g. "half sheet" matching "sheet") or close typo ("fasi" -> "fast")
      const coverage = matchedCount / rawTerms.length;
      const sumScore = termMatches.reduce((sum, m) => sum + m.score, 0);
      const score = Math.round(sumScore * (0.5 + 0.5 * coverage));
      if (score >= 8) {
        suggested.push({
          concept,
          kind: "related",
          groupLabel: `Related · ${group}`,
          score,
        });
      }
    }
  }

  direct.sort((a, b) => b.score - a.score || a.concept.name.localeCompare(b.concept.name));

  // Collect one-hop related concepts from direct hits (preserving existing contract).
  const directAnchors = new Set(direct.map((m) => m.concept.anchor));
  const seenRelated = new Set<string>();
  const related: CatalogSearchMatch[] = [];

  for (const hit of direct) {
    for (const relAnchor of hit.concept.related ?? []) {
      if (directAnchors.has(relAnchor) || seenRelated.has(relAnchor)) continue;
      const target = byAnchor.get(relAnchor);
      if (!target) continue;
      seenRelated.add(relAnchor);
      const group = groupForAnchor(target.anchor, navigation, target.group);
      related.push({
        concept: target,
        kind: "related",
        groupLabel: `Related · ${group}`,
        score: hit.score - 1,
      });
    }
    for (const candidate of concepts) {
      if (directAnchors.has(candidate.anchor) || seenRelated.has(candidate.anchor)) continue;
      if (candidate.related?.includes(hit.concept.anchor)) {
        seenRelated.add(candidate.anchor);
        const group = groupForAnchor(candidate.anchor, navigation, candidate.group);
        related.push({
          concept: candidate,
          kind: "related",
          groupLabel: `Related · ${group}`,
          score: hit.score - 2,
        });
      }
    }
  }

  // Add close partial/fuzzy suggestions not already listed.
  suggested.sort((a, b) => b.score - a.score || a.concept.name.localeCompare(b.concept.name));
  const maxSuggestions = direct.length === 0 ? 6 : 3;
  let added = 0;
  for (const item of suggested) {
    if (added >= maxSuggestions) break;
    if (directAnchors.has(item.concept.anchor) || seenRelated.has(item.concept.anchor)) continue;
    seenRelated.add(item.concept.anchor);
    related.push(item);
    added += 1;
  }

  return [...direct, ...related];
}

/**
 * The token record is drawn by the tab from foundations.json, the same way for every design
 * system (ContractGallery.vue). These are its places in the sidebar and in search, so a design
 * system never lists colours or scales of its own.
 */
export const TOKEN_LINKS: readonly (readonly [anchor: string, label: string])[] = [
  ["ds-colour", "Colour"],
  ["ds-type", "Typography"],
  ["ds-spacing", "Spacing"],
  ["ds-radius", "Radius"],
  ["ds-shadow", "Shadow"],
  ["ds-motion", "Motion"],
  ["ds-size", "Size"],
];

export const TOKEN_CONCEPTS: readonly CatalogConcept[] = [
  {
    anchor: "ds-colour",
    name: "Colour",
    looksLike: "The palette as ramps of swatches, then a table of every colour token with what it is for and its value",
    usedFor: "Finding the token for a meaning: a surface, a fill, text, a border, an overlay",
    aliases: ["color", "colour", "palette", "swatch", "token", "semantic", "hex", "background", "surface", "border", "brand"],
    group: "Foundations",
  },
  {
    anchor: "ds-type",
    name: "Typography",
    looksLike: "Each type role set in its own size, weight and line height",
    usedFor: "Choosing a text role: title, body, label, caption",
    aliases: ["type", "type scale", "font", "text size", "heading", "body"],
    group: "Foundations",
  },
  {
    anchor: "ds-spacing",
    name: "Spacing",
    looksLike: "The spacing steps as bars, then the layout roles",
    usedFor: "Margins, gaps and padding",
    aliases: ["space", "spacing", "gap", "margin", "padding", "layout", "scale"],
    group: "Foundations",
  },
  {
    anchor: "ds-radius",
    name: "Radius",
    looksLike: "Rounded squares, one per radius step",
    usedFor: "Corners of controls, cards and sheets",
    aliases: ["radius", "corner", "rounded", "round"],
    group: "Foundations",
  },
  {
    anchor: "ds-shadow",
    name: "Shadow",
    looksLike: "Cards lifted by each elevation",
    usedFor: "What rests, what floats and what overlays",
    aliases: ["shadow", "elevation", "depth", "raised", "floating"],
    group: "Foundations",
  },
  {
    anchor: "ds-motion",
    name: "Motion",
    looksLike: "A dot travelling at each duration and easing",
    usedFor: "How long a change takes and how it moves",
    aliases: ["motion", "animation", "duration", "ease", "easing", "transition", "speed"],
    group: "Foundations",
  },
  {
    anchor: "ds-size",
    name: "Size",
    looksLike: "Control heights and icon sizes drawn to scale",
    usedFor: "The smallest tap area, control and icon sizes",
    aliases: ["size", "touch", "tap target", "control height", "icon size"],
    group: "Foundations",
  },
];

