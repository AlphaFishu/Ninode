<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from "vue";
import type { DesignSystemAdapter } from "../../platform/app/types";
import {
  COLOR_GROUPS,
  COLOR_ROLES,
  LAYOUT_ROLES,
  colorGroupOf,
  SHADOW_ROLES,
  SIZE_ROLES,
  TYPE_ROLES,
  contrastRatio,
} from "../../platform/app/foundations";
import { getFoundations } from "../../design-systems";
import { UiBadge, UiButton, UiSectionLabel, UiTabs } from "../ui";

defineOptions({ name: "StudioContractGallery" });

const props = defineProps<{ ds: DesignSystemAdapter }>();

const f = computed(() => getFoundations(props.ds));
const isDefault = (path: string) => f.value.defaulted.includes(path);
const label = (key: string) => key.charAt(0).toUpperCase() + key.slice(1).replaceAll("-", " ");
const notes = computed(() => (props.ds.foundations.notes ?? {}) as Record<string, string>);
const originCount = computed(() => {
  const count = { source: 0, decision: 0, default: 0 };
  for (const origin of Object.values(f.value.origins)) count[origin] += 1;
  return count;
});

const CONTRAST: Record<string, string> = {
  text: "surface-page",
  "text-secondary": "surface-page",
  "text-on-brand": "background-brand",
};
/** What a token points at, in words: "{palette.ink-900}" reads "ink-900"; a mix reads as its parts. */
function pointer(key: string): string {
  const written = f.value.pointsAt[key];
  if (typeof written !== "string" || !written.includes("{")) return "";
  const names = (text: string) => text.replace(/\{(?:palette|color)\.([a-z0-9-]+)\}/g, "$1");
  const faded = /^color-mix\(in srgb, (\{[a-z0-9.-]+\}) (\d+)%, transparent\)$/.exec(written);
  if (faded) return `${names(faded[1])} at ${faded[2]}%`;
  const mixed = /^color-mix\(in srgb, (.+)\)$/.exec(written);
  return mixed ? `mix of ${names(mixed[1])}` : names(written);
}

/** The swatch is drawn on the design system's own surface, so it is filled inline, not by the tool's styles. */
const swatch = (key: string) => ({
  display: "block",
  width: "100%",
  height: "100%",
  borderRadius: "inherit",
  background: `var(--app-color-${key})`,
});

/** One row of a token table: Token · Role · Value. */
interface TokenRow {
  key: string;
  role: string;
  /** What it points at, in words; empty when the value is written out. */
  points: string;
  /** The resolved colour, shown when it is a plain one. */
  resolved: string;
  contrast: { text: string; low: boolean } | null;
  isDefault: boolean;
  dark: boolean;
  seeThrough: boolean;
}
function tokenRow(key: string): TokenRow {
  const value = f.value.color[key];
  const against = CONTRAST[key];
  const ratio = against ? contrastRatio(value, f.value.color[against]) : null;
  const points = pointer(key);
  return {
    key,
    role: f.value.describes[key] || COLOR_ROLES[key as keyof typeof COLOR_ROLES] || "",
    points,
    resolved: points && !/^#[0-9a-f]{3,8}$/i.test(value) ? "" : value,
    contrast: ratio === null ? null : { text: `${ratio.toFixed(2)}:1 on ${against}`, low: ratio < 4.5 },
    isDefault: isDefault(`color.${key}`),
    dark: isVeryDark(value),
    seeThrough: isSeeThrough(value),
  };
}

/**
 * The colour record, read the way Carbon and Atlassian lay theirs out
 * (.md/workbench/design-system-guide.md, section 5): the palette as ramps, then the semantic
 * tokens as one table per element, then each component's own tokens. No cards.
 */
/**
 * A swatch never gets a grey line drawn round it: that changes how the colour reads. Its edge is
 * drawn inside it instead, as a little black on a light colour and a little white on a very dark
 * one, so the edge is the colour itself, slightly shifted (owner, 2026-12-10).
 */
