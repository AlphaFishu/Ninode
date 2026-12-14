/**
 * The design contract. Every design system fills the same named slots in its own
 * `foundations.json`; screens and platform parts read only these names, never raw values.
 *
 * Precedence, in this order:
 *   1. OS rules win: what iOS and Android fix (for example the smallest touch area) holds for
 *      every value, the team's source included.
 *   2. The source wins on looks: a value listed in `source.slots` is kept even when it breaks a
 *      craft rule; the break is reported as a warning.
 *   3. Craft rules govern everything else: values an agent decided, and platform defaults.
 * A platform default fills a slot only where the design system is silent, and is reported.
 * Colours are never defaulted from nothing: a brand colour cannot be guessed.
 *
 * Colour is recorded in three layers, each pointing at the one before:
 *   palette     the colours themselves, each written once ("midnight-800": "#17233F").
 *               Never exposed to screens.
 *   color       semantic tokens: what a colour is for across the app
 *               ("background-selected": "{palette.midnight-800}").
 *   component   colours that belong to one component, grouped under it
 *               ("seat": { "seat-background-extra": "{color.background-highlight}" }).
 *               Exposed beside the semantic tokens under their own names.
 * A design system that has a palette may not write a raw colour anywhere else.
 *
 * A semantic token is named for what it colours first, then for its role:
 *   <element>-<role>-<emphasis>-<state>      text-inverse-secondary, background-brand-pressed
 * Elements are the groups in COLOR_GROUPS. A component colour is named for its component first:
 *   <component>-<element>-<variant>          seat-border-selected
 * The full rule, with the vocabulary, is `.md/workbench/design-system-guide.md`.
 *
 * Read `.md/workbench/design-contract.md` before changing this file.
 */

export type FontKey = "text" | "display" | "mono";

export interface TypeRole {
  size: number; // px, whole number
  line: number; // px, whole number, >= size
  weight: number; // 100..900
  tracking: number; // em
  family: FontKey;
}

export interface Foundations {
  font: Record<FontKey, string>;
  color: Record<string, string>;
  type: Record<string, TypeRole>;
  space: number[];
  layout: Record<string, number>;
  radius: Record<string, number>;
  shadow: Record<string, string>;
  duration: Record<string, number>;
  ease: Record<string, string>;
  size: Record<string, number>;
}

/** Where a value came from: the team's source, a recorded decision, or a platform default. */
export type Origin = "source" | "decision" | "default";

export interface ResolvedFoundations extends Foundations {
  /** The colours themselves, each written once. Empty for a design system without a palette. */
  palette: Record<string, string>;
  /** Component name -> the colour tokens that belong to it, in the order written. */
  components: Record<string, string[]>;
  /** Every colour token as written, before `{…}` is followed: what it points at. */
  pointsAt: Record<string, string>;
  /**
   * The app's dark appearance: every colour token's value in dark, or empty when the design system
   * has none (the app then stays light, as a real app without dark mode does). Written as the
   * `dark` group: a token named there takes that value; every other token is followed again with
   * the dark values, so one written in terms of others (`text-tertiary`) follows them into dark.
   */
  dark: Record<string, string>;
  /** The tokens the `dark` group names, as written. */
  darkPointsAt: Record<string, string>;
  /** What each colour token is for: its own `$description`, or the contract's for a standard one. */
  describes: Record<string, string>;
  /** Slot paths (for example `type.label`) filled by a platform default. */
  defaulted: string[];
  /** Origin of every slot path, plus `space`. */
  origins: Record<string, Origin>;
  errors: string[];
  warnings: string[];
}

/**
 * What a colour token colours: the first word of its name. The Design System tab lists tokens
 * under these, in this order.
 */
export const COLOR_GROUPS = [
  { id: "surface", title: "Surface", about: "What a screen or a container is made of." },
  { id: "background", title: "Background", about: "The fill of an element that sits on a surface: a button, a chip, a tag, a dot." },
  { id: "text", title: "Text", about: "Text, and the icons that sit with it." },
  { id: "border", title: "Border", about: "Separators, outlines and rings." },
  { id: "icon", title: "Icon", about: "An icon whose colour differs from the text beside it." },
  { id: "overlay", title: "Overlay", about: "A wash laid over the screen." },
  { id: "skeleton", title: "Skeleton", about: "The shape of content that is still loading." },
] as const;
export const colorGroupOf = (token: string): string | null =>
  COLOR_GROUPS.find((g) => token === g.id || token.startsWith(`${g.id}-`))?.id ?? null;

/**
 * The semantic colour tokens every design system has. The required ones have no platform default;
 * the rest are derived from them until the design system sets its own.
 */
