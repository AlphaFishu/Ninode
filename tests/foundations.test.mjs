import test from "node:test";
import assert from "node:assert/strict";
import { resolveFoundations, foundationsCss } from "../src/platform/app/foundations.ts";

const colors = {
  "surface-page": "#ffffff",
  surface: "#ffffff",
  "background-brand": "#0055ff",
  text: "#111111",
  "text-secondary": "#555555",
  "text-on-brand": "#ffffff",
  "text-success": "#118833",
  "text-danger": "#cc2222",
  "text-warning": "#996600",
  "border-subtle": "#dddddd",
};
const errorsFor = (extra) => resolveFoundations({ color: colors, ...extra }).errors.join("\n");

test("a design system with only its required colours resolves; the rest is reported as platform defaults", () => {
  const r = resolveFoundations({ color: colors });
  assert.deepEqual(r.errors, []);
  assert.ok(r.defaulted.includes("type.body"));
  assert.ok(r.defaulted.includes("space"));
  assert.equal(r.color["border-focused"], "#0055ff", "the focus ring follows the brand colour");
  // The tokens that used to share a name with the text or brand colour are derived from them.
  assert.equal(r.color["background-neutral-bold"], "#111111");
  assert.equal(r.color["border-bold"], "#111111");
  assert.equal(r.color["text-brand"], "#0055ff");
  assert.equal(r.radius.card, r.radius.lg, "radius roles alias the scale");
});

test("the contract refuses values outside the rules", () => {
  assert.match(resolveFoundations({}).errors.join("\n"), /Missing required colour role "color.background-brand"/);
  assert.match(errorsFor({ type: { body: { size: 13.5, line: 18, weight: 400 } } }), /use whole pixels/);
  assert.match(errorsFor({ type: { "title-2": { size: 30, line: 36, weight: 700 } } }), /hierarchy breaks/);
  assert.match(errorsFor({ layout: { "screen-margin": 18 } }), /not a step of the space scale/);
  assert.match(errorsFor({ space: [0, 4, 7, 12] }), /odd or fractional steps/);
  assert.match(errorsFor({ size: { touch: 32 } }), /at least 44pt/);
  assert.match(errorsFor({ radius: { card: "{radius.huge}" } }), /does not exist/);
  assert.match(errorsFor({ colours: {} }), /Unknown group "colours"/);
});

test("the source wins on looks: its values are kept and reported, but OS rules still hold", () => {
  const team = {
    source: { locator: "team library", read: "2026-12-06", slots: ["type", "space", "size"] },
    color: colors,
    type: {
      "headline-large": { size: 31.25, line: 37.5, weight: 700 },
      "body-medium": { size: 13, line: 19.5, weight: 450 },
      "body-small": { size: 12, line: 16, weight: 400 },
      "label-small": { size: 11, line: 16, weight: 500 },
      "title-1": "{type.headline-large}",
      body: "{type.body-medium}",
      subhead: "{type.body-small}",
      caption: "{type.body-small}",
      "caption-small": "{type.label-small}",
    },
    space: [0, 3, 6, 9, 12, 16],
  };
  const r = resolveFoundations(team);
  assert.deepEqual(r.errors, [], "source values break craft rules without being refused");
  assert.equal(r.type["title-1"].size, 31.25, "contract role points at the team's own name");
  assert.equal(r.origins["type.title-1"], "source");
  assert.equal(r.origins["type.display"], "default");
  assert.equal(r.layout["section-gap"], 16, "a default layout value snaps to the team's own scale");
  const unmapped = resolveFoundations({ ...team, type: { body: { size: 13, line: 19, weight: 400 } } });
  assert.match(unmapped.errors.join("\n"), /type.subhead is a platform default: set it from your source/);
  assert.match(r.warnings.join("\n"), /Source kept: type.body is 13px/);
  assert.match(r.warnings.join("\n"), /Source kept: space/);
  assert.match(resolveFoundations({ ...team, size: { touch: 40 } }).errors.join("\n"), /OS rules win/);
  const decided = resolveFoundations({ color: colors, type: { body: { size: 13, line: 19, weight: 400 } } });
  assert.match(decided.errors.join("\n"), /type.body is 13px/, "the same value decided by an agent is refused");
});

test("low contrast is reported as a warning, not refused", () => {
  const r = resolveFoundations({ color: { ...colors, "text-on-brand": "#ffffff", "background-brand": "#ff99aa" } });
  assert.deepEqual(r.errors, []);
  assert.match(r.warnings.join("\n"), /text-on-brand on color.background-brand/);
});

