<script setup lang="ts">
import { computed } from "vue";
import shapes from "./route-map-shapes.json";

/**
 * A flight on a real map: land, sea, lakes and country borders, with the route drawn as it is
 * flown (the shortest way over the globe, which bows towards the pole on a long flight).
 *
 * The ground takes its colours from the map on a phone (blue sea, green land, sand where it is
 * dry, ice on Greenland, soft purple borders), drawn flat and crisp. Owner, 2026-12-10: a
 * brand-tinted ground was "too brand"; a version with blurred coasts and a noise texture was
 * "cheap and blurry", its contrast "too strong". So: no blur, no texture, soft colours, and the
 * card's edge is the design system's own. One solid line for the flight; markers as white discs
 * with a soft shadow, the aircraft at the start turned to its heading; names with a halo. Only
 * the flight line and markers are Meridian's colour.
 *
 * The shapes are Natural Earth's (naturalearthdata.com, public domain), cut down to Europe and
 * the North Atlantic and simplified: fine around western Europe, coarse across the ocean. Each
 * shape is a flat list of longitude, latitude in hundredths of a degree. A route outside that
 * area (west of 95°W, east of 32°E, south of 18°N) needs the shapes file cut again, wider.
 */
defineOptions({ name: "MeridianRouteMap" });

interface Place {
  code: string;
  /** Latitude and longitude in degrees. */
  at: readonly [number, number];
}
const props = defineProps<{ from: Place; to: Place; label?: string }>();
/** Ids for the filters and clip, unique per map: several maps can be on one page. */
const uid = `mv-rmap-${Math.random().toString(36).slice(2, 8)}`;

const W = 313;
const H = 150;
/** Room kept clear round the route for the airport names, and how close the map ever zooms (px per degree). */
const PAD = { x: 40, top: 34, bottom: 38 };
const MAX_ZOOM = 30;

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Points along the shortest way over the globe between two places, as [lat, lon]. */
function greatCircle(a: readonly [number, number], b: readonly [number, number], steps = 48) {
  const v = ([lat, lon]: readonly [number, number]) =>
    [Math.cos(rad(lat)) * Math.cos(rad(lon)), Math.cos(rad(lat)) * Math.sin(rad(lon)), Math.sin(rad(lat))] as const;
  const p = v(a);
  const q = v(b);
  const w = Math.acos(Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const s1 = w ? Math.sin((1 - t) * w) / Math.sin(w) : 1 - t;
    const s2 = w ? Math.sin(t * w) / Math.sin(w) : t;
    const [x, y, z] = [s1 * p[0] + s2 * q[0], s1 * p[1] + s2 * q[1], s1 * p[2] + s2 * q[2]];
    return [deg(Math.atan2(z, Math.hypot(x, y))), deg(Math.atan2(y, x))] as const;
  });
}

type Ring = readonly number[];
const boxOf = (ring: Ring) => {
  let [w, e, s, n] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < ring.length; i += 2) {
    w = Math.min(w, ring[i]);
    e = Math.max(e, ring[i]);
    s = Math.min(s, ring[i + 1]);
    n = Math.max(n, ring[i + 1]);
  }
  return [w / 100, e / 100, s / 100, n / 100] as const;
};
const boxed = (rings: readonly Ring[]) => rings.map((ring) => ({ ring, box: boxOf(ring) }));
const ALL_LAND = boxed(shapes.land);
/** Greenland and the Canadian arctic islands are ice; the rest of the land is green. */
const isIce = (s: (typeof ALL_LAND)[number]) => s.box[0] < -40 && s.box[2] > 59;
const LAND = ALL_LAND.filter((s) => !isIce(s));
const ICE = ALL_LAND.filter(isIce);
const LAKES = boxed(shapes.lakes);
const BORDERS = boxed(shapes.borders);

