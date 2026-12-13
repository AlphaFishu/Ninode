<script setup lang="ts">
import { computed, ref } from "vue";
import { useStudioContext } from "../../../../src/platform/app/context";
import { AppBottomBar } from "../../../../src/platform/app/AppBottomBar";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { NestwayData } from "../data/types";
import { nestwaySession } from "../data/session";
import {
  NestwayButton,
  NestwayIcon,
  NestwaySheet,
} from "../../design-system/components";

/**
 * Search takes over the screen from Explore's search bar (platform "expand" presentation):
 * the field row copies that bar piece for piece, so the morph only grows the frame around it.
 * Usage first: type a place, set dates and guests in sheets, see the stay count, search.
 */
defineOptions({ name: "NestwaySearchPage" });

const props = defineProps<{ data: NestwayData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();
const studio = useStudioContext<NestwayData>();

interface Destination {
  name: string;
  region: string;
  tag: string;
  image: string;
  areas: readonly { name: string; kind: string }[];
}

const destinations: readonly Destination[] = [
  { name: "Kyoto", region: "Japan", tag: "Cedar machiya", image: "/assets/products/nestway/kyoto-machiya.webp", areas: [{ name: "Higashiyama", kind: "Historic ward" }, { name: "Arashiyama", kind: "River district" }, { name: "Gion", kind: "Old town" }] },
  { name: "Hakone", region: "Kanagawa, Japan", tag: "Hinoki onsen", image: "/assets/products/nestway/hakone-onsen.webp", areas: [{ name: "Gora", kind: "Onsen town" }, { name: "Lake Ashi", kind: "Mountain lake" }] },
  { name: "Tokyo", region: "Japan", tag: "City lofts", image: "/assets/products/nestway/shibuya-loft.webp", areas: [{ name: "Shibuya", kind: "City" }, { name: "Tomigaya", kind: "Neighborhood" }] },
  { name: "Naoshima", region: "Seto Inland Sea, Japan", tag: "Art island", image: "/assets/products/nestway/naoshima-concrete.webp", areas: [{ name: "Honmura", kind: "Art house district" }] },
  { name: "Positano", region: "Amalfi Coast, Italy", tag: "Cliffside sea", image: "/assets/products/nestway/amalfi-terrace.webp", areas: [{ name: "Ravello", kind: "Hilltop village" }] },
  { name: "Santorini", region: "Cyclades, Greece", tag: "Caldera cave", image: "/assets/products/nestway/santorini-cave.webp", areas: [{ name: "Oia", kind: "Village" }] },
  { name: "Big Sur", region: "California, USA", tag: "Redwood glass", image: "/assets/products/nestway/big-sur-redwood.webp", areas: [{ name: "Carmel Highlands", kind: "Coastline" }] },
  { name: "Yufuin", region: "Oita, Japan", tag: "Open-air baths", image: "/assets/products/nestway/yufuin-ryokan.webp", areas: [{ name: "Kinrin Lake", kind: "Hot spring area" }] },
  { name: "Copenhagen", region: "Denmark", tag: "Canal warehouse", image: "/assets/products/nestway/copenhagen-harbor-loft.webp", areas: [{ name: "Christianshavn", kind: "Canal district" }] },
  { name: "Kurokawa", region: "Kumamoto, Japan", tag: "Bamboo onsen", image: "/assets/products/nestway/kurokawa-bamboo-onsen.webp", areas: [{ name: "Tanoharu River", kind: "Onsen valley" }] },
  { name: "Lofoten", region: "Norway", tag: "Arctic fjord cabin", image: "/assets/products/nestway/lofoten-fjord-cabin.webp", areas: [{ name: "Reine", kind: "Fishing village" }] },
  { name: "Mallorca", region: "Spain", tag: "Limestone villa", image: "/assets/products/nestway/mallorca-limestone-villa.webp", areas: [{ name: "Deià", kind: "Hilltop village" }] },
  { name: "Jeju Island", region: "South Korea", tag: "Basalt pavilion", image: "/assets/products/nestway/jeju-basalt-house.webp", areas: [{ name: "Aewol", kind: "Coastal trail" }] },
  { name: "Seoul", region: "South Korea", tag: "Courtyard hanok", image: "/assets/products/nestway/seoul-bukchon-hanok.webp", areas: [{ name: "Bukchon", kind: "Historic village" }, { name: "Samcheong-dong", kind: "Gallery lane" }] },
  { name: "Amsterdam", region: "Netherlands", tag: "Canal attic loft", image: "/assets/products/nestway/amsterdam-canal-attic.webp", areas: [{ name: "Jordaan", kind: "Canal district" }] },
];

const recentSearches = [
  { dest: "Kyoto", nights: 3, guests: 2 },
  { dest: "Hakone", nights: 2, guests: 2 },
] as const;

// ---- Trip state (starts from the current search, so the field matches Explore's bar exactly)
const dest = ref(props.data.search.destination);
const nights = ref(props.data.search.nights);
const startDay = ref(14); // index from May 1 (May = 1..31, June = 32..61)
// Clear empties dates and guests; "Show stays" then searches any dates / any guests.
const hasDates = ref(!nestwaySession.anyDates);
const adults = ref(nestwaySession.anyGuests ? 0 : Math.max(1, props.data.search.guests));
const children = ref(0);
const infants = ref(0);
const totalGuests = computed(() => adults.value + children.value);

const months = [
  { name: "May 2026", short: "May", offset: 0, leading: 5, days: 31 },
  { name: "June 2026", short: "Jun", offset: 31, leading: 1, days: 30 },
] as const;
const weekdays = ["S", "M", "T", "W", "T", "F", "S"] as const;
const endDay = computed(() => Math.min(61, startDay.value + nights.value));

function dayLabel(index: number) {
  const m = index > 31 ? months[1] : months[0];
  return `${m.short} ${index - m.offset}`;
}

const guestWord = (n: number) => `${n} ${n === 1 ? "guest" : "guests"}`;
/** Same text as Explore's search bar, so the morph never swaps a line. */
const tripLine = computed(
  () =>
    `${hasDates.value ? `${nights.value} nights` : "Any dates"} · ${totalGuests.value ? guestWord(totalGuests.value) : "Any guests"}`,
);
const datesLabel = computed(() => {
  if (!hasDates.value) return "Add dates";
  const [from, to] = [dayLabel(startDay.value), dayLabel(endDay.value)];
  const sameMonth = from.split(" ")[0] === to.split(" ")[0];
  return `${from} – ${sameMonth ? to.split(" ")[1] : to}`;
});
const guestsLabel = computed(() => {
  if (!totalGuests.value && !infants.value) return "Add guests";
  const parts = [guestWord(totalGuests.value)];
  if (infants.value) parts.push(`${infants.value} ${infants.value === 1 ? "infant" : "infants"}`);
  return parts.join(", ");
});

// ---- Destination matching
const query = computed(() => dest.value.trim().toLowerCase());

function stayCount(place: string) {
  const p = place.toLowerCase();
  return props.data.listings.filter(
    (l) =>
      l.maxGuests >= totalGuests.value &&
      `${l.location} ${l.title}`.toLowerCase().includes(p),
  ).length;
}

interface MatchRow {
  key: string;
  label: string;
  detail: string;
  value: string;
  area: boolean;
}
const matches = computed<MatchRow[]>(() => {
  const q = query.value;
  if (!q) return [];
  const rows: MatchRow[] = [];
  for (const d of destinations) {
    const placeHit = `${d.name} ${d.region}`.toLowerCase().includes(q);
    const areas = d.areas.filter((a) => a.name.toLowerCase().includes(q));
    if (!placeHit && !areas.length) continue;
    rows.push({ key: d.name, label: d.name, detail: d.region, value: d.name, area: false });
    for (const a of placeHit ? d.areas : areas) {
      rows.push({ key: `${d.name}-${a.name}`, label: a.name, detail: `${a.kind} · ${d.name}`, value: d.name, area: true });
    }
  }
  return rows.slice(0, 8);
});

function highlight(text: string) {
  const i = text.toLowerCase().indexOf(query.value);
  if (!query.value || i < 0) return { before: text, hit: "", after: "" };
  return { before: text.slice(0, i), hit: text.slice(i, i + query.value.length), after: text.slice(i + query.value.length) };
}

const resultCount = computed(() =>
  props.data.listings.filter(
    (l) =>
      l.maxGuests >= totalGuests.value &&
      (!query.value || `${l.location} ${l.title} ${l.subtitle}`.toLowerCase().includes(query.value)),
  ).length,
);

// ---- Mock nightly prices on the calendar: lowest matching stay, more on Fri/Sat, a little drift.
const basePrice = computed(() => {
  const hits = props.data.listings.filter(
    (l) => !query.value || `${l.location} ${l.title}`.toLowerCase().includes(query.value),
  );
  return Math.min(...(hits.length ? hits : props.data.listings).map((l) => l.priceNight));
});
function dayPrice(index: number) {
  const weekday = (index + 4) % 7; // May 1, 2026 is a Friday
  const weekend = weekday === 5 || weekday === 6;
  return Math.round(basePrice.value * (weekend ? 1.18 : 1) * (1 + (((index * 37) % 9) - 4) / 100));
}

// ---- Sheets
const sheet = ref<"none" | "dates" | "guests">("none");
const pickingEnd = ref(false);

function openSheet(which: "dates" | "guests") {
  studio.os.closeKeyboard();
  (document.activeElement as HTMLElement | null)?.blur();
  pickingEnd.value = false;
  sheet.value = which;
}

function tapDay(index: number) {
  if (!pickingEnd.value || index <= startDay.value) {
    hasDates.value = true;
    startDay.value = index;
    pickingEnd.value = true;
    return;
  }
  nights.value = Math.min(14, index - startDay.value);
  pickingEnd.value = false;
}

// Adults can be 0 only while nobody else is coming; adding a child or infant brings one adult.
const minAdults = computed(() => (children.value || infants.value ? 1 : 0));
function step(which: "adults" | "children" | "infants", delta: number) {
  if (which === "adults") adults.value = Math.min(8 - children.value, Math.max(minAdults.value, adults.value + delta));
  if (which === "children") children.value = Math.min(8 - Math.max(1, adults.value), Math.max(0, children.value + delta));
  if (which === "infants") infants.value = Math.min(4, Math.max(0, infants.value + delta));
  if (which !== "adults" && delta > 0 && !adults.value) adults.value = 1;
}

// ---- Actions
function choose(place: string, recentNights?: number, recentGuests?: number) {
  dest.value = place;
  if (recentNights) {
    nights.value = recentNights;
    hasDates.value = true;
  }
  if (recentGuests) {
    adults.value = recentGuests;
    children.value = 0;
  }
  studio.os.closeKeyboard();
  (document.activeElement as HTMLElement | null)?.blur();
}

function clearAll() {
  dest.value = "";
  hasDates.value = false;
  pickingEnd.value = false;
  adults.value = 0;
  children.value = 0;
  infants.value = 0;
}

function cancel() {
  // Cancel discards edits; restoring them first keeps the closing field identical to the bar.
  dest.value = props.data.search.destination;
  nights.value = props.data.search.nights;
  hasDates.value = !nestwaySession.anyDates;
  adults.value = nestwaySession.anyGuests ? 0 : Math.max(1, props.data.search.guests);
  children.value = 0;
  infants.value = 0;
  studio.os.closeKeyboard();
  if (!studio.back()) studio.closeTo("search");
}

function search() {
  studio.os.closeKeyboard();
  studio.editPreviewData((cur) => {
    cur.search.destination = dest.value.trim();
    cur.search.nights = nights.value;
    cur.search.guests = Math.max(1, totalGuests.value);
  });
  nestwaySession.anyDates = !hasDates.value;
  nestwaySession.anyGuests = !totalGuests.value;
  emit("action", { id: "apply-search" });
}
</script>

<template>
  <div class="nw-sp">
    <!-- One card grows out of Explore's search bar; its first row is that bar, unchanged. -->
    <div class="nw-sp-card" data-expand-target>
      <div class="nw-sp-field" data-expand-anchor>
        <label class="nw-sp-hit">
          <span class="nw-sp-ico">
            <NestwayIcon role="nav-search" :size="17" :stroke-width="2.2" />
          </span>
          <span class="nw-sp-copy">
            <input
              v-model="dest"
              type="search"
              placeholder="Where are you headed?"
              aria-label="Destination"
              enterkeyhint="search"
              autocomplete="off"
              data-expand-autofocus
              @keydown.enter.prevent="search"
            />
            <small>{{ tripLine }}</small>
          </span>
        </label>
        <span class="nw-sp-div" aria-hidden="true" />
        <button type="button" class="nw-sp-cancel" @click="cancel">Cancel</button>
      </div>

      <div class="nw-sp-scroll">
      <div class="nw-sp-trip" data-expand-fade>
        <button type="button" class="nw-sp-chip" @click="openSheet('dates')">
          <NestwayIcon role="calendar" :size="16" :stroke-width="1.9" />
          <span class="nw-num">{{ datesLabel }}</span>
        </button>
        <button type="button" class="nw-sp-chip" @click="openSheet('guests')">
          <NestwayIcon role="users" :size="16" :stroke-width="1.9" />
          <span class="nw-num">{{ guestsLabel }}</span>
        </button>
      </div>

    <div class="nw-sp-body" data-expand-fade>
      <!-- Typing: live matches -->
      <section v-if="query" class="nw-sp-section" aria-label="Matching places">
        <button
          v-for="row in matches"
          :key="row.key"
          type="button"
          class="nw-sp-row"
          :class="{ 'nw-sp-row--area': row.area }"
          @click="choose(row.value)"
        >
          <span class="nw-sp-row-ico">
            <NestwayIcon role="location-pin" :size="18" :stroke-width="1.9" />
          </span>
          <span class="nw-sp-row-copy">
            <strong>{{ highlight(row.label).before }}<mark>{{ highlight(row.label).hit }}</mark>{{ highlight(row.label).after }}</strong>
            <small>{{ row.detail }}</small>
          </span>
        </button>
        <p v-if="!matches.length" class="nw-sp-empty">
          No places match “{{ dest }}”. Try Kyoto, Hakone or Positano.
        </p>
      </section>

      <template v-else>
        <section class="nw-sp-section" aria-labelledby="nw-sp-recent">
          <h2 id="nw-sp-recent" class="nw-sp-head">Recent</h2>
          <button
            v-for="r in recentSearches"
            :key="r.dest"
            type="button"
            class="nw-sp-row"
            @click="choose(r.dest, r.nights, r.guests)"
          >
            <span class="nw-sp-row-ico">
              <NestwayIcon role="nav-search" :size="17" :stroke-width="2" />
            </span>
            <span class="nw-sp-row-copy">
              <strong>{{ r.dest }}</strong>
              <small class="nw-num">{{ r.nights }} nights · {{ guestWord(r.guests) }}</small>
            </span>
          </button>
        </section>

        <section class="nw-sp-section" aria-labelledby="nw-sp-suggested">
          <h2 id="nw-sp-suggested" class="nw-sp-head">Suggested</h2>
          <button
            v-for="d in destinations"
            :key="d.name"
            type="button"
            class="nw-sp-row"
            @click="choose(d.name)"
          >
            <img class="nw-sp-thumb" :src="d.image" alt="" loading="lazy" />
            <span class="nw-sp-row-copy">
              <strong>{{ d.name }}</strong>
              <small>{{ d.region }} · {{ d.tag }}</small>
            </span>
            <span class="nw-sp-count nw-num">{{ stayCount(d.name) }} {{ stayCount(d.name) === 1 ? "stay" : "stays" }}</span>
          </button>
        </section>
      </template>
    </div>
      </div>
    </div>

    <AppBottomBar fill="transparent">
      <div class="nw-sp-bar">
        <NestwayButton variant="ghost" size="md" @click="clearAll">Clear</NestwayButton>
        <NestwayButton variant="primary" size="md" :disabled="!resultCount" @click="search">
          {{ resultCount ? `Show ${resultCount} ${resultCount === 1 ? "stay" : "stays"}` : "No stays" }}
        </NestwayButton>
      </div>
    </AppBottomBar>

    <NestwaySheet :open="sheet === 'dates'" title="Dates" @close="sheet = 'none'">
      <div class="nw-sp-range nw-num">
        <span><small>Check-in</small><strong>{{ hasDates ? dayLabel(startDay) : "Add" }}</strong></span>
        <span><small>Check-out</small><strong>{{ hasDates && !pickingEnd ? dayLabel(endDay) : "Add" }}</strong></span>
        <span><small>Nights</small><strong>{{ hasDates && !pickingEnd ? nights : "–" }}</strong></span>
      </div>
      <div class="nw-sp-week" aria-hidden="true">
        <span v-for="(w, i) in weekdays" :key="i">{{ w }}</span>
      </div>
      <div class="nw-sp-months">
        <section v-for="m in months" :key="m.name" class="nw-sp-month">
          <h3>{{ m.name }}</h3>
          <div class="nw-sp-grid nw-num">
            <span v-for="p in m.leading" :key="`p${p}`" />
            <button
              v-for="d in m.days"
              :key="d"
              type="button"
              class="nw-sp-day"
              :class="{
                'nw-sp-day--edge': hasDates && (m.offset + d === startDay || (!pickingEnd && m.offset + d === endDay)),
                'nw-sp-day--span': hasDates && !pickingEnd && m.offset + d > startDay && m.offset + d < endDay,
              }"
              :aria-label="`${m.short} ${d}, $${dayPrice(m.offset + d)} a night`"
              @click="tapDay(m.offset + d)"
            >
              <span>{{ d }}</span>
              <small>${{ dayPrice(m.offset + d) }}</small>
            </button>
          </div>
        </section>
      </div>
      <template #footer>
        <div class="nw-sp-sheet-foot">
          <span class="nw-num">{{ pickingEnd ? "Pick check-out" : hasDates ? `${datesLabel} · ${nights} nights` : "Pick check-in" }}</span>
          <NestwayButton variant="primary" size="md" @click="sheet = 'none'">Done</NestwayButton>
        </div>
      </template>
    </NestwaySheet>

    <NestwaySheet :open="sheet === 'guests'" title="Guests" @close="sheet = 'none'">
      <div class="nw-sp-guests">
        <div
          v-for="g in ([
            { id: 'adults', label: 'Adults', note: '13 and over', value: adults, min: minAdults, max: 8 - children },
            { id: 'children', label: 'Children', note: '2 to 12', value: children, min: 0, max: 8 - Math.max(1, adults) },
            { id: 'infants', label: 'Infants', note: 'Under 2', value: infants, min: 0, max: 4 },
          ] as const)"
          :key="g.id"
          class="nw-sp-guest"
        >
          <span class="nw-sp-row-copy">
            <strong>{{ g.label }}</strong>
            <small>{{ g.note }}</small>
          </span>
          <span class="nw-sp-stepper">
            <button type="button" :aria-label="`Fewer ${g.label.toLowerCase()}`" :disabled="g.value <= g.min" @click="step(g.id, -1)">
              <NestwayIcon role="minus" :size="16" :stroke-width="2" />
            </button>
            <span class="nw-num" aria-live="polite">{{ g.value }}</span>
            <button type="button" :aria-label="`More ${g.label.toLowerCase()}`" :disabled="g.value >= g.max" @click="step(g.id, 1)">
              <NestwayIcon role="plus" :size="16" :stroke-width="2" />
            </button>
          </span>
        </div>
      </div>
      <template #footer>
        <div class="nw-sp-sheet-foot">
          <span class="nw-num">{{ guestsLabel }}</span>
          <NestwayButton variant="primary" size="md" @click="sheet = 'none'">Done</NestwayButton>
        </div>
      </template>
    </NestwaySheet>
  </div>