test("the CSS exposes every slot, bridge vars, device insets, and grows type roles per text-size step", () => {
  const r = resolveFoundations({ color: colors });
  const css = foundationsCss("x", r, {
    steps: [{ id: "large", add: 2, addSmall: 1, line: 3 }],
    smallBelow: 12,
    device: { safeTop: 44, safeBottom: 34, navHeight: 48 },
  });
  assert.match(css, /--app-color-background-brand: #0055ff;/);
  assert.match(css, /--app-page-fill: var\(--app-color-surface-page\);/);
  // The names used before 2026-12-10 still resolve, for projects saved with them.
  assert.match(css, /--app-color-primary: var\(--app-color-background-brand\);/);
  assert.match(css, /--app-color-page: var\(--app-color-surface-page\);/);
  assert.match(css, /--app-color-line: var\(--app-color-border-subtle\);/);
  assert.match(css, /--app-surface: var\(--app-color-surface\);/);
  assert.match(css, /--app-header-fill: var\(--app-color-surface\);/);
  assert.match(css, /--app-safe-top: 44px;/);
  assert.match(css, /--app-nav-height: 48px;/);
  assert.match(css, /--app-font-body: 400 17px\/22px var\(--app-family-text\);/);
  assert.match(css, /--app-space-16: 16px;/);
  assert.match(css, /--app-screen-margin: 16px;/);
  assert.match(css, /\[data-text-size="large"\][^}]*--app-font-body: 400 19px\/25px/);
  assert.match(css, /\[data-text-size="large"\][^}]*--app-font-caption-small: 400 12px\/16px/);
});