function isVeryDark(value: string): boolean {
  let hex = /#([0-9a-f]{6})\b/i.exec(value)?.[1];
  let alpha = 1;
  const faded = /^color-mix\(in srgb, #([0-9a-f]{6}) (\d+)%, transparent\)$/i.exec(value.trim());
  if (faded) {
    hex = faded[1];
    alpha = Number(faded[2]) / 100;
  }
  const rgb = /^rgb\((\d+) (\d+) (\d+)(?: \/ (\d+)%)?\)$/.exec(value.trim());
  const channels = hex
    ? [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))
    : rgb
      ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])]
      : null;
  if (!channels) return false;
  if (rgb?.[4]) alpha = Number(rgb[4]) / 100;
  // What the eye sees: the colour over the white page it is shown on.
  const [r, g, bl] = channels.map((c) => {
    const seen = (c * alpha + 255 * (1 - alpha)) / 255;
    return seen <= 0.03928 ? seen / 12.92 : ((seen + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * bl < 0.04;
}

/** A see-through colour is shown over a checker, so how much shows through can be seen. */
const isSeeThrough = (value: string) => /transparent\)|\/ \d+%\)/.test(value);

/** Click a value to copy it. The value itself says "Copied" for a moment, where the eye already is. */
const copied = ref<string | null>(null);
let copiedTimer: ReturnType<typeof setTimeout> | undefined;
async function copy(text: string, key: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Where the clipboard is not offered (an embedded pane), copy the older way.
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    const done = document.execCommand("copy");
    field.remove();
    if (!done) return;
  }
  copied.value = key;
  clearTimeout(copiedTimer);
  copiedTimer = setTimeout(() => (copied.value = null), 1200);
}
onBeforeUnmount(() => clearTimeout(copiedTimer));

const paletteFamilies = computed(() => {
  const families = new Map<string, { key: string; step: string; value: string }[]>();
  const base: { key: string; step: string; value: string }[] = [];
  for (const [key, value] of Object.entries(f.value.palette)) {
    // "stone-150" is step 150 of stone; a name without a step (white, black) is a base colour.
    const stepped = /^(.+)-(\d+)$/.exec(key);
    if (!stepped) base.push({ key, step: key, value });
    else families.set(stepped[1], [...(families.get(stepped[1]) ?? []), { key, step: stepped[2], value }]);
  }
  const rows = [...families].map(([name, chips]) => ({
    name,
    use: notes.value[`palette.${name}`] ?? "",
    chips: [...chips].sort((x, y) => Number(x.step) - Number(y.step)),
  }));
  // White opens the first family and black closes it: they are the two ends of the neutrals.
  if (rows.length) {
    rows[0].chips = [
      ...base.filter((c) => c.key !== "black"),
      ...rows[0].chips,
      ...base.filter((c) => c.key === "black"),
    ];
  } else if (base.length) rows.push({ name: "base", use: "", chips: base });
  return rows.map((row) => ({ ...row, chips: row.chips.map((c) => ({ ...c, dark: isVeryDark(c.value) })) }));
});
const componentOf = computed(() => {
  const owner: Record<string, string> = {};
  for (const [name, tokens] of Object.entries(f.value.components)) for (const t of tokens) owner[t] = name;
  return owner;
});
const semanticGroups = computed(() => {
  const keys = Object.keys(f.value.color).filter((key) => !(key in componentOf.value));
  const groups = COLOR_GROUPS.map((group) => ({
    id: group.id as string,
    title: group.title as string,
    about: group.about as string,
    rows: keys.filter((key) => colorGroupOf(key) === group.id).map(tokenRow),
  }));
  const loose = keys.filter((key) => !colorGroupOf(key)).map(tokenRow);
  if (loose.length) {
    groups.push({ id: "other", title: "Not yet named for what it colours", about: "Rename these: a token starts with its element.", rows: loose });
  }
  return groups.filter((group) => group.rows.length);
});
const componentGroups = computed(() =>
  Object.entries(f.value.components).map(([name, tokens]) => ({
    id: name,
    title: label(name),
    rows: tokens.filter((key) => key in f.value.color).map(tokenRow),
  })),
);

/**
 * The three layers are three tabs, so a long record is read one layer at a time. The tab bar
 * stays at the top of the page while its layer is being scrolled, and lets go below it.
 */
