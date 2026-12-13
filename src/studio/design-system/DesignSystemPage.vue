<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import "./design-system.css";
import { useStudioContext } from "../../platform/app/context";
import { designSystemList, getDesignSystem, isSampleDesignSystem } from "../../design-systems";
import { allProductPacks } from "../../products";
import type { CatalogGroup, CatalogRecord } from "../../platform/app/types";
import { osRecord } from "../../platform/os/catalog";
import { searchCatalogConcepts, TOKEN_CONCEPTS, TOKEN_LINKS } from "./catalogSearch";
import { studioIcons } from "../iconRegistry";
import { copyPromptForAgent, designSystemPromptFor } from "../projects/copyPrompt";
import { UiBadge, UiButton, UiSectionLabel, UiSelect } from "../ui";
import LazyCatalogShard from "./LazyCatalogShard.vue";
import ContractGallery from "./ContractGallery.vue";

defineOptions({ name: "StudioDesignSystemPage" });

const emit = defineEmits<{ close: [] }>();
const studio = useStudioContext();

// The records this tab can show: the OS first (the same for every app), then each design system.
const records = computed<readonly CatalogRecord[]>(() => [osRecord, ...designSystemList]);
const selectedDsId = ref(studio.designSystem.id);
const activeDs = computed<CatalogRecord>(
  () => records.value.find((record) => record.id === selectedDsId.value) ?? studio.designSystem,
);
/** The design contract belongs to a design system; the OS record has none. */
const activeAdapter = computed(() => getDesignSystem(activeDs.value.id) ?? null);
/**
 * The list (owner, 2026-12-11): this app's own design system first, with the OS under it (shared by
 * every app, so it needs no heading), then the design systems of the designer's other sources, each
 * naming its source. The starter template is not listed: it is what a new design system is copied
 * from, not anyone's design system.
 */
const STARTER_ID = "starter";
function sourcesUsing(dsId: string): string[] {
  return allProductPacks.filter((pack) => pack.designSystem === dsId).map((pack) => pack.name);
}
const dsGroups = computed(() => {
  const own = studio.designSystem.id;
  const option = (d: CatalogRecord, detail: string) => ({
    value: d.id,
    label: d.name,
    detail,
    // The author's samples are always tagged; the designer's own never (owner, 2026-12-11).
    ...(isSampleDesignSystem(d.id) ? { tag: "Sample" } : {}),
  });
  const others = designSystemList.filter((d) => d.id !== own && d.id !== STARTER_ID);
  return [
    {
      label: `This app · ${studio.pack.name}`,
      options: [
        ...designSystemList
          .filter((d) => d.id === own)
          .map((d) => option(d, d.version ? `v${d.version} · the design system this app uses` : "The design system this app uses")),
        option(osRecord, osRecord.summary ?? "Platform · the same for every app"),
      ],
    },
    ...(others.length
      ? [{
          label: "From your other product profiles",
          note: "These libraries are not used in your current project.",
          options: others.map((d) => option(d, d.version ? `v${d.version}` : "")),
        }]
      : []),
  ];
});
/**
 * A profile still on the starter template has no design system of its own yet (owner, 2026-12-12):
 * say so, say where one comes from, and offer the request for the agent. The starter gallery stays
 * below, named as the placeholder it is.
 */
const onStarter = computed(() => activeDs.value.id === STARTER_ID);

/** Looking at another source's design system: said beside the list. */
const notThisApp = computed(() => {
  const id = activeDs.value.id;
  if (id === studio.designSystem.id || id === osRecord.id) return null;
  const sources = sourcesUsing(id);
  return sources.length ? `From your other product profile · ${sources.join(", ")}` : "Not this app";
});

const FIXED_GROUP_ORDER: readonly CatalogGroup["title"][] = [
  "Foundations",
  "Controls",
  "Components",
  "App patterns",
  "OS patterns",
  "OS parts",
  "OS behaviours",
];