</template>

<style scoped>
/* The page is transparent: Explore stays visible, frosted, behind the card (platform backdrop). */
.nw-sp {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: var(--app-space-4) var(--app-screen-margin) var(--app-space-12);
}

/* ---- The card (its first row has exactly the geometry of Explore's .nw-search-dock) */
.nw-sp-card {
  flex: 0 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-control);
  background: var(--app-color-surface);
  box-shadow: var(--app-shadow-raised);
  overflow: hidden;
}
.nw-sp-field {
  flex: none;
  display: flex;
  align-items: center;
  border-bottom: 1px solid var(--app-color-border);
}
.nw-sp-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}
.nw-sp-scroll::-webkit-scrollbar {
  display: none;
}
.nw-sp-hit {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: var(--app-space-12);
  padding: var(--app-space-8) var(--app-space-12);
}
.nw-sp-ico {
  flex: none;
  display: inline-flex;
  color: var(--app-color-text);
}
.nw-sp-copy {
  flex: 1;
  display: grid;
  min-width: 0;
  gap: 1px;
}
.nw-sp-copy input {
  width: 100%;
  min-width: 0;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  font: var(--app-font-subhead);
  font-weight: 600;
  color: var(--app-color-text);
  appearance: none;
}
.nw-sp-copy input::placeholder {
  color: var(--app-color-text-tertiary);
  font-weight: 400;
  opacity: 1;
}
.nw-sp-copy input::-webkit-search-cancel-button {
  appearance: none;
}
.nw-sp-copy small {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.nw-sp-div {
  flex: none;
  width: 1px;
  height: var(--app-space-24);
  background: var(--app-color-border);
}
.nw-sp-cancel {
  flex: none;
  min-height: var(--app-size-control-md);
  padding: 0 var(--app-space-12);
  border: 0;
  background: transparent;
  color: var(--app-color-text);
  font: var(--app-font-caption);
  font-weight: 600;
}
.nw-sp-cancel:active {
  background: var(--app-color-background-neutral);
}

.nw-sp-trip {
  padding: var(--app-space-12) var(--app-space-12) 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--app-inline-gap);
}
.nw-sp-chip {
  display: flex;
  align-items: center;
  gap: var(--app-space-8);
  min-height: var(--app-size-touch);
  padding: 0 var(--app-space-12);
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-control);
  background: var(--app-color-surface);
  color: var(--app-color-text);
  font: var(--app-font-subhead);
  text-align: left;
}
.nw-sp-chip span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nw-sp-chip:active {
  background: var(--app-color-surface-sunken);
}