type ColourTab = "palette" | "semantic" | "component";
const pickedTab = ref<ColourTab>("palette");
const colourTabs = computed(() => {
  const count = (groups: { rows: unknown[] }[]) => groups.reduce((n, g) => n + g.rows.length, 0);
  const tabs: { id: ColourTab; label: string }[] = [];
  if (paletteFamilies.value.length) {
    tabs.push({ id: "palette", label: `Palette · ${Object.keys(f.value.palette).length}` });
  }
  tabs.push({ id: "semantic", label: `Semantic tokens · ${count(semanticGroups.value)}` });
  if (componentGroups.value.length) {
    tabs.push({ id: "component", label: `Component tokens · ${count(componentGroups.value)}` });
  }
  return tabs;
});
const colourTab = computed<ColourTab>(() =>
  colourTabs.value.some((tab) => tab.id === pickedTab.value) ? pickedTab.value : colourTabs.value[0].id,
);
const TAB_ABOUT: Record<ColourTab, string> = {
  palette: "The colours themselves, each written once. Screens never use these names; tokens point at them.",
  semantic: "What a colour is for. Screens use these names.",
  component: "Colours that belong to one component, named for it first. No other component uses them.",
};
/** Within the semantic tokens: one element at a time, or all of them. */
const pickedElement = ref("all");
const shownGroups = computed(() =>
  pickedElement.value === "all"
    ? semanticGroups.value
    : semanticGroups.value.filter((group) => group.id === pickedElement.value),
);

const colourRef = ref<HTMLElement | null>(null);
const colourBarRef = ref<HTMLElement | null>(null);
/** After a change of layer, start reading it from its top if the bar was already pinned. */
async function showFromTop() {
  await nextTick();
  const box = colourRef.value;
  const bar = colourBarRef.value;
  if (box && bar && bar.getBoundingClientRect().top > box.getBoundingClientRect().top + 1) {
    box.scrollIntoView({ block: "start" });
  }
}
function pickTab(id: string) {
  pickedTab.value = id as ColourTab;
  void showFromTop();
}
function pickElement(id: string) {
  pickedElement.value = id;
  void showFromTop();
}

const typeRoles = computed(() =>
  Object.entries(f.value.type).map(([key, r]) => ({
    key,
    r,
    sample: TYPE_ROLES[key as keyof typeof TYPE_ROLES] ?? label(key),
  })),
);
const sizeRoles = computed(() =>
  Object.entries(f.value.size).map(([key, px]) => ({
    key,
    px,
    purpose: SIZE_ROLES[key as keyof typeof SIZE_ROLES] ?? label(key),
  })),
);
const playing = ref(false);
</script>