test("colour is recorded in three layers: palette, roles pointing at it, component colours grouped by component", () => {
  const palette = { "ink-900": "#111111", "ink-500": "#555555", "white": "#ffffff", "stone-200": "#dddddd", "blue-600": "#0055ff", "green-600": "#118833", "red-600": "#cc2222", "amber-700": "#996600", "sand-100": "#f5eedd" };
  const roles = {
    "surface-page": "{palette.white}",
    surface: "{palette.white}",
    "background-brand": "{palette.blue-600}",
    // A token of the system's own says what it is for.
    "background-highlight": { $value: "{palette.sand-100}", $description: "What is included or picked" },
    text: "{palette.ink-900}",
    "text-secondary": "{palette.ink-500}",
    "text-on-brand": "{palette.white}",
    "text-success": "{palette.green-600}",
    "text-danger": "{palette.red-600}",
    "text-warning": "{palette.amber-700}",
    "border-subtle": "{palette.stone-200}",
    overlay: "color-mix(in srgb, {palette.ink-900} 45%, transparent)",
  };
  const component = {
    seat: {
      "seat-background-extra": { $value: "{color.background-highlight}", $description: "A seat with extra legroom" },
      "seat-background-selected": { $value: "{color.background-brand}", $description: "The chosen seat" },
    },
  };
  const r = resolveFoundations({ palette, color: roles, component });
  assert.deepEqual(r.errors, []);
  // A role and a component colour resolve to the palette colour behind them.
  assert.equal(r.color["background-brand"], "#0055ff");
  assert.equal(r.color["seat-background-extra"], "#f5eedd");
  assert.equal(r.color["seat-background-selected"], "#0055ff");
  assert.equal(r.color.overlay, "color-mix(in srgb, #111111 45%, transparent)");
  // Each token says what it is for: its own description, or the contract's for a standard one.
  assert.equal(r.describes["background-highlight"], "What is included or picked");
  assert.equal(r.describes["seat-background-extra"], "A seat with extra legroom");
  assert.equal(r.describes["surface-page"], "The screen itself");
  // The record keeps what each token points at, and which component owns which token.
  assert.equal(r.pointsAt["seat-background-selected"], "{color.background-brand}");
  assert.deepEqual(r.components, { seat: ["seat-background-extra", "seat-background-selected"] });
  // Screens get roles and component colours, never the palette.
  const css = foundationsCss("demo", r);
  assert.match(css, /--app-color-seat-background-extra: #f5eedd;/);
  assert.doesNotMatch(css, /sand-100|--app-palette/);

  const errs = (extra) => resolveFoundations({ palette, color: roles, component, ...extra }).errors.join("\n");
  // With a palette, a colour written anywhere else is refused.
  assert.match(errs({ color: { ...roles, "border-subtle": "#dedede" } }), /color\.border-subtle writes a colour .* write it once in palette/);
  assert.match(errs({ component: { seat: { "seat-background-extra": { $value: "rgb(1 2 3 / 50%)", $description: "x" } } } }), /color\.seat-background-extra writes a colour/);
  assert.match(errs({ palette: { ...palette, bad: "{palette.white}" } }), /palette\.bad .* must be a plain CSS colour/);
  assert.match(errs({ color: { ...roles, "surface-page": "{palette.nope}" } }), /does not exist/);
  // A name says what the token colours first; a component colour starts with its component.
  assert.match(errs({ color: { ...roles, champagne: "{palette.sand-100}" } }), /color\.champagne does not start with what it colours \(surface, background, text, border/);
  assert.match(errs({ component: { seat: { "extra-seat": "{palette.sand-100}" } } }), /component\.seat\.extra-seat must start with its component's name: "seat-…"/);
  // A team that brings its own naming keeps it: a name from their source is kept and reported.
  const theirs = resolveFoundations({
    palette,
    color: { ...roles, champagne: { $value: "{palette.sand-100}", $description: "Their highlight" } },
    component,
    source: { slots: ["color.champagne"] },
  });
  assert.deepEqual(theirs.errors, []);
  assert.match(theirs.warnings.join("\n"), /Source kept: color\.champagne does not start with what it colours/);
  // With a palette, an own token without a $description warns (never blocks a rough draft).
  assert.match(
    resolveFoundations({ palette, color: { ...roles, "background-highlight": "{palette.sand-100}" }, component }).warnings.join("\n"),
    /color\.background-highlight has no "\$description"/,
  );
  // A token is a role or a component colour, and belongs to one component.
  assert.match(errs({ component: { seat: { text: "{palette.white}" } } }), /has the name of a colour role/);
  assert.match(errs({ component: { seat: { "seat-a": "{palette.white}" }, cabin: { "seat-a": "{palette.white}" } } }), /already a colour of another component/);
  // A palette colour nobody points at is reported.
  assert.match(resolveFoundations({ palette: { ...palette, "spare-1": "#123456" }, color: roles, component }).warnings.join("\n"), /palette\.spare-1 is not used/);
  // A design system without a palette is not held to the rule.
  assert.deepEqual(resolveFoundations({ color: colors }).errors, []);
});

test("a dark group gives tokens their dark values; the rest follow them; without one the app stays light", () => {
  const palette = { white: "#FFFFFF", "ink-50": "#F4F4F2", "ink-500": "#76757A", "ink-950": "#111113", "blue-400": "#5B8DEF", "blue-600": "#2F5FD0", "green-700": "#227A4B", "red-600": "#C6362C", "amber-700": "#9C6500", "ink-200": "#DEDDD8", "ink-800": "#2A2A2E" };
  const color = {
    "surface-page": "{palette.ink-50}", surface: "{palette.white}", "background-brand": "{palette.blue-600}",
    text: "{palette.ink-950}", "text-secondary": "{palette.ink-500}", "text-on-brand": "{palette.white}",
    "text-success": "{palette.green-700}", "text-danger": "{palette.red-600}", "text-warning": "{palette.amber-700}",
    "border-subtle": "{palette.ink-200}",
  };
  const light = resolveFoundations({ palette, color });
  assert.deepEqual(light.dark, {});
  assert.doesNotMatch(foundationsCss("t", light), /data-appearance/);

  const f = resolveFoundations({
    palette,
    color,
    dark: { "surface-page": "{palette.ink-950}", text: "{palette.white}", "border-subtle": "{palette.ink-800}", "background-brand": "{palette.blue-400}" },
  });
  assert.deepEqual(f.errors, []);
  assert.equal(f.color["surface-page"], "#F4F4F2");
  assert.equal(f.dark["surface-page"], "#111113");
  // Not named in dark, written in terms of others: follows them into dark.
  assert.equal(f.dark["text-brand"], "#5B8DEF");
  assert.equal(f.dark["border-bold"], "#FFFFFF");
  const css = foundationsCss("t", f);
  assert.match(css, /\.app-ui\[data-ds="t"\]\[data-appearance="dark"\] \{\n  color-scheme: dark;/);
  assert.match(css, /--app-color-surface-page: #111113;/);

  const bad = resolveFoundations({ palette, color, dark: { "surface-nope": "{palette.ink-950}", text: "#000000" } });
  assert.ok(bad.errors.some((e) => e.includes("dark.surface-nope is not a colour token")));
  assert.ok(bad.errors.some((e) => e.includes("dark.text writes a colour")));
});

test("a rough day-1 design system with only the 4 core colours resolves with clear placeholder warnings", () => {
  const rough = resolveFoundations({
    color: {
      "surface-page": "#fafaf9",
      surface: "#ffffff",
      text: "#111111",
      "background-brand": "#1e4b3e",
    },
  });
  assert.deepEqual(rough.errors, []);
  assert.ok(rough.defaulted.includes("color.text-danger"));
  assert.ok(rough.defaulted.includes("color.border-subtle"));
  assert.match(rough.warnings.join("\n"), /color\.text-danger uses a placeholder default/);
  assert.equal(rough.color["text-on-brand"], "#ffffff");
  assert.match(rough.color["text-secondary"], /^color-mix\(/);
});
