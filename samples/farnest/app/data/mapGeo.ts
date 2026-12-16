/**
 * Local offline GeoJSON-style geographic dataset (real-world WGS84 lat/lon)
 * covering Central & Western Japan (Kyoto, Osaka, Naoshima, Yufuin, Hakone,
 * Tokyo, Karuizawa, Kusatsu, and surrounding coastlines, lakes, parks, highways,
 * and Shinkansen corridors) projected via Web Mercator onto a pannable SVG canvas.
 */

export type LonLat = readonly [lon: number, lat: number];

export interface GeoPolygonFeature {
  id: string;
  name: string;
  kind: "land" | "park" | "water";
  coordinates: readonly LonLat[];
}

export interface GeoLineFeature {
  id: string;
  name: string;
  kind: "highway" | "rail" | "river";
  coordinates: readonly LonLat[];
}

export interface GeoLabelFeature {
  id: string;
  text: string;
  kind: "city" | "region" | "water" | "peak";
  lon: number;
  lat: number;
}

export const MAP_CANVAS_W = 1200;
export const MAP_CANVAS_H = 920;

// Bounding box in WGS84 degrees (Kyushu/Seto Inland Sea → Kanto/Tohoku coast)
const LON_MIN = 130.6;
const LON_MAX = 141.6;
const LAT_MIN = 32.6;
const LAT_MAX = 38.4;

function mercatorY(lat: number): number {
  const rad = (lat * Math.PI) / 180;
  return Math.log(Math.tan(Math.PI / 4 + rad / 2));
}

const Y_MIN = mercatorY(LAT_MIN);
const Y_MAX = mercatorY(LAT_MAX);