export const COLOR_ROLES = {
  "surface-page": "The screen itself",
  surface: "Bars, cards and sheets",
  "surface-sunken": "Recessed areas: fields, chips, wells",
  "background-brand": "The main action",
  "background-brand-pressed": "The main action while pressed",
  "background-brand-subtle": "A tinted fill in the brand colour",
  "background-neutral-strong": "Grey marks: a sheet's grabber, page dots, an off track",
  "background-neutral-bold": "A fill in the text colour: a dark pill, a dot, a control that is on",
  "background-success": "A success mark: a dot, the disc behind a tick",
  "background-success-subtle": "The tint behind a success message",
  "background-danger-subtle": "The tint behind an error",
  "background-warning-subtle": "The tint behind a caution",
  text: "Primary text",
  "text-secondary": "Supporting text",
  "text-tertiary": "Placeholders and captions",
  "text-disabled": "Text and icons that cannot be used",
  "text-brand": "Text and icons in the brand colour: a link, the chosen tab",
  "text-on-brand": "Text and icons on the main action",
  "text-success": "Success",
  "text-danger": "Errors, and actions that cannot be undone",
  "text-warning": "Caution",
  "border-subtle": "Hairline separators",
  "border-strong": "Control outlines",
  "border-bold": "An outline in the text colour: the chosen card",
  "border-brand": "An outline in the brand colour",
  "border-danger": "The outline of a field in error",
  "border-focused": "Keyboard focus ring",
  overlay: "The dimmed backdrop behind sheets and dialogs",
} as const;

/**
 * Colours many design systems add beyond the standard set. Not required, never defaulted: only
 * described here, so a design system that has one need not say again what it is for.
 */
export const OPTIONAL_COLOR_ROLES: Record<string, string> = {
  "surface-header": "The top bar, when it is not the surface colour",
  "surface-muted": "A quieter surface than sunken",
  "surface-frosted": "A translucent surface over a photograph or a map",
  "surface-inverse": "A dark surface in the text colour",
  "background-neutral": "The default fill of a neutral element: a badge, a pill",
  "text-on-brand-subtle": "Text on a tinted brand fill",
  "text-inverse": "Text and icons on a dark surface",
  "text-inverse-secondary": "Supporting text on a dark surface",
  border: "The default outline of a card, a chip or a field",
  "border-brand-subtle": "The edge of a tinted brand fill",
  "border-success-subtle": "The edge of a success message",
  "border-danger-subtle": "The edge of an error message",
  "border-warning-subtle": "The edge of a caution",
  "border-inverse": "A hairline on a dark surface",
  "overlay-light": "A light wash over a photograph",
  "overlay-loading": "The wash behind a full-screen wait",
  skeleton: "The resting tone of a loading shape",
  "skeleton-highlight": "The light that moves across a loading shape",
};

/**
 * Colour names used before 2026-12-10 and what each is called now. The old names are still
 * exposed as aliases, only so a project saved earlier finds its colours; nothing in `src/` or a
 * Source may use them (`npm run check:ui-boundaries`). A name that stood for several things
 * points at its main meaning.
 */
export const LEGACY_COLOR_NAMES: Record<string, string> = {
  page: "surface-page",
  header: "surface-header",
  night: "surface-immersive",
  primary: "background-brand",
  "primary-pressed": "background-brand-pressed",
  "primary-soft": "background-brand-subtle",
  "primary-grad-1": "background-brand-gradient-1",
  "primary-grad-2": "background-brand-gradient-2",
  "primary-grad-3": "background-brand-gradient-3",
  pill: "background-neutral",
  select: "background-selected",
  "select-soft": "background-selected-subtle",
  champagne: "background-highlight",
  "accent-sky-soft": "background-accent-subtle",
  "positive-soft": "background-success-subtle",
  "negative-soft": "background-danger-subtle",
  "warning-soft": "background-warning-subtle",
  "scarce-soft": "background-scarce-subtle",
  "on-inverse-surface": "background-inverse-subtle",
  live: "background-live",
  "on-primary": "text-on-brand",
  "primary-ink": "text-on-brand-subtle",
  "on-inverse": "text-inverse",
  "on-inverse-muted": "text-inverse-secondary",
  "champagne-ink": "text-highlight",
  scarce: "text-scarce",
  positive: "text-success",
  negative: "text-danger",
  warning: "text-warning",
  line: "border-subtle",
  "line-strong": "border-strong",
  focus: "border-focused",
  "primary-border": "border-brand-subtle",
  "positive-border": "border-success-subtle",
  "negative-border": "border-danger-subtle",
  "warning-border": "border-warning-subtle",
  "champagne-line": "border-highlight",
  "on-inverse-line": "border-inverse",
  scrim: "overlay",
  "scrim-light": "overlay-light",
  "surface-loading": "overlay-loading",
  "shimmer-base": "skeleton",
  "shimmer-highlight": "skeleton-highlight",
  "seat-available": "seat-background-available",
  "seat-available-border": "seat-border-available",
  "seat-extra": "seat-background-extra",
  "seat-extra-border": "seat-border-extra",
  "seat-occupied": "seat-background-occupied",
  "select-line": "seat-border-selected",
  "select-mark": "seat-text-selected",
  "fuselage-wing": "cabin-background-wing",
  "accent-sky": "aircraft-art-accent",
  "photo-shade": "photo-overlay",
  "on-photo-muted": "photo-text-secondary",
  glass: "photo-background-glass",
  "glass-line": "photo-border-glass",
  "shadow-tint": "pass-shadow",
};