// The token record is platform-owned: every design system gets it first under Foundations.
const navigation = computed<readonly CatalogGroup[]>(() => {
  const groups = activeDs.value.catalogNavigation;
  if (!activeAdapter.value) return groups;
  const foundations = groups.find((g) => g.title === "Foundations");
  return foundations
    ? groups.map((g) => (g === foundations ? { ...g, links: [...TOKEN_LINKS, ...g.links] } : g))
    : [{ title: "Foundations", links: TOKEN_LINKS }, ...groups];
});

const sidebarGroups = computed(() =>
  FIXED_GROUP_ORDER.map((title) => navigation.value.find((group) => group.title === title)).filter(
    (g): g is CatalogGroup => Boolean(g && g.links.length),
  ),
);

const allAnchors = computed(() =>
  sidebarGroups.value.flatMap((group) => group.links.map(([anchor]) => anchor)),
);

const activeAnchor = ref<string>("ds-overview");
const query = ref("");
const searchOpen = ref(false);
const searchCursor = ref(0);
const searchBoxRef = ref<HTMLElement | null>(null);
const searchInputRef = ref<HTMLInputElement | null>(null);
const resetSignal = ref(0);
const forcedShards = ref<Set<string>>(new Set());
const settlingAnchor = ref<string | null>(null);
const sidebarRef = ref<HTMLElement | null>(null);
const mobileNavOpen = ref(false);

const searchResults = computed(() =>
  searchCatalogConcepts(
    query.value,
    [...(activeAdapter.value ? TOKEN_CONCEPTS : []), ...activeDs.value.catalogSearch],
    navigation.value,
  ),
);

const activeSectionLabel = computed(() => {
  if (activeAnchor.value === "ds-overview") return activeAdapter.value ? "Component gallery" : "What the phone does";
  for (const group of sidebarGroups.value) {
    for (const [anchor, label] of group.links) {
      if (anchor === activeAnchor.value) return label;
    }
  }
  return "Sections";
});

watch(query, (val) => {
  searchCursor.value = 0;
  searchOpen.value = val.trim().length > 0;
});

watch(selectedDsId, () => {
  forcedShards.value = new Set();
  activeAnchor.value = "ds-overview";
  settlingAnchor.value = null;
  mobileNavOpen.value = false;
});

function cancelJumpSettlement() {
  settlingAnchor.value = null;
}

function forceUpToAnchor(anchor: string) {
  const shards = activeDs.value.catalog;
  const idx = shards.findIndex((s) => s.anchors.includes(anchor));
  if (idx < 0) return;
  const next = new Set(forcedShards.value);
  for (let i = 0; i <= idx; i++) next.add(shards[i].id);
  forcedShards.value = next;
}