export function projectGeo(lon: number, lat: number): { x: number; y: number } {
  const x = ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * MAP_CANVAS_W;
  const y = ((Y_MAX - mercatorY(lat)) / (Y_MAX - Y_MIN)) * MAP_CANVAS_H;
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

export function polygonToPath(coords: readonly LonLat[]): string {
  if (!coords.length) return "";
  return (
    coords
      .map(([lon, lat], idx) => {
        const pt = projectGeo(lon, lat);
        return `${idx === 0 ? "M" : "L"} ${pt.x} ${pt.y}`;
      })
      .join(" ") + " Z"
  );
}

export function lineToPath(coords: readonly LonLat[]): string {
  if (!coords.length) return "";
  return coords
    .map(([lon, lat], idx) => {
      const pt = projectGeo(lon, lat);
      return `${idx === 0 ? "M" : "L"} ${pt.x} ${pt.y}`;
    })
    .join(" ");
}

/** Real-world simplified coastlines, islands, parks, and lakes */
export const JAPAN_GEO_POLYGONS: readonly GeoPolygonFeature[] = [
  // Main Honshu landmass (Chugoku -> Kansai -> Chubu -> Kanto -> Southern Tohoku)
  {
    id: "honshu",
    name: "Honshu",
    kind: "land",
    coordinates: [
      [130.9, 34.0],
      [131.3, 34.4],
      [132.0, 34.9],
      [133.1, 35.5],
      [134.3, 35.6],
      [135.2, 35.7],
      [135.7, 35.5],
      [136.2, 36.1],
      [136.7, 37.0],
      [137.3, 37.5],
      [137.0, 36.9],
      [137.6, 36.8],
      [138.3, 37.2],
      [139.0, 37.9],
      [139.5, 38.4],
      [141.4, 38.4],
      [141.0, 37.7],
      [140.9, 36.9],
      [140.6, 36.3],
      [140.85, 35.72],
      [140.35, 35.25],
      [139.9, 34.92],
      [139.78, 35.28],
      [140.05, 35.62],
      [139.76, 35.62],
      [139.62, 35.15],
      [139.32, 35.31],
      [139.12, 35.15],
      [139.05, 34.62],
      [138.75, 34.72],
      [138.82, 35.12],
      [138.4, 34.98],
      [138.18, 34.6],
      [137.55, 34.68],
      [137.05, 34.62],
      [136.85, 35.02],
      [136.68, 34.9],
      [136.92, 34.3],
      [136.2, 34.05],
      [135.78, 33.44],
      [135.12, 33.9],
      [135.1, 34.32],
      [135.42, 34.66],
      [135.0, 34.64],
      [134.3, 34.74],
      [133.9, 34.52],
      [133.2, 34.4],
      [132.45, 34.32],
      [132.15, 33.96],
      [131.5, 34.0],
    ],
  },
  // Shikoku Island
  {
    id: "shikoku",
    name: "Shikoku",
    kind: "land",
    coordinates: [
      [132.3, 33.3],
      [132.8, 33.9],
      [133.4, 34.0],
      [133.95, 34.36],
      [134.62, 34.2],
      [134.72, 33.85],
      [134.2, 33.25],
      [133.55, 33.5],
      [133.0, 32.72],
      [132.5, 32.92],
    ],
  },
  // Northern Kyushu (Yufuin / Oita / Fukuoka)
  {
    id: "kyushu",
    name: "Kyushu",
    kind: "land",
    coordinates: [
      [130.6, 32.6],
      [130.6, 33.85],
      [130.98, 33.94],
      [131.65, 33.7],
      [131.95, 33.25],
      [131.82, 32.6],
    ],
  },
  // Awaji Island
  {
    id: "awaji",
    name: "Awaji",
    kind: "land",
    coordinates: [
      [134.96, 34.61],
      [135.02, 34.52],
      [134.88, 34.24],
      [134.7, 34.26],
      [134.82, 34.48],
    ],
  },
  // Sado Island
  {
    id: "sado",
    name: "Sado",
    kind: "land",
    coordinates: [
      [138.22, 38.05],
      [138.52, 38.32],
      [138.55, 38.12],
      [138.35, 37.82],
      [138.18, 37.88],
    ],
  },
  // Parks & alpine green zones
  {
    id: "park-alps",
    name: "Japanese Alps",
    kind: "park",
    coordinates: [
      [137.45, 36.55],
      [138.05, 36.68],
      [138.3, 36.1],
      [137.95, 35.62],
      [137.55, 35.8],
      [137.38, 36.22],
    ],
  },
  {
    id: "park-fuji-hakone",
    name: "Fuji-Hakone-Izu",
    kind: "park",
    coordinates: [
      [138.55, 35.48],
      [139.15, 35.38],
      [139.12, 34.92],
      [138.82, 34.98],
      [138.52, 35.22],
    ],
  },
  {
    id: "park-joshinetsu",
    name: "Joshin'etsukogen",
    kind: "park",
    coordinates: [
      [138.32, 36.75],
      [138.88, 36.85],
      [138.95, 36.32],
      [138.45, 36.28],
    ],
  },
  {
    id: "park-kyoto-hills",
    name: "Kyoto Higashiyama & Kitayama",
    kind: "park",
    coordinates: [
      [135.62, 35.22],
      [135.9, 35.24],
      [135.92, 34.92],
      [135.66, 34.94],
    ],
  },
  {
    id: "park-kii",
    name: "Yoshino-Kumano",
    kind: "park",
    coordinates: [
      [135.65, 34.3],
      [136.22, 34.18],
      [135.95, 33.68],
      [135.45, 33.86],
    ],
  },
  {
    id: "park-aso-kuju",
    name: "Aso-Kuju",
    kind: "park",
    coordinates: [
      [131.05, 33.36],
      [131.48, 33.34],
      [131.42, 32.92],
      [131.0, 32.96],
    ],
  },
  // Lake Biwa (inland water)
  {
    id: "lake-biwa",
    name: "Lake Biwa",
    kind: "water",
    coordinates: [
      [136.02, 35.46],
      [136.22, 35.42],
      [136.26, 35.22],
      [136.05, 35.06],
      [135.91, 34.98],
      [135.88, 35.08],
      [135.96, 35.24],
    ],
  },
  // Lake Ashi (Hakone)
  {
    id: "lake-ashi",
    name: "Lake Ashi",
    kind: "water",
    coordinates: [
      [139.0, 35.24],
      [139.04, 35.22],
      [139.03, 35.18],
      [138.99, 35.2],
    ],
  },
];

/** Expressways, Shinkansen lines, and major rivers */
export const JAPAN_GEO_LINES: readonly GeoLineFeature[] = [
  // Tokaido & Sanyo Shinkansen corridor
  {
    id: "shinkansen-tokaido",
    name: "Tokaido Shinkansen",
    kind: "rail",
    coordinates: [
      [139.77, 35.68],
      [139.62, 35.51],
      [139.15, 35.25],
      [138.39, 34.97],
      [137.73, 34.7],
      [136.88, 35.17],
      [136.29, 35.31],
      [135.76, 34.99],
      [135.5, 34.73],
      [134.7, 34.82],
      [133.92, 34.66],
      [132.47, 34.4],
      [130.9, 33.95],
    ],
  },
  // Hokuriku Shinkansen (Tokyo -> Karuizawa -> Nagano -> Kanazawa)
  {
    id: "shinkansen-hokuriku",
    name: "Hokuriku Shinkansen",
    kind: "rail",
    coordinates: [
      [139.77, 35.68],
      [139.01, 36.32],
      [138.63, 36.34],
      [138.19, 36.64],
      [137.21, 36.7],
      [136.65, 36.58],
    ],
  },
  // Tomei & Meishin Expressway
  {
    id: "exp-tomei",
    name: "Tomei-Meishin Expressway",
    kind: "highway",
    coordinates: [
      [139.69, 35.66],
      [139.35, 35.44],
      [138.92, 35.28],
      [138.45, 35.02],
      [137.8, 34.82],
      [137.0, 35.12],
      [136.35, 35.28],
      [135.8, 35.02],
      [135.48, 34.7],
      [134.9, 34.72],
      [133.95, 34.68],
    ],
  },
  // Chuo Expressway (Tokyo -> Fuji -> Alps -> Nagoya)
  {
    id: "exp-chuo",
    name: "Chuo Expressway",
    kind: "highway",
    coordinates: [
      [139.69, 35.66],
      [139.1, 35.61],
      [138.57, 35.65],
      [138.12, 36.02],
      [137.82, 35.5],
      [137.02, 35.24],
    ],
  },
  // Kan-Etsu Expressway (Tokyo -> Kusatsu/Gunma -> Niigata)
  {
    id: "exp-kanetsu",
    name: "Kan-Etsu Expressway",
    kind: "highway",
    coordinates: [
      [139.62, 35.76],
      [139.06, 36.38],
      [138.96, 36.78],
      [138.94, 37.45],
      [139.04, 37.9],
    ],
  },
  // Tohoku Expressway
  {
    id: "exp-tohoku",
    name: "Tohoku Expressway",
    kind: "highway",
    coordinates: [
      [139.77, 35.75],
      [139.88, 36.56],
      [140.15, 37.15],
      [140.48, 37.75],
      [140.87, 38.26],
    ],
  },
  // Kamo / Yodo River corridor
  {
    id: "river-yodo",
    name: "Kamo-Yodo River",
    kind: "river",
    coordinates: [
      [135.91, 34.98],
      [135.77, 35.01],
      [135.73, 34.9],
      [135.54, 34.76],
      [135.42, 34.68],
    ],
  },
  // Tone River (Kanto)
  {
    id: "river-tone",
    name: "Tone River",
    kind: "river",
    coordinates: [
      [138.95, 36.68],
      [139.28, 36.28],
      [139.85, 36.05],
      [140.45, 35.88],
      [140.82, 35.74],
    ],
  },
];

export const JAPAN_GEO_LABELS: readonly GeoLabelFeature[] = [
  { id: "lbl-tokyo", text: "Tokyo", kind: "city", lon: 139.75, lat: 35.71 },
  { id: "lbl-yokohama", text: "Yokohama", kind: "city", lon: 139.62, lat: 35.44 },
  { id: "lbl-hakone", text: "Hakone", kind: "region", lon: 139.03, lat: 35.24 },
  { id: "lbl-fuji", text: "Mt. Fuji", kind: "peak", lon: 138.73, lat: 35.36 },
  { id: "lbl-karuizawa", text: "Karuizawa", kind: "region", lon: 138.6, lat: 36.36 },
  { id: "lbl-kusatsu", text: "Kusatsu", kind: "region", lon: 138.59, lat: 36.64 },
  { id: "lbl-nagoya", text: "Nagoya", kind: "city", lon: 136.9, lat: 35.18 },
  { id: "lbl-kyoto", text: "Kyoto", kind: "city", lon: 135.77, lat: 35.03 },
  { id: "lbl-osaka", text: "Osaka", kind: "city", lon: 135.5, lat: 34.69 },
  { id: "lbl-naoshima", text: "Naoshima", kind: "region", lon: 133.99, lat: 34.47 },
  { id: "lbl-yufuin", text: "Yufuin", kind: "region", lon: 131.36, lat: 33.27 },
  { id: "lbl-biwa", text: "Lake Biwa", kind: "water", lon: 136.12, lat: 35.26 },
  { id: "lbl-seto", text: "Seto Inland Sea", kind: "water", lon: 133.4, lat: 34.2 },
  { id: "lbl-pacific", text: "Pacific Ocean", kind: "water", lon: 138.2, lat: 33.65 },
  { id: "lbl-soj", text: "Sea of Japan", kind: "water", lon: 134.8, lat: 36.8 },
];

/**
 * Geographic pin coordinates for every Farnest listing so pins sit cleanly
 * over realistic land/coastal locations with comfortable tap separation.
 */
export const LISTING_MAP_COORDS: Record<string, LonLat> = {
  "kyoto-machiya": [135.78, 35.0],
  "hakone-onsen": [139.04, 35.25],
  "shibuya-loft": [139.7, 35.66],
  "karuizawa-cabin": [138.63, 36.35],
  "naoshima-concrete": [133.99, 34.46],
  "yufuin-ryokan": [131.36, 33.26],
  "kusatsu-cedar-bath": [138.59, 36.62],
  "niseko-chalet": [139.95, 37.65],
  "amalfi-terrace": [136.82, 34.42],
  "santorini-cave": [134.72, 33.95],
  "zurich-glass-villa": [137.65, 36.15],
  "big-sur-redwood": [135.58, 33.76],
  "lisbon-penthouse": [135.2, 34.69],
  "copenhagen-harbor-loft": [137.1, 35.15],
  "kurokawa-bamboo-onsen": [131.14, 33.08],
  "lofoten-fjord-cabin": [139.2, 37.9],
  "mallorca-limestone-villa": [133.4, 34.25],
  "jeju-basalt-house": [131.7, 33.9],
  "seoul-bukchon-hanok": [132.5, 34.55],
  "amsterdam-canal-attic": [136.4, 35.6],
};