/* ---- Body lists */
.nw-sp-body {
  display: grid;
  gap: var(--app-space-8);
  padding: var(--app-space-8) 0 var(--app-space-16);
}
.nw-sp-section {
  display: grid;
}
.nw-sp-head {
  margin: 0;
  padding: var(--app-space-12) var(--app-space-16) var(--app-space-4);
  font: var(--app-font-subhead);
  font-weight: 600;
  color: var(--app-color-text-secondary);
}
.nw-sp-row {
  display: flex;
  align-items: center;
  gap: var(--app-space-12);
  min-height: var(--app-size-control-lg);
  padding: var(--app-space-8) var(--app-space-16);
  border: 0;
  background: transparent;
  color: var(--app-color-text);
  text-align: left;
}
.nw-sp-row:active {
  background: var(--app-color-surface-sunken);
}
.nw-sp-row--area {
  padding-left: calc(var(--app-space-16) + var(--app-space-24));
}
.nw-sp-row-ico {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-touch);
  height: var(--app-size-touch);
  border-radius: var(--app-radius-xs);
  background: var(--app-color-surface-sunken);
  color: var(--app-color-text-secondary);
}
.nw-sp-row--area .nw-sp-row-ico {
  background: transparent;
}
.nw-sp-thumb {
  flex: none;
  width: var(--app-size-touch);
  height: var(--app-size-touch);
  border-radius: var(--app-radius-xs);
  object-fit: cover;
  background: var(--app-color-surface-sunken);
}
.nw-sp-row-copy {
  flex: 1;
  min-width: 0;
  display: grid;
  gap: 2px;
}
.nw-sp-row-copy strong {
  font: var(--app-font-body);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nw-sp-row-copy strong mark {
  background: transparent;
  color: inherit;
  font-weight: 700;
}
.nw-sp-row-copy small {
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nw-sp-count {
  flex: none;
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
}
.nw-sp-empty {
  margin: 0;
  padding: var(--app-space-16);
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
}

/* ---- Bottom bar (platform-pinned on the frosted backdrop; the card ends above it) */
.nw-sp-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-12);
  padding: var(--app-space-12) var(--app-screen-margin);
}