<template>
  <section id="ds-contract" class="ds-section">
    <div class="ds-contract-head">
      <h2 class="ds-section-title">Design tokens</h2>
      <span class="ds-preview-caption">
        From source {{ originCount.source }} · Decided {{ originCount.decision }} · Platform default
        {{ originCount.default }}
      </span>
    </div>

    <div v-if="f.errors.length" class="ui-notice ui-notice--warning">
      <strong>This design system breaks its contract</strong>
      <ul>
        <li v-for="e in f.errors" :key="e">{{ e }}</li>
      </ul>
    </div>

    <details v-if="f.warnings.length" class="ds-contract-notes">
      <summary>{{ f.warnings.length }} to review</summary>
      <ul>
        <li v-for="w in f.warnings" :key="w">{{ w }}</li>
      </ul>
    </details>

    <!-- Colour: three layers as three tabs. The palette as fixed swatches, tokens as tables. -->
    <UiSectionLabel id="ds-colour" class="ds-anchor">Colour</UiSectionLabel>
    <div ref="colourRef" class="ds-colour">
      <div ref="colourBarRef" class="ds-colour-bar">
        <UiTabs :items="colourTabs" :model-value="colourTab" aria-label="Colour layers" @update:model-value="pickTab" />
        <div v-if="colourTab === 'semantic'" class="ds-chips" role="group" aria-label="Show one element">
          <button type="button" class="ds-chip-btn" :class="{ 'ds-chip-btn--on': pickedElement === 'all' }" :aria-pressed="pickedElement === 'all'" @click="pickElement('all')">
            All
          </button>
          <button
            v-for="group in semanticGroups"
            :key="group.id"
            type="button"
            class="ds-chip-btn"
            :class="{ 'ds-chip-btn--on': pickedElement === group.id }"
            :aria-pressed="pickedElement === group.id"
            @click="pickElement(group.id)"
          >
            {{ group.title }} <span>{{ group.rows.length }}</span>
          </button>
        </div>
      </div>
      <p class="ds-colour-about">{{ TAB_ABOUT[colourTab] }}</p>

      <!-- Palette -->
      <div v-if="colourTab === 'palette'" class="ds-ramps">
        <div v-for="family in paletteFamilies" :key="family.name" class="ds-ramp">
          <div class="ds-ramp-head">
            <strong>{{ family.name }}</strong>
            <span>{{ family.use }}</span>
          </div>
          <div class="ds-ramp-strip">
            <div v-for="chip in family.chips" :key="chip.key" class="ds-ramp-chip">
              <i :class="{ 'ds-swatch--dark': chip.dark }" :style="{ background: chip.value }" />
              <code>{{ chip.step }}</code>
              <button type="button" class="ds-copy ds-token-quiet" :title="`Copy ${chip.value}`" @click="copy(chip.value, `palette:${chip.key}`)">
                {{ copied === `palette:${chip.key}` ? "Copied" : chip.value }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Semantic tokens -->
      <template v-else-if="colourTab === 'semantic'">
        <!-- How a name is built, shown once on a real one, for whoever is naming a token for the first time -->
        <div class="ds-naming" aria-label="How a token is named">
          <span><code>background</code><small>element</small></span>
          <span><code>brand</code><small>role</small></span>
          <span><code>subtle</code><small>emphasis</small></span>
          <span><code>pressed</code><small>state</small></span>
          <p>A name starts with what is coloured, then says what for. Only the parts a token needs.</p>
        </div>
        <template v-for="group in shownGroups" :key="group.id">
          <div class="ds-token-group">
            <strong>{{ group.title }}</strong>
            <span>{{ group.about }}</span>
          </div>
          <div class="ds-token-table" role="table" :aria-label="`${group.title} colour tokens`">
          <div class="ds-token-row ds-token-row--head" role="row">
            <span role="columnheader">Token</span>
            <span role="columnheader">Role</span>
            <span role="columnheader">Value</span>
          </div>
          <div v-for="t in group.rows" :key="t.key" class="ds-token-row" role="row">
            <span class="ds-token-name" role="cell">
              <span class="ds-token-swatch" :class="{ 'ds-swatch--dark': t.dark, 'ds-swatch--alpha': t.seeThrough }" aria-hidden="true">
                <i class="app-ui" :data-ds="ds.id" :style="swatch(t.key)" />
              </span>
              <button type="button" class="ds-copy" :title="`Copy ${t.key}`" @click="copy(t.key, `name:${t.key}`)">
                {{ copied === `name:${t.key}` ? "Copied" : t.key }}
              </button>
              <UiBadge v-if="t.isDefault" tone="outline">Default</UiBadge>
            </span>
            <span class="ds-token-role" role="cell">{{ t.role }}</span>
            <span class="ds-token-value" role="cell">
              <code v-if="t.points">{{ t.points }}</code>
              <button
                v-if="t.resolved"
                type="button"
                class="ds-copy"
                :class="{ 'ds-token-quiet': t.points }"
                :title="`Copy ${t.resolved}`"
                @click="copy(t.resolved, `value:${t.key}`)"
              >
                {{ copied === `value:${t.key}` ? "Copied" : t.resolved }}
              </button>
              <code v-if="t.contrast" class="ds-token-quiet" :class="{ 'ds-contract-low': t.contrast.low }">{{ t.contrast.text }}</code>
            </span>
          </div>
          </div>
        </template>
      </template>

      <!-- Component tokens -->
      <template v-else>
        <template v-for="group in componentGroups" :key="group.id">
          <div class="ds-token-group">
            <strong>{{ group.title }}</strong>
          </div>
          <div class="ds-token-table" role="table" :aria-label="`${group.title} component tokens`">
          <div class="ds-token-row ds-token-row--head" role="row">
            <span role="columnheader">Token</span>
            <span role="columnheader">Role</span>
            <span role="columnheader">Value</span>
          </div>
          <div v-for="t in group.rows" :key="t.key" class="ds-token-row" role="row">
            <span class="ds-token-name" role="cell">
              <span class="ds-token-swatch" :class="{ 'ds-swatch--dark': t.dark, 'ds-swatch--alpha': t.seeThrough }" aria-hidden="true">
                <i class="app-ui" :data-ds="ds.id" :style="swatch(t.key)" />
              </span>
              <button type="button" class="ds-copy" :title="`Copy ${t.key}`" @click="copy(t.key, `name:${t.key}`)">
                {{ copied === `name:${t.key}` ? "Copied" : t.key }}
              </button>
              <UiBadge v-if="t.isDefault" tone="outline">Default</UiBadge>
            </span>
            <span class="ds-token-role" role="cell">{{ t.role }}</span>
            <span class="ds-token-value" role="cell">
              <code v-if="t.points">{{ t.points }}</code>
              <button
                v-if="t.resolved"
                type="button"
                class="ds-copy"
                :class="{ 'ds-token-quiet': t.points }"
                :title="`Copy ${t.resolved}`"
                @click="copy(t.resolved, `value:${t.key}`)"
              >
                {{ copied === `value:${t.key}` ? "Copied" : t.resolved }}
              </button>
              <code v-if="t.contrast" class="ds-token-quiet" :class="{ 'ds-contract-low': t.contrast.low }">{{ t.contrast.text }}</code>
            </span>
          </div>
          </div>
        </template>
      </template>
    </div>

    <!-- Type -->
    <UiSectionLabel id="ds-type" class="ds-anchor">Typography</UiSectionLabel>
    <div class="ds-contract-rows">
      <div v-for="t in typeRoles" :key="t.key" class="ds-contract-row">
        <div class="ds-contract-meta">
          <div class="ds-contract-name">
            <strong>{{ label(t.key) }}</strong>
            <UiBadge v-if="isDefault(`type.${t.key}`)" tone="outline">Default</UiBadge>
          </div>
          <code class="ds-contract-value">
            {{ t.r.size }}/{{ t.r.line }} · {{ t.r.weight }}{{ t.r.tracking ? ` · ${t.r.tracking}em` : "" }}
          </code>
        </div>
        <div
          class="app-ui"
          :data-ds="ds.id"
          :style="{
            font: `var(--app-font-${t.key})`,
            letterSpacing: `var(--app-tracking-${t.key})`,
            color: 'var(--app-color-text)',
            background: 'transparent',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            minWidth: 0,
          }"
        >
          {{ t.sample }}
        </div>
      </div>
    </div>

    <!-- Spacing -->
    <UiSectionLabel id="ds-spacing" class="ds-anchor">Spacing</UiSectionLabel>
    <div class="ds-contract-scale">
      <div v-for="v in f.space" :key="v" class="ds-contract-step">
        <div
          class="app-ui"
          :data-ds="ds.id"
          :style="{ width: v + 'px', height: v + 'px', minWidth: '1px', background: 'var(--app-color-text-tertiary)' }"
        />
        <code class="ds-contract-value">{{ v }}</code>
      </div>
    </div>
    <div class="ds-contract-rows">
      <div v-for="(purpose, key) in LAYOUT_ROLES" :key="key" class="ds-contract-row" :title="purpose">
        <div class="ds-contract-meta">
          <div class="ds-contract-name">
            <strong>{{ label(key) }}</strong>
            <UiBadge v-if="isDefault(`layout.${key}`)" tone="outline">Default</UiBadge>
          </div>
          <code class="ds-contract-value">{{ f.layout[key] }} px</code>
        </div>
        <div
          class="app-ui"
          :data-ds="ds.id"
          :style="{ width: f.layout[key] + 'px', height: '12px', background: 'var(--app-color-text-tertiary)' }"
        />
      </div>
    </div>

    <!-- Radius -->
    <UiSectionLabel id="ds-radius" class="ds-anchor">Radius</UiSectionLabel>
    <div class="ds-contract-scale">
      <div v-for="(px, key) in f.radius" :key="key" class="ds-contract-step">
        <div
          class="app-ui"
          :data-ds="ds.id"
          :style="{
            width: '56px',
            height: '56px',
            borderRadius: `var(--app-radius-${key})`,
            background: 'var(--app-color-surface-sunken)',
            boxShadow: 'inset 0 0 0 1px var(--app-color-border-strong)',
          }"
        />
        <div class="ds-contract-name">
          <code class="ds-contract-value">{{ label(String(key)) }} · {{ px }}</code>
          <UiBadge v-if="isDefault(`radius.${key}`)" tone="outline">Default</UiBadge>
        </div>
      </div>
    </div>

    <!-- Shadow -->
    <UiSectionLabel id="ds-shadow" class="ds-anchor">Shadow</UiSectionLabel>
    <div class="app-ui ds-contract-stage" :data-ds="ds.id" :style="{ background: 'var(--app-color-surface-page)', display: 'flex', flexWrap: 'wrap', gap: '24px', padding: '24px' }">
      <div
        v-for="(purpose, key) in SHADOW_ROLES"
        :key="key"
        :title="purpose + (isDefault(`shadow.${key}`) ? ' · platform default' : '')"
        :style="{
          width: '120px',
          height: '72px',
          borderRadius: 'var(--app-radius-card)',
          background: 'var(--app-color-surface)',
          boxShadow: `var(--app-shadow-${key})`,
          display: 'grid',
          placeItems: 'center',
          font: 'var(--app-font-caption)',
          color: 'var(--app-color-text-secondary)',
        }"
      >
        {{ label(key) }}
      </div>
    </div>

    <!-- Motion -->
    <div class="ds-contract-name">
      <UiSectionLabel id="ds-motion" class="ds-anchor">Motion</UiSectionLabel>
      <UiButton size="sm" @click="playing = !playing">{{ playing ? "Back" : "Play" }}</UiButton>
    </div>
    <div class="ds-contract-rows">
      <div v-for="(ms, key) in f.duration" :key="key" class="ds-contract-row">
        <div class="ds-contract-meta">
          <div class="ds-contract-name">
            <strong>{{ label(String(key)) }}</strong>
            <UiBadge v-if="isDefault(`duration.${key}`)" tone="outline">Default</UiBadge>
          </div>
          <code class="ds-contract-value">{{ ms }} ms · standard ease</code>
        </div>
        <div class="ds-contract-track">
          <div
            class="app-ui"
            :data-ds="ds.id"
            :style="{
              width: '14px',
              height: '14px',
              borderRadius: '50%',
              background: 'var(--app-color-text-secondary)',
              transform: playing ? 'translateX(calc(240px - 14px))' : 'none',
              transition: `transform var(--app-duration-${key}) var(--app-ease-standard)`,
            }"
          />
        </div>
      </div>
      <div v-for="(curve, key) in f.ease" :key="key" class="ds-contract-row">
        <div class="ds-contract-meta">
          <div class="ds-contract-name">
            <strong>{{ label(String(key)) }} ease</strong>
            <UiBadge v-if="isDefault(`ease.${key}`)" tone="outline">Default</UiBadge>
          </div>
          <code class="ds-contract-value">{{ curve }}</code>
        </div>
        <div class="ds-contract-track">
          <div
            class="app-ui"
            :data-ds="ds.id"
            :style="{
              width: '14px',
              height: '14px',
              borderRadius: '50%',
              background: 'var(--app-color-text-secondary)',
              transform: playing ? 'translateX(calc(240px - 14px))' : 'none',
              transition: `transform var(--app-duration-slow) var(--app-ease-${key})`,
            }"
          />
        </div>
      </div>
    </div>

    <!-- Size -->
    <UiSectionLabel id="ds-size" class="ds-anchor">Size</UiSectionLabel>
    <div class="ds-contract-scale">
      <div v-for="s in sizeRoles" :key="s.key" class="ds-contract-step" :title="s.purpose">
        <div
          class="app-ui"
          :data-ds="ds.id"
          :style="{
            width: s.key.startsWith('control') ? s.px * 2 + 'px' : s.px + 'px',
            height: s.px + 'px',
            borderRadius: s.key.startsWith('control') ? 'var(--app-radius-control)' : '4px',
            background: s.key === 'touch' ? 'transparent' : 'var(--app-color-surface-sunken)',
            boxShadow:
              s.key === 'touch'
                ? 'inset 0 0 0 1px var(--app-color-border-brand)'
                : 'inset 0 0 0 1px var(--app-color-border-strong)',
          }"
        />
        <div class="ds-contract-name">
          <code class="ds-contract-value">{{ label(s.key) }} · {{ s.px }}</code>
          <UiBadge v-if="isDefault(`size.${s.key}`)" tone="outline">Default</UiBadge>
        </div>
      </div>
    </div>

    <details v-if="Object.keys(notes).length" class="ds-contract-notes">
      <summary>Decisions and open questions</summary>
      <dl>
        <template v-for="(text, slot) in notes" :key="slot">
          <dt><code>{{ slot }}</code></dt>
          <dd>{{ text }}</dd>
        </template>
      </dl>
    </details>
  </section>
</template>
