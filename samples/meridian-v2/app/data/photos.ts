/** Editorial photographs generated for Meridian (unbranded aircraft, no logos), stored as WebP. */
const base = "/assets/products/meridian-v2";

const cityPhotos: Record<string, string> = {
  LHR: `${base}/london.webp`,
  ZRH: `${base}/zurich.webp`,
  CDG: `${base}/paris.webp`,
  MXP: `${base}/milan.webp`,
  JFK: `${base}/new-york.webp`,
  AMS: `${base}/amsterdam.webp`,
};

export const meridianPhotos = {
  jet: `${base}/hero-jet.webp`,
  /** Home B, the A/B candidate: the same jet as Home A at the end of blue hour, made in the same chat and photographic style as Home A (not an apron, not a graphic look: owner, 2026-12-10). */
  jetNight: `${base}/hero-jet-night.webp`,
  wing: `${base}/wing.webp`,
  gate: `${base}/gate.webp`,
  tail: `${base}/tail.webp`,
  lounge: `${base}/lounge.webp`,
  cabin: `${base}/cabin.webp`,
} as const;

/** The destination's photograph, or the aircraft at the gate when the city has none yet. */
export function cityPhoto(airportCode: string): string {
  return cityPhotos[airportCode] ?? meridianPhotos.gate;
}