/** Type roles, largest to smallest. The hierarchy check walks `TYPE_LADDER`. */
export const TYPE_ROLES = {
  display: "Hero numbers and the largest screen title",
  "title-1": "Screen title",
  "title-2": "Section title",
  "title-3": "Card, row group and sheet title",
  body: "Default reading text",
  "body-strong": "Emphasised body: list primary lines, prices",
  subhead: "Secondary lines in rows and cards",
  label: "Buttons, tabs, chips",
  caption: "Metadata, timestamps, helper text",
  "caption-small": "Tab bar labels, badges",
} as const;
const TYPE_LADDER = ["display", "title-1", "title-2", "title-3", "body", "subhead", "caption", "caption-small"];

export const LAYOUT_ROLES = {
  "screen-margin": "Left and right inset of every screen",
  "section-gap": "Between sections of a screen",
  "group-gap": "Between items in one group",
  "inline-gap": "Icon to label, label to value",
  "card-padding": "Inside cards and sheets",
} as const;

export const RADIUS_ROLES = ["control", "card", "sheet"] as const;
export const SHADOW_ROLES = {
  raised: "Cards resting on the page",
  floating: "Pills and buttons floating over content",
  overlay: "Sheets and dialogs",
} as const;
export const DURATION_ROLES = ["fast", "base", "slow"] as const;
export const EASE_ROLES = ["standard", "enter", "exit"] as const;
export const SIZE_ROLES = {
  touch: "Smallest tappable area",
  "control-sm": "Small button and chip height",
  "control-md": "Default button and field height",
  "control-lg": "Large primary button height",
  "row-min": "Smallest list row height",
  "icon-sm": "Inline icon",
  "icon-md": "Default icon",
  "icon-lg": "Navigation and tab icon",
} as const;

// Core brand & canvas roles that cannot be guessed from nothing. Status and secondary roles
// (`text-secondary`, `border-subtle`, `text-on-brand`, `text-success`, `text-danger`, `text-warning`)
// derive or fall back safely on day-1 rough drafts (e.g. two Home screenshots with no errors shown
// yet) and report clearly as placeholder defaults so a designer sees their first screen fast.
const REQUIRED_COLORS = [
  "surface-page",
  "surface",
  "text",
  "background-brand",
];
const PLACEHOLDER_DEFAULT_COLORS = new Set([
  "text-secondary",
  "border-subtle",
  "text-on-brand",
  "text-success",
  "text-danger",
  "text-warning",
]);

/** Platform defaults: neutral, iOS-sized values. Easing follows Material 3 motion tokens. */
export const PLATFORM_DEFAULTS: Omit<Foundations, "radius"> & { radius: Record<string, number | string> } = {
  font: {
    text: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    display: "{font.text}",
    mono: 'ui-monospace, "SF Mono", Menlo, monospace',
  },
  color: {
    "surface-sunken": "color-mix(in srgb, {color.text} 5%, {color.surface})",
    "background-brand-pressed": "color-mix(in srgb, {color.background-brand}, black 15%)",
    "background-brand-subtle": "color-mix(in srgb, {color.background-brand} 12%, {color.surface})",
    "background-neutral-strong": "{color.border-strong}",
    "background-neutral-bold": "{color.text}",
    "background-success": "{color.text-success}",
    "background-success-subtle": "color-mix(in srgb, {color.text-success} 12%, {color.surface})",
    "background-danger-subtle": "color-mix(in srgb, {color.text-danger} 12%, {color.surface})",
    "background-warning-subtle": "color-mix(in srgb, {color.text-warning} 12%, {color.surface})",
    "text-secondary": "color-mix(in srgb, {color.text} 68%, {color.surface-page})",
    "text-tertiary": "color-mix(in srgb, {color.text-secondary} 70%, {color.surface-page})",
    "text-disabled": "{color.border-strong}",
    "text-brand": "{color.background-brand}",
    "text-on-brand": "#ffffff",
    "text-success": "#16803c",
    "text-danger": "#c62828",
    "text-warning": "#b45309",
    "border-subtle": "color-mix(in srgb, {color.text} 14%, {color.surface-page})",
    "border-strong": "color-mix(in srgb, {color.border-subtle}, {color.text} 18%)",
    "border-bold": "{color.text}",
    "border-brand": "{color.background-brand}",
    "border-danger": "{color.text-danger}",
    "border-focused": "{color.background-brand}",
    overlay: "rgb(0 0 0 / 40%)",
  },
  type: {
    display: { size: 34, line: 41, weight: 700, tracking: 0, family: "display" },
    "title-1": { size: 28, line: 34, weight: 700, tracking: 0, family: "display" },
    "title-2": { size: 22, line: 28, weight: 700, tracking: 0, family: "display" },
    "title-3": { size: 20, line: 25, weight: 600, tracking: 0, family: "text" },
    body: { size: 17, line: 22, weight: 400, tracking: 0, family: "text" },
    "body-strong": { size: 17, line: 22, weight: 600, tracking: 0, family: "text" },
    subhead: { size: 15, line: 20, weight: 400, tracking: 0, family: "text" },
    label: { size: 15, line: 20, weight: 600, tracking: 0, family: "text" },
    caption: { size: 13, line: 18, weight: 400, tracking: 0, family: "text" },
    "caption-small": { size: 11, line: 13, weight: 400, tracking: 0, family: "text" },
  },
  space: [0, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64],
  layout: {
    "screen-margin": 16,
    "section-gap": 24,
    "group-gap": 12,
    "inline-gap": 8,
    "card-padding": 16,
  },
  radius: {
    sm: 6,
    md: 10,
    lg: 14,
    xl: 20,
    full: 999,
    control: "{radius.md}",
    card: "{radius.lg}",
    sheet: "{radius.xl}",
  },
  shadow: {
    raised: "0 1px 3px rgb(0 0 0 / 8%)",
    floating: "0 4px 14px rgb(0 0 0 / 14%)",
    overlay: "0 -6px 24px rgb(0 0 0 / 16%)",
  },
  duration: { fast: 120, base: 240, slow: 360 },
  ease: {
    standard: "cubic-bezier(0.2, 0, 0, 1)",
    enter: "cubic-bezier(0.05, 0.7, 0.1, 1)",
    exit: "cubic-bezier(0.3, 0, 0.8, 0.15)",
  },
  size: {
    touch: 44,
    "control-sm": 32,
    "control-md": 44,
    "control-lg": 52,
    "row-min": 44,
    "icon-sm": 16,
    "icon-md": 20,
    "icon-lg": 24,
  },
};