async function jumpToAnchor(anchor: string) {
  searchOpen.value = false;
  mobileNavOpen.value = false;
  activeAnchor.value = anchor;
  if (anchor === "ds-overview") {
    settlingAnchor.value = null;
    document.getElementById("ds-overview")?.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  settlingAnchor.value = anchor;
  forceUpToAnchor(anchor);
  await nextTick();
  document.getElementById(anchor)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function onShardLoaded() {
  if (!settlingAnchor.value) return;
  await nextTick();
  const target = document.getElementById(settlingAnchor.value);
  if (target) target.scrollIntoView({ behavior: "auto", block: "start" });
}

function clearSearch() {
  query.value = "";
  searchOpen.value = false;
  searchCursor.value = 0;
  searchInputRef.value?.focus();
}

function onDocPointerDown(event: PointerEvent) {
  if (!searchOpen.value) return;
  const target = event.target as Node | null;
  if (searchBoxRef.value?.contains(target)) return;
  searchOpen.value = false;
}

function onSearchKey(event: KeyboardEvent) {
  if (event.key === "ArrowDown") {
    event.preventDefault();
    if (searchResults.value.length) {
      searchOpen.value = true;
      searchCursor.value = (searchCursor.value + 1) % searchResults.value.length;
    }
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    if (searchResults.value.length) {
      searchOpen.value = true;
      searchCursor.value =
        (searchCursor.value - 1 + searchResults.value.length) % searchResults.value.length;
    }
  } else if (event.key === "Enter") {
    const picked = searchResults.value[searchCursor.value];
    if (picked) void jumpToAnchor(picked.concept.anchor);
  } else if (event.key === "Escape") {
    searchOpen.value = false;
  }
}

function updateActiveFromScroll() {
  if (settlingAnchor.value) return;
  const threshold = 130;
  let current = "ds-overview";
  for (const anchor of allAnchors.value) {
    const el = document.getElementById(anchor);
    if (!el) continue;
    if (el.getBoundingClientRect().top <= threshold) {
      current = anchor;
    }
  }
  if (current !== activeAnchor.value) {
    activeAnchor.value = current;
    const link = sidebarRef.value?.querySelector<HTMLElement>(`[data-nav-anchor="${current}"]`);
    link?.scrollIntoView({ block: "nearest" });
  }
}

onMounted(() => {
  window.addEventListener("scroll", updateActiveFromScroll, true);
  window.addEventListener("wheel", cancelJumpSettlement, { passive: true });
  window.addEventListener("touchstart", cancelJumpSettlement, { passive: true });
  window.addEventListener("pointerdown", cancelJumpSettlement, { passive: true });
  window.addEventListener("pointerdown", onDocPointerDown, true);
  window.addEventListener("keydown", cancelJumpSettlement);
});

onBeforeUnmount(() => {
  window.removeEventListener("scroll", updateActiveFromScroll, true);
  window.removeEventListener("wheel", cancelJumpSettlement);
  window.removeEventListener("touchstart", cancelJumpSettlement);
  window.removeEventListener("pointerdown", cancelJumpSettlement);
  window.removeEventListener("pointerdown", onDocPointerDown, true);
  window.removeEventListener("keydown", cancelJumpSettlement);
});
</script>

<template>
  <div class="ds-page">
    <header class="ds-topbar">
      <div class="ds-identity">
        <span class="studio-project-tag">Design System</span>
        <UiSelect
          :model-value="selectedDsId"
          :groups="dsGroups"
          size="sm"
          aria-label="Design system"
          @update:model-value="selectedDsId = $event"
        />
        <UiBadge v-if="notThisApp" tone="warning">{{ notThisApp }}</UiBadge>
      </div>

      <div ref="searchBoxRef" class="ds-search-box">
        <div class="ds-search-input-wrap">
          <input
            ref="searchInputRef"
            v-model="query"
            type="text"
            class="ui-search ui-search--sm ds-search-input"
            placeholder="Search components, patterns or what it looks like…"
            aria-label="Search design system"
            @focus="searchOpen = query.trim().length > 0"
            @click="if (query.trim()) searchOpen = true;"
            @keydown="onSearchKey"
          />
          <button
            v-if="query.length"
            type="button"
            class="ds-search-clear"
            aria-label="Clear search"
            @click="clearSearch"
          >
            <svg
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.4"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path :d="studioIcons.close" />
            </svg>
          </button>
        </div>
        <UiButton
          size="sm"
          @click="
            searchResults[searchCursor] && jumpToAnchor(searchResults[searchCursor].concept.anchor)
          "
        >
          Search
        </UiButton>

        <div
          v-if="searchOpen && query.trim()"
          class="ds-search-results"
          role="listbox"
          aria-label="Catalog search results"
        >
          <span class="ui-muted ds-search-count" aria-live="polite">
            {{ searchResults.length }} result{{ searchResults.length === 1 ? "" : "s" }}
          </span>
          <button
            v-for="(item, idx) in searchResults"
            :key="item.concept.anchor"
            type="button"
            role="option"
            class="ds-search-item"
            :class="{ 'ds-search-item--active': idx === searchCursor }"
            :aria-selected="idx === searchCursor"
            @mouseenter="searchCursor = idx"
            @click="jumpToAnchor(item.concept.anchor)"
          >
            <div>
              <strong>{{ item.concept.name }}</strong>
              <small>{{ item.concept.looksLike }}</small>
              <small>{{ item.concept.usedFor }}</small>
            </div>
            <UiBadge :tone="item.kind === 'related' ? 'outline' : 'accent'">
              {{ item.groupLabel }}
            </UiBadge>
          </button>
          <p v-if="!searchResults.length" class="ui-muted ds-search-empty">
            No matching components found.
          </p>
        </div>
      </div>

      <div class="ds-topbar-actions">
        <UiButton size="sm" variant="ghost" @click="resetSignal++">Reset all examples</UiButton>
        <UiButton size="sm" variant="primary" @click="emit('close')">To App ↗</UiButton>
      </div>
    </header>

    <div class="ds-mobile-nav-bar">
      <span class="ui-muted">Section: <strong>{{ activeSectionLabel }}</strong></span>
      <UiButton
        size="sm"
        :variant="mobileNavOpen ? 'accent' : 'default'"
        :aria-expanded="mobileNavOpen"
        @click="mobileNavOpen = !mobileNavOpen"
      >
        {{ mobileNavOpen ? "Hide sections" : "Browse sections" }}
      </UiButton>
    </div>

    <div class="ds-layout">
      <nav
        ref="sidebarRef"
        class="ds-sidebar"
        :class="{ 'ds-sidebar--open': mobileNavOpen }"
        aria-label="Design system sections"
      >
        <!-- No link to the page's top (owner, 2026-12-11: not needed); the sections start the list. -->
        <div v-for="group in sidebarGroups" :key="group.title" class="ds-nav-group">
          <UiSectionLabel>{{ group.title }}</UiSectionLabel>
          <button
            v-for="[anchor, label] in group.links"
            :key="anchor"
            type="button"
            class="ds-nav-link"
            :class="{ 'ds-nav-link--active': activeAnchor === anchor }"
            :data-nav-anchor="anchor"
            @click="jumpToAnchor(anchor)"
          >
            {{ label }}
          </button>
        </div>

        <p class="ds-sidebar-note">
          Everything is on this page. Links scroll directly to each live specimen.
        </p>
      </nav>

      <main class="ds-doc">
        <section v-if="onStarter" class="ds-empty">
          <p class="ds-empty-title">No design system yet</p>
          <p class="ds-empty-body">
            A design system is your app's colours, type, spacing and components. Screens use it, so
            every page looks like your product.
          </p>
          <p class="ds-empty-body">
            It comes from what your team already has. Your AI agent can bring it in from a Figma
            library, a tokens file, your component code or docs, with a little context. Until then,
            the phone uses the placeholder below.
          </p>
          <button type="button" class="ds-empty-ask" @click="copyPromptForAgent(studio, designSystemPromptFor(studio.pack.name), { form: true })">
            <span class="ds-empty-ask-fn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path :d="studioIcons.plus" /></svg>
              Bring in my design system
            </span>
            <span class="ds-empty-ask-detail">Copy a short form, fill it in with your Figma, tokens or code, and send it to your AI agent.</span>
          </button>
        </section>
        <section id="ds-overview" class="ds-intro">
          <template v-if="activeAdapter">
            <span class="ui-overline">{{ activeDs.name }}{{ onStarter ? " · placeholder" : "" }} · v{{ activeDs.version }}</span>
            <h1>Component gallery</h1>
            <p class="ui-muted">
              Live specimens rendered on the <code>{{ activeDs.id }}</code> design-system surface
              with isolated local state. Editing an example never navigates the phone or changes
              product data.
            </p>
          </template>
          <template v-else>
            <span class="ui-overline">{{ activeDs.name }} · {{ activeDs.summary }}</span>
            <h1>What the phone does</h1>
            <p class="ui-muted">
              The parts and behaviours the OS owns, the same for every app. Each specimen is the
              real part, dressed by the design system of the app that is open
              (<code>{{ studio.designSystem.id }}</code>). A design system records only how it
              dresses these; a page never rebuilds them.
            </p>
          </template>
        </section>

        <ContractGallery v-if="activeAdapter" :key="'contract:' + activeAdapter.id" :ds="activeAdapter" />

        <LazyCatalogShard
          v-for="shard in activeDs.catalog"
          :key="activeDs.id + ':' + shard.id"
          :shard="shard"
          :force-mount="forcedShards.has(shard.id)"
          :reset-signal="resetSignal"
          @loaded="onShardLoaded"
        />
      </main>
    </div>
  </div>
</template>