/* ---- Dates sheet */
.nw-sp-range {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--app-space-8);
  padding-bottom: var(--app-space-12);
  border-bottom: 1px solid var(--app-color-border-subtle);
}
.nw-sp-range span {
  display: grid;
  gap: 2px;
}
.nw-sp-range small {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-sp-range strong {
  font: var(--app-font-body-strong);
}
.nw-sp-week,
.nw-sp-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
}
.nw-sp-week {
  padding: var(--app-space-12) 0 var(--app-space-4);
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
  text-align: center;
}
/* Months scroll inside a capped area so the sheet stays below full height and floats like Guests. */
.nw-sp-months {
  max-height: calc(var(--app-size-control-lg) * 5.5);
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}
.nw-sp-month h3 {
  margin: var(--app-space-12) 0 var(--app-space-8);
  font: var(--app-font-body-strong);
}
.nw-sp-day {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  height: var(--app-size-control-lg);
  border: 0;
  background: transparent;
  color: var(--app-color-text);
  font: var(--app-font-body);
}
.nw-sp-day small {
  font: var(--app-font-caption-small);
  color: var(--app-color-text-tertiary);
}
.nw-sp-day--span {
  background: var(--app-color-surface-sunken);
}
.nw-sp-day--edge {
  border-radius: var(--app-radius-control);
  background: var(--app-color-background-neutral-bold);
  color: var(--app-color-text-inverse);
  font-weight: 600;
}
.nw-sp-day--edge small {
  color: var(--app-color-text-inverse);
}
.nw-sp-sheet-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-12);
  padding: var(--app-space-12) var(--app-screen-margin) var(--app-space-8);
  border-top: 1px solid var(--app-color-border-subtle);
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}

/* ---- Guests sheet */
.nw-sp-guests {
  display: grid;
}
.nw-sp-guest {
  display: flex;
  align-items: center;
  gap: var(--app-space-12);
  min-height: var(--app-size-control-lg);
  border-bottom: 1px solid var(--app-color-border-subtle);
}
.nw-sp-guest:last-child {
  border-bottom: 0;
}
.nw-sp-stepper {
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-12);
  font: var(--app-font-body-strong);
}
.nw-sp-stepper span {
  min-width: var(--app-space-16);
  text-align: center;
}
.nw-sp-stepper button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-control-sm);
  height: var(--app-size-control-sm);
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface);
  color: var(--app-color-text);
}
.nw-sp-stepper button:disabled {
  opacity: 0.35;
}
</style>