const map = computed(() => {
  const way = greatCircle(props.from.at, props.to.at);
  const lats = way.map((p) => p[0]);
  const lons = way.map((p) => p[1]);
  const [south, north, west, east] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
  // A flat map that is true to scale at the middle of the route: a degree of longitude is
  // narrower than a degree of latitude by the cosine of the latitude.
  const squeeze = Math.cos(rad((south + north) / 2));
  const zoom = Math.min(
    MAX_ZOOM,
    (W - 2 * PAD.x) / Math.max(0.01, (east - west) * squeeze),
    (H - PAD.top - PAD.bottom) / Math.max(0.01, north - south),
  );
  const midLon = (west + east) / 2;
  const midLat = (south + north) / 2;
  const midY = PAD.top + (H - PAD.top - PAD.bottom) / 2;
  const x = (lon: number) => W / 2 + (lon - midLon) * squeeze * zoom;
  const y = (lat: number) => midY + (midLat - lat) * zoom;
  const r = (n: number) => Math.round(n * 10) / 10;

  // Only what the card shows is drawn.
  const view = [midLon - W / 2 / squeeze / zoom, midLon + W / 2 / squeeze / zoom, midLat - (H - midY) / zoom, midLat + midY / zoom];
  const seen = (box: readonly number[]) => box[1] > view[0] && box[0] < view[1] && box[3] > view[2] && box[2] < view[3];
  const draw = (list: typeof LAND, close: boolean) =>
    list
      .filter((s) => seen(s.box))
      .map(({ ring }) => {
        let d = "";
        for (let i = 0; i < ring.length; i += 2) d += `${i ? "L" : "M"}${r(x(ring[i] / 100))} ${r(y(ring[i + 1] / 100))}`;
        return close ? `${d}Z` : d;
      })
      .join("");

  const a = [x(props.from.at[1]), y(props.from.at[0])] as const;
  const b = [x(props.to.at[1]), y(props.to.at[0])] as const;
  // A name sits on the far side of its airport from the other one, so the route never runs through it.
  const name = (p: readonly [number, number], other: readonly [number, number], gap: number) => ({
    x: r(p[0]),
    y: r(p[1] <= other[1] && Math.abs(p[1] - other[1]) > 6 ? p[1] - gap : p[1] + gap + 9),
    anchor: p[0] < 34 ? "start" : p[0] > W - 34 ? "end" : "middle",
  });
  return {
    land: draw(LAND, true),
    ice: draw(ICE, true),
    // Sand fades in from 38°N to full at 31°N (North Africa).
    // Dry land is the Sahara and the lands east of it: south of the Mediterranean, never the Americas.
    dry: { top: Math.round(y(38)), bottom: Math.round(y(31)), west: Math.round(x(-20)) },
    // The sea lightens towards the coast in three bands, wider as the map zooms in.
    lakes: draw(LAKES, true),
    borders: draw(BORDERS, false),
    route: way.map((p, i) => `${i ? "L" : "M"}${r(x(p[1]))} ${r(y(p[0]))}`).join(""),
    // Which way the aircraft points as it leaves: clockwise from straight up.
    heading: r(deg(Math.atan2(x(way[2][1]) - a[0], a[1] - y(way[2][0])))),
    a: { x: r(a[0]), y: r(a[1]), name: name(a, b, 14) },
    b: { x: r(b[0]), y: r(b[1]), name: name(b, a, 10) },
  };
});
</script>