const GROUPS = ["source", "font", "palette", "color", "component", "dark", "type", "space", "layout", "radius", "shadow", "duration", "ease", "size", "notes"];
/** A colour written out, as opposed to pointed at. `black`, `white` and `transparent` may mix in. */
const RAW_COLOR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/i;
const ALIAS = /\{([a-z]+)\.([a-z0-9-]+)\}/g;
const CSS_COLOR = /^(#[0-9a-f]{3,8}|(rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|color|color-mix)\(.+\)|transparent|black|white)$/i;
const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown, min = 0, max = Infinity): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;

/** Merge a design system's file over platform defaults, resolve `{group.key}` aliases, validate. */
export function resolveFoundations(source: unknown): ResolvedFoundations {
  const errors: string[] = [];
  const warnings: string[] = [];
  const defaulted: string[] = [];
  const given = isRecord(source) ? source : {};
  // A colour token is its value, or { "$value", "$description" } when it also says what it is for
  // (the W3C design-token form). The description is kept; the rest of this function sees values.
  const described: Record<string, string> = {};
  const plainTokens = (tokens: unknown): unknown =>
    isRecord(tokens)
      ? Object.fromEntries(
          Object.entries(tokens).map(([k, v]) => {
            if (!isRecord(v) || !("$value" in v)) return [k, v];
            if (typeof v.$description === "string" && v.$description.trim()) described[k] = v.$description.trim();
            return [k, v.$value];
          }),
        )
      : tokens;
  const src: Record<string, unknown> = { ...given, color: plainTokens(given.color) };
  if (given.color === undefined) delete src.color;
  if (isRecord(given.component)) {
    src.component = Object.fromEntries(Object.entries(given.component).map(([name, tokens]) => [name, plainTokens(tokens)]));
  }
  if (!isRecord(source)) errors.push("foundations.json must be a JSON object.");
  for (const key of Object.keys(src)) {
    if (!GROUPS.includes(key)) errors.push(`Unknown group "${key}". Allowed: ${GROUPS.join(", ")}.`);
  }

  const mergeGroup = <T>(group: keyof Foundations, base: Record<string, T>): Record<string, T> => {
    const own = isRecord(src[group]) ? (src[group] as Record<string, T>) : {};
    if (src[group] !== undefined && !isRecord(src[group])) errors.push(`"${group}" must be an object.`);
    const out: Record<string, T> = { ...own };
    for (const [k, v] of Object.entries(base)) {
      if (!(k in own)) {
        out[k] = v;
        defaulted.push(`${group}.${k}`);
      }
    }
    return out;
  };

  const font = mergeGroup("font", PLATFORM_DEFAULTS.font) as Record<FontKey, string>;
  const color = mergeGroup("color", PLATFORM_DEFAULTS.color);

  // The palette: where a colour is written. Plain colours only, each under a family-step name.
  const palette: Record<string, string> = {};
  if (src.palette !== undefined && !isRecord(src.palette)) errors.push(`"palette" must be an object of colours.`);
  for (const [k, v] of Object.entries(isRecord(src.palette) ? src.palette : {})) {
    if (typeof v !== "string" || v.includes("{") || !CSS_COLOR.test(v.trim())) {
      errors.push(`palette.${k} "${String(v)}" must be a plain CSS colour: the palette is where a colour is written.`);
    } else palette[k] = v;
  }

  // Component colours join the roles under their own token names, and remember their component.
  const components: Record<string, string[]> = {};
  const ownRoles = isRecord(src.color) ? src.color : {};
  if (src.component !== undefined && !isRecord(src.component)) errors.push(`"component" must be an object of components.`);
  for (const [name, tokens] of Object.entries(isRecord(src.component) ? src.component : {})) {
    if (!isRecord(tokens)) {
      errors.push(`component.${name} must be an object of colour tokens.`);
      continue;
    }
    components[name] = [];
    for (const [k, v] of Object.entries(tokens)) {
      if (k in ownRoles || k in COLOR_ROLES) {
        errors.push(`component.${name}.${k} has the name of a colour role; a token is a role or a component colour, not both.`);
      } else if (Object.values(components).some((list) => list.includes(k))) {
        errors.push(`component.${name}.${k} is already a colour of another component.`);
      } else {
        components[name].push(k);
        color[k] = v as string;
      }
    }
  }
  const pointsAt: Record<string, string> = { ...color };

  const describes: Record<string, string> = {};
  for (const k of Object.keys(color)) {
    describes[k] = described[k] ?? COLOR_ROLES[k as keyof typeof COLOR_ROLES] ?? OPTIONAL_COLOR_ROLES[k] ?? "";
  }
  const rawType = mergeGroup<unknown>("type", PLATFORM_DEFAULTS.type);
  const layout = mergeGroup("layout", PLATFORM_DEFAULTS.layout);
  const radius = mergeGroup<number | string>("radius", PLATFORM_DEFAULTS.radius);
  const shadow = mergeGroup("shadow", PLATFORM_DEFAULTS.shadow);
  const duration = mergeGroup("duration", PLATFORM_DEFAULTS.duration);
  const ease = mergeGroup("ease", PLATFORM_DEFAULTS.ease);
  const size = mergeGroup("size", PLATFORM_DEFAULTS.size);
  let space = PLATFORM_DEFAULTS.space;
  if (src.space === undefined) defaulted.push("space");
  else if (Array.isArray(src.space)) space = src.space as number[];
  else errors.push(`"space" must be an array of px steps, for example [0, 4, 8, 12, 16].`);

  // Map a contract role onto the team's own role name: "title-1": "{type.headline-large}".
  for (const [k, v] of Object.entries(rawType)) {
    if (typeof v !== "string") continue;
    const target = /^\{type\.([a-z0-9-]+)\}$/.exec(v)?.[1];
    if (target && isRecord(rawType[target])) rawType[k] = rawType[target];
    else errors.push(`type.${k} points at "${v}", which is not a type role.`);
  }

  for (const role of REQUIRED_COLORS) {
    if (!(role in color)) errors.push(`Missing required colour role "color.${role}" (${COLOR_ROLES[role as keyof typeof COLOR_ROLES]}).`);
  }

  // Resolve aliases until stable; a cycle or a missing target is an error.
  // The dark group: colour tokens only, each a value or an alias, like the colour roles.
  const darkPointsAt: Record<string, string> = {};
  if (src.dark !== undefined && !isRecord(src.dark)) errors.push(`"dark" must be an object of colour tokens.`);
  for (const [k, v] of Object.entries(isRecord(src.dark) ? (plainTokens(src.dark) as Record<string, unknown>) : {})) {
    if (!(k in color)) errors.push(`dark.${k} is not a colour token; dark gives an existing token its dark value.`);
    else if (typeof v !== "string") errors.push(`dark.${k} must be a colour or an alias.`);
    else darkPointsAt[k] = v;
  }
  const darkWritten: Record<string, unknown> = Object.keys(darkPointsAt).length ? { ...color, ...darkPointsAt } : {};

  const resolveAll = (groups: Record<string, Record<string, unknown>>, label = (g: string, k: string) => `${g}.${k}`) => {
    const lookup = (g: string, k: string): unknown => groups[g]?.[k];
    const resolveString = (path: string, value: string, depth = 0): string =>
      value.replace(ALIAS, (whole, g: string, k: string) => {
        const target = lookup(g, k);
        if (target === undefined) {
          errors.push(`${path} points at "${whole}", which does not exist.`);
          return whole;
        }
        if (depth > 8) {
          errors.push(`${path} has a circular alias.`);
          return whole;
        }
        return typeof target === "string" ? resolveString(path, target, depth + 1) : String(target);
      });
    for (const [g, rec] of Object.entries(groups)) {
      for (const [k, v] of Object.entries(rec)) {
        if (typeof v === "string") rec[k] = resolveString(label(g, k), v);
      }
    }
  };
  // Dark first, while the light tokens are still as written; then light.
  if (Object.keys(darkWritten).length) {
    resolveAll({ font: { ...font }, color: darkWritten, radius: { ...radius }, palette: { ...palette } }, (g, k) =>
      g === "color" && k in darkPointsAt ? `dark.${k}` : `${g}.${k}`,
    );
  }
  const dark = darkWritten as Record<string, string>;
  resolveAll({ font, color, radius, palette });
  for (const [k, v] of Object.entries(radius)) {
    if (typeof v === "string" && /^\d+$/.test(v)) radius[k] = Number(v);
  }

  // --- Origins and rule classes -----------------------------------------------
  const sourceInfo = isRecord(src.source) ? src.source : {};
  const sourceSlots = Array.isArray(sourceInfo.slots) ? (sourceInfo.slots as string[]) : [];
  const originOf = (path: string): Origin =>
    defaulted.includes(path)
      ? "default"
      : sourceSlots.some((slot) => path === slot || path.startsWith(`${slot}.`))
        ? "source"
        : "decision";
  /** A craft rule refuses decisions and defaults; a source value that breaks it is kept and reported. */
  const craft = (path: string, message: string) => {
    const origin = originOf(path);
    if (origin === "source") warnings.push(`Source kept: ${message}`);
    else errors.push(origin === "default" ? `${message} ${path} is a platform default: set it from your source.` : message);
  };
  // A platform default for layout follows the design system's own scale: nearest step wins.
  for (const k of Object.keys(layout)) {
    if (defaulted.includes(`layout.${k}`) && space.length && !space.includes(layout[k])) {
      layout[k] = space.reduce((a, b) => (Math.abs(b - layout[k]) < Math.abs(a - layout[k]) ? b : a));
    }
  }

  // A name says what the token colours before anything else, so tokens read in groups and the
  // same question always has the same answer ("which text colours are there?"). A team that
  // brings its own naming keeps it: a token listed in `source.slots` is kept and only reported.
  const elements = COLOR_GROUPS.map((g) => g.id).join(", ");
  for (const k of Object.keys(ownRoles)) {
    if (!colorGroupOf(k)) craft(`color.${k}`, `color.${k} does not start with what it colours (${elements}).`);
  }
  for (const [name, tokens] of Object.entries(components)) {
    for (const k of tokens) {
      if (!k.startsWith(`${name}-`)) {
        craft(`color.${k}`, `component.${name}.${k} must start with its component's name: "${name}-…".`);
      }
    }
  }

  // A design system with a palette writes each colour once, there. Roles and component colours
  // point at it (or at each other); mixing in black, white or transparent is still pointing.
  for (const role of PLACEHOLDER_DEFAULT_COLORS) {
    if (defaulted.includes(`color.${role}`)) {
      warnings.push(
        `color.${role} uses a placeholder default (not set in foundations.json yet); replace it once your designs show this role.`,
      );
    }
  }

  if (Object.keys(palette).length) {
    // A full record says what each of its own tokens is for; warn during rough drafts instead of
    // hard-blocking a first screen on prose descriptions.
    for (const [k, text] of Object.entries(describes)) {
      if (!text) warnings.push(`color.${k} has no "$description": add a short line saying what it is for.`);
    }
    const used = new Set<string>();
    for (const [k, written] of Object.entries(pointsAt)) {
      if (typeof written !== "string" || defaulted.includes(`color.${k}`)) continue;
      for (const m of written.matchAll(/\{palette\.([a-z0-9-]+)\}/g)) used.add(m[1]);
      if (RAW_COLOR.test(written)) {
        craft(`color.${k}`, `color.${k} writes a colour ("${written}"); write it once in palette and point at it.`);
      }
    }
    for (const [k, written] of Object.entries(darkPointsAt)) {
      for (const m of written.matchAll(/\{palette\.([a-z0-9-]+)\}/g)) used.add(m[1]);
      if (RAW_COLOR.test(written)) craft(`dark.${k}`, `dark.${k} writes a colour ("${written}"); write it once in palette and point at it.`);
    }
    // Following a role to the palette colour behind it counts as using that colour.
    for (const k of Object.keys(palette)) {
      if (!used.has(k)) warnings.push(`palette.${k} is not used by any role or component colour.`);
    }
  }

  // --- Structure: every value must be usable (holds for every origin) ----------
  for (const [k, v] of Object.entries(font)) {
    if (typeof v !== "string" || !v.trim()) errors.push(`font.${k} must be a font-family list.`);
  }
  for (const [k, v] of Object.entries(color)) {
    if (typeof v !== "string" || !CSS_COLOR.test(v.trim()))
      errors.push(`color.${k} "${String(v)}" is not a CSS colour.`);
  }

  const type: Record<string, TypeRole> = {};
  for (const [k, raw] of Object.entries(rawType)) {
    const r = isRecord(raw) ? raw : {};
    const role: TypeRole = {
      size: r.size as number,
      line: r.line as number,
      weight: r.weight as number,
      tracking: (r.tracking as number) ?? 0,
      family: (r.family as FontKey) ?? (["display", "title-1", "title-2"].includes(k) ? "display" : "text"),
    };
    const path = `type.${k}`;
    type[k] = role;
    if (!isNum(role.size, 1, 200) || !isNum(role.line, 1, 300) || !isNum(role.weight, 1, 1000)) {
      errors.push(`${path} needs a size, line and weight in px / px / 1–1000.`);
      continue;
    }
    if (typeof role.tracking !== "number") errors.push(`${path}.tracking must be an em number.`);
    if (!["text", "display", "mono"].includes(role.family)) errors.push(`${path}.family must be text, display or mono.`);
    if (!Number.isInteger(role.size) || !Number.isInteger(role.line))
      craft(path, `${path} is ${role.size}/${role.line}px; use whole pixels.`);
    if (role.line < role.size) craft(path, `${path} line height ${role.line}px is smaller than its size ${role.size}px.`);
    if (role.weight % 100 !== 0) craft(path, `${path} weight ${role.weight} is not a step of 100.`);
    if (Math.abs(role.tracking) > 0.2) craft(path, `${path} tracking ${role.tracking}em is outside -0.2–0.2em.`);
  }

  // --- Craft rules -------------------------------------------------------------
  const ladder = TYPE_LADDER.filter((k) => isNum(type[k]?.size, 1));
  for (let i = 1; i < ladder.length; i++) {
    const upper = type[ladder[i - 1]];
    const lower = type[ladder[i]];
    // display > title-1 > title-2 > title-3: a tie is fine only when the upper role is heavier.
    const broken =
      i <= 3
        ? lower.size > upper.size || (lower.size === upper.size && lower.weight >= upper.weight)
        : lower.size > upper.size;
    if (broken)
      craft(
        `type.${ladder[i]}`,
        `Type hierarchy breaks: ${ladder[i]} (${lower.size}px/${lower.weight}) must sit below ${ladder[i - 1]} (${upper.size}px/${upper.weight}).`,
      );
  }
  if (type.body?.size < 14) craft("type.body", `type.body is ${type.body.size}px; phone reading text is at least 14px.`);
  if (type["caption-small"]?.size < 10)
    craft("type.caption-small", `type.caption-small is ${type["caption-small"].size}px; nothing on a phone is smaller than 10px.`);
  for (const [k, r] of Object.entries(type)) {
    const ratio = r.line / r.size;
    if (r.size <= 20 && (ratio < 1.15 || ratio > 1.7))
      warnings.push(`type.${k} line height is ${ratio.toFixed(2)}× its size; reading text sits between 1.2× and 1.6×.`);
  }

  if (!space.every((v) => isNum(v, 0, 512)) || space.some((v, i) => i > 0 && v <= space[i - 1]))
    errors.push(`space must be ascending, unique px steps. Got [${space.join(", ")}].`);
  else if (!space.every((v) => Number.isInteger(v) && v % 2 === 0))
    craft("space", `space [${space.join(", ")}] has odd or fractional steps; use a 4 px grid with 2 px for fine detail.`);
  for (const [k, v] of Object.entries(layout)) {
    if (!isNum(v, 0, 512)) errors.push(`layout.${k} must be a px number.`);
    else if (!space.includes(v))
      craft(`layout.${k}`, `layout.${k} is ${v}px, which is not a step of the space scale [${space.join(", ")}].`);
  }
  for (const [k, v] of Object.entries(radius)) {
    if (!isNum(v, 0, 999)) errors.push(`radius.${k} must be a px number or an alias like "{radius.md}".`);
    else if (!Number.isInteger(v)) craft(`radius.${k}`, `radius.${k} is ${v}px; use whole pixels.`);
  }
  for (const [k, v] of Object.entries(shadow)) {
    if (typeof v !== "string" || !v.trim()) errors.push(`shadow.${k} must be a CSS box-shadow.`);
  }
  for (const [k, v] of Object.entries(duration)) {
    if (!isNum(v, 0, 2000)) errors.push(`duration.${k} must be milliseconds (0–2000).`);
  }
  if (duration.fast > duration.base || duration.base > duration.slow)
    craft("duration.base", "duration must step up: fast ≤ base ≤ slow.");
  for (const [k, v] of Object.entries(ease)) {
    if (typeof v !== "string" || !/^(cubic-bezier\(.+\)|linear(\(.+\))?|ease(-in|-out|-in-out)?)$/.test(v))
      errors.push(`ease.${k} must be a CSS easing such as cubic-bezier(0.2, 0, 0, 1).`);
  }
  for (const [k, v] of Object.entries(size)) {
    if (!isNum(v, 0, 512)) errors.push(`size.${k} must be a px number.`);
  }
  if (size["control-sm"] > size["control-md"] || size["control-md"] > size["control-lg"])
    craft("size.control-md", "size must step up: control-sm ≤ control-md ≤ control-lg.");

  // --- OS rules: hold for every value, the team's source included --------------
  if (size.touch < 44)
    errors.push(`size.touch is ${size.touch}px; iOS needs at least 44pt and Android 48dp to tap. OS rules win over the source.`);

  // Contrast is reported, not refused: accessibility follows the real app.
  const pairs: [string, string, number][] = [
    ["text", "surface-page", 4.5],
    ["text-secondary", "surface-page", 4.5],
    ["text", "surface", 4.5],
    ["text-on-brand", "background-brand", 4.5],
  ];
  for (const [fg, bg, min] of pairs) {
    const ratio = contrastRatio(color[fg], color[bg]);
    if (ratio !== null && ratio < min)
      warnings.push(`color.${fg} on color.${bg} is ${ratio.toFixed(2)}:1, below ${min}:1 for body text.`);
    const darkRatio = Object.keys(dark).length ? contrastRatio(dark[fg], dark[bg]) : null;
    if (darkRatio !== null && darkRatio < min)
      warnings.push(`In dark, color.${fg} on color.${bg} is ${darkRatio.toFixed(2)}:1, below ${min}:1 for body text.`);
  }
  for (const [k, v] of Object.entries(dark)) {
    if (!CSS_COLOR.test(v.trim())) errors.push(`dark.${k} "${v}" is not a CSS colour.`);
  }

  const origins: Record<string, Origin> = { space: originOf("space") };
  const groupsForOrigin = { font, color, type, layout, radius, shadow, duration, ease, size };
  for (const [g, rec] of Object.entries(groupsForOrigin)) {
    for (const k of Object.keys(rec)) origins[`${g}.${k}`] = originOf(`${g}.${k}`);
  }

  return {
    palette,
    components,
    pointsAt,
    dark,
    darkPointsAt,
    describes,
    origins,
    font,
    color,
    type,
    space,
    layout,
    radius: radius as Record<string, number>,
    shadow,
    duration,
    ease,
    size,
    defaulted,
    errors,
    warnings,
  };
}

/** WCAG contrast for two hex colours; null when either is not plain hex. */
export function contrastRatio(a?: string, b?: string): number | null {
  const lum = (hex?: string) => {
    const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex?.trim() ?? "");
    if (!m) return null;
    const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
    const [r, g, bl] = [0, 2, 4].map((i) => {
      const c = parseInt(h.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const la = lum(a);
  const lb = lum(b);
  if (la === null || lb === null) return null;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export interface TextSizeOptions {
  steps?: readonly { id: string; add: number; addSmall: number; line: number }[];
  smallBelow?: number;
  device?: {
    safeTop: number;
    safeBottom: number;
    navHeight: number;
  };
}

const fontValue = (r: TypeRole, add = 0, line = 0) =>
  `${r.weight} ${r.size + add}px/${r.line + line}px var(--app-family-${r.family})`;

/** The CSS custom properties a design system's surface exposes to screens and platform parts. */
export function foundationsCss(
  dsId: string,
  f: Foundations & Partial<Pick<ResolvedFoundations, "dark">>,
  options?: TextSizeOptions,
): string {
  const scope = `.app-ui[data-ds="${dsId}"]`;
  const lines: string[] = [
    `--app-font: ${f.font.text};`,
    `--app-page-fill: var(--app-color-surface-page);`,
    `--app-surface: var(--app-color-surface);`,
    `--app-header-fill: ${"surface-header" in f.color ? "var(--app-color-surface-header)" : "var(--app-color-surface)"};`,
    `--app-text: var(--app-color-text);`,
  ];
  if (options?.device) {
    lines.push(
      `--app-safe-top: ${options.device.safeTop}px;`,
      `--app-safe-bottom: ${options.device.safeBottom}px;`,
      `--app-nav-height: ${options.device.navHeight}px;`,
    );
  }
  for (const [k, v] of Object.entries(f.font)) lines.push(`--app-family-${k}: ${v};`);
  for (const [k, v] of Object.entries(f.color)) lines.push(`--app-color-${k}: ${v};`);
  // Old names, for projects saved before the rename (see LEGACY_COLOR_NAMES).
  for (const [old, now] of Object.entries(LEGACY_COLOR_NAMES)) {
    if (now in f.color && !(old in f.color)) lines.push(`--app-color-${old}: var(--app-color-${now});`);
  }
  for (const [k, r] of Object.entries(f.type)) {
    lines.push(`--app-font-${k}: ${fontValue(r)};`, `--app-tracking-${k}: ${r.tracking}em;`);
  }
  for (const v of f.space) lines.push(`--app-space-${v}: ${v}px;`);
  for (const [k, v] of Object.entries(f.layout)) lines.push(`--app-${k}: ${v}px;`);
  for (const [k, v] of Object.entries(f.radius)) lines.push(`--app-radius-${k}: ${v}px;`);
  for (const [k, v] of Object.entries(f.shadow)) lines.push(`--app-shadow-${k}: ${v};`);
  for (const [k, v] of Object.entries(f.duration)) lines.push(`--app-duration-${k}: ${v}ms;`);
  for (const [k, v] of Object.entries(f.ease)) lines.push(`--app-ease-${k}: ${v};`);
  for (const [k, v] of Object.entries(f.size)) lines.push(`--app-size-${k}: ${v}px;`);
  let css = `/* Generated from ${dsId}/foundations.json. Do not edit. */\n${scope} {\n  ${lines.join("\n  ")}\n}\n`;
  // The app in dark (DevicePreview sets data-appearance only when the design system has a dark set).
  const dark = Object.entries(f.dark ?? {});
  if (dark.length) {
    css += `${scope}[data-appearance="dark"] {\n  color-scheme: dark;\n  ${dark.map(([k, v]) => `--app-color-${k}: ${v};`).join("\n  ")}\n}\n`;
  }

  const smallBelow = options?.smallBelow ?? 12;
  for (const step of options?.steps ?? []) {
    if (!step.add && !step.addSmall && !step.line) continue;
    const roles = Object.entries(f.type).map(
      ([k, r]) => `--app-font-${k}: ${fontValue(r, r.size < smallBelow ? step.addSmall : step.add, step.line)};`,
    );
    css += `${scope}[data-text-size="${step.id}"] {\n  ${roles.join("\n  ")}\n}\n`;
  }
  return css;
}