<template>
  <svg class="mv-rmap" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="label ?? `${from.code} to ${to.code}`">
    <defs>
      <clipPath :id="`${uid}-land`">
        <path :d="map.land" />
      </clipPath>
      <linearGradient :id="`${uid}-dry`" gradientUnits="userSpaceOnUse" x1="0" x2="0" :y1="map.dry.top" :y2="map.dry.bottom">
        <stop class="mv-rmap-dry-stop" offset="0" stop-opacity="0" />
        <stop class="mv-rmap-dry-stop" offset="1" stop-opacity="1" />
      </linearGradient>
    </defs>
    <path class="mv-rmap-land" :d="map.land" />
    <rect class="mv-rmap-dry" :x="map.dry.west" :width="W" :height="H" :fill="`url(#${uid}-dry)`" :clip-path="`url(#${uid}-land)`" />
    <path class="mv-rmap-ice" :d="map.ice" />
    <path class="mv-rmap-lake" :d="map.lakes" />
    <path class="mv-rmap-border" :d="map.borders" />
    <path class="mv-rmap-route-edge" :d="map.route" />
    <path class="mv-rmap-route" :d="map.route" />
    <g class="mv-rmap-pin">
      <circle :cx="map.b.x" :cy="map.b.y" r="5.5" />
      <circle class="mv-rmap-pin-core" :cx="map.b.x" :cy="map.b.y" r="2.75" />
    </g>
    <g class="mv-rmap-pin" :transform="`translate(${map.a.x} ${map.a.y})`">
      <circle r="9" />
      <!-- The aircraft from above, nose up, then turned to its heading -->
      <path
        class="mv-rmap-plane"
        :transform="`rotate(${map.heading}) scale(0.56) translate(-12 -12)`"
        d="M12 2c.8 0 1.4 1 1.4 2.4V9l7.6 4.6v2l-7.6-2.2v4.8l2.6 1.9v1.6L12 20.6l-4 1.1v-1.6l2.6-1.9v-4.8L3 15.6v-2L10.600 9V4.400C10.600 3 11.200 2 12 2Z"
      />
    </g>
    <text :x="map.a.name.x" :y="map.a.name.y" :text-anchor="map.a.name.anchor">{{ from.code }}</text>
    <text :x="map.b.name.x" :y="map.b.name.y" :text-anchor="map.b.name.anchor">{{ to.code }}</text>
  </svg>
</template>

<style scoped>
.mv-rmap {
  display: block;
  width: 100%;
  /* The same edge as every other card of the design system. */
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-md);
  background: var(--app-color-route-map-background-sea);
}
/* Flat and crisp: no blur, no texture. A thin pale line marks the shore. */
.mv-rmap-land,
.mv-rmap-ice {
  fill: var(--app-color-route-map-background-land);
  stroke: var(--app-color-route-map-background-sea-shore);
  stroke-width: 0.75;
  stroke-linejoin: round;
}
.mv-rmap-ice {
  fill: var(--app-color-route-map-background-land-ice);
}
.mv-rmap-dry-stop {
  stop-color: var(--app-color-route-map-background-land-dry);
}
.mv-rmap-lake {
  fill: var(--app-color-route-map-background-sea-shore);
}
.mv-rmap-border {
  fill: none;
  stroke: var(--app-color-route-map-border-country);
  stroke-width: 0.6;
  stroke-linejoin: round;
  stroke-linecap: round;
}
/* The flight: one solid line, with a pale edge so it stays clear over a border or a coast. */
.mv-rmap-route,
.mv-rmap-route-edge {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.mv-rmap-route-edge {
  stroke: var(--app-color-surface);
  stroke-width: 4.5;
  opacity: 0.75;
}
.mv-rmap-route {
  stroke: var(--app-color-route-map-border-route);
  stroke-width: 2;
}
/* A marker is a white disc lifted a little off the map. */
.mv-rmap-pin circle {
  fill: var(--app-color-surface);
  filter: drop-shadow(0 1px 1.5px color-mix(in srgb, var(--app-color-route-map-border-route) 35%, transparent));
}
.mv-rmap-pin .mv-rmap-pin-core {
  fill: var(--app-color-route-map-border-route);
  filter: none;
}
.mv-rmap-plane {
  fill: var(--app-color-route-map-border-route);
}
.mv-rmap text {
  font: var(--app-font-caption);
  font-weight: 600;
  fill: var(--app-color-text);
  stroke: var(--app-color-surface);
  stroke-width: 3.5;
  stroke-linejoin: round;
  paint-order: stroke;
}
</style>
