/**
 * Meridian's languages: English, French and Swiss German (owner, 2026-12-12), the way a Swiss
 * airline speaks to its travellers. The studio shows them as three flags over the phone.
 *
 * How a screen writes its words, so every screen reads the same way:
 *
 *   const { t } = useText();
 *   const words = {
 *     title: { en: "Flight out", fr: "Vol aller", de: "Hinflug" },
 *   } satisfies Words;
 *   <h1>{{ t(words.title) }}</h1>
 *
 * A word with a number in it is a small function that returns the three:
 *   adults: (n: number) => ({ en: `${n} adult${n === 1 ? "" : "s"}`, fr: ..., de: ... }),
 *
 * The data stays as the app keeps it: in English, with day labels like "May 18", city names and
 * ids. Only what a screen shows is put in the reader's language, through the helpers below:
 * `money`, `count`, `place`, `country`, and the day helpers in data/schedule.ts, which take the
 * language as their last argument. English output is unchanged from the English-only app.
 * Swiss German writes "ss", never "ß".
 */
import { computed } from "vue";
import { useStudioContext } from "../../../src/platform/app/context";
import type { LocaleDef } from "../../../src/platform/app/types";

export type Lang = "en" | "fr" | "de";
export type Text = Record<Lang, string>;
/** A screen's words: each a text in the three languages, or a function that makes one. */
export type Words = Record<string, Text | ((...args: never[]) => Text)>;

export const LOCALES: readonly LocaleDef[] = [
  { id: "en", label: "English", lang: "en" },
  { id: "fr", label: "Français", lang: "fr-FR" },
  { id: "de", label: "Deutsch", lang: "de-CH" },
];

/** The formats each language reads numbers, prices and days in. English keeps the app's own. */
export const INTL: Record<Lang, string> = { en: "en-US", fr: "fr-FR", de: "de-CH" };

export const asLang = (id: string): Lang => (id === "fr" || id === "de" ? id : "en");

/** For a screen: the words, the language, and prices and numbers already in it. */
export function useText() {
  const studio = useStudioContext();
  const lang = computed<Lang>(() => asLang(studio.locale.value.id));
  return {
    t: (text: Text | string) => studio.t(text),
    lang,
    money: (usd: number) => money(usd, lang.value),
    count: (n: number) => count(n, lang.value),
    place: (city: string) => place(city, lang.value),
    country: (name: string) => country(name, lang.value),
    flightTime: (text: string) => flightTime(text, lang.value),
  };
}

/** A flight's length as the reader writes it. The data says "1h 50m"; French and German read
 * "1 h 50 min", the way Home writes its routes. English shows the data unchanged. */
export function flightTime(text: string, lang: Lang = "en"): string {
  const m = /^(\d+)h\s*(\d+)m$/.exec(text.trim());
  if (lang === "en" || !m) return text;
  const h = Number(m[1]);
  return h === 0 ? `${Number(m[2])}\u00a0min` : `${h}\u00a0h ${m[2]}\u00a0min`;
}

/** A price in US dollars, no cents: "$1,234", "1 234 $US", "$ 1’234". */
export function money(usd: number, lang: Lang = "en"): string {
  return new Intl.NumberFormat(INTL[lang], {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(usd).replace(/'/g, "\u2019");
}

/** A number with the language's grouping: "12,400", "12 400", "12’400". */
export function count(n: number, lang: Lang = "en"): string {
  return new Intl.NumberFormat(INTL[lang]).format(n).replace(/'/g, "\u2019");
}

// Cities whose name changes in French or German. The rest are written the same in all three.
const CITY: Record<string, Partial<Record<Lang, string>>> = {
  Athens: { fr: "Athènes", de: "Athen" },
  Barcelona: { fr: "Barcelone" },
  Basel: { fr: "Bâle" },
  Belgrade: { de: "Belgrad" },
  Bern: { fr: "Berne" },
  Brussels: { fr: "Bruxelles", de: "Brüssel" },
  Bucharest: { fr: "Bucarest", de: "Bukarest" },
  Catania: { fr: "Catane" },
  Chania: { fr: "La Canée" },
  Cologne: { de: "Köln" },
  Copenhagen: { fr: "Copenhague", de: "Kopenhagen" },
  Corfu: { fr: "Corfou", de: "Korfu" },
  Edinburgh: { fr: "Édimbourg" },
  Florence: { de: "Florenz" },
  Frankfurt: { fr: "Francfort" },
  Gdańsk: { de: "Danzig" },
  Geneva: { fr: "Genève", de: "Genf" },
  Gothenburg: { fr: "Göteborg", de: "Göteborg" },
  "Gran Canaria": { fr: "Grande Canarie" },
  Hamburg: { fr: "Hambourg" },
  Hanover: { fr: "Hanovre", de: "Hannover" },
  Heraklion: { fr: "Héraklion" },
  Kraków: { fr: "Cracovie", de: "Krakau" },
  Larnaca: { de: "Larnaka" },
  Lisbon: { fr: "Lisbonne", de: "Lissabon" },
  London: { fr: "Londres" },
  Luxembourg: { de: "Luxemburg" },
  Málaga: { fr: "Malaga" },
  Milan: { de: "Mailand" },
  Munich: { de: "München" },
  Naples: { de: "Neapel" },
  Nuremberg: { de: "Nürnberg" },
  "Palma de Mallorca": { fr: "Palma de Majorque" },
  Prague: { de: "Prag" },
  Rhodes: { de: "Rhodos" },
  Rome: { de: "Rom" },
  Santorini: { fr: "Santorin" },
  Seville: { fr: "Séville", de: "Sevilla" },
  Thessaloniki: { fr: "Thessalonique" },
  Valencia: { fr: "Valence" },
  Valletta: { fr: "La Valette" },
  Venice: { fr: "Venise", de: "Venedig" },
  Vienna: { fr: "Vienne", de: "Wien" },
  Warsaw: { fr: "Varsovie", de: "Warschau" },
  Zurich: { de: "Zürich" },
};

/** A city as the reader writes it: London, Londres, London; Geneva, Genève, Genf. */
export function place(city: string, lang: Lang = "en"): string {
  return CITY[city]?.[lang] ?? city;
}

const REGION: Record<string, string> = {
  Albania: "AL", Austria: "AT", Belgium: "BE", Bulgaria: "BG", Croatia: "HR", Cyprus: "CY",
  Czechia: "CZ", Denmark: "DK", Estonia: "EE", Finland: "FI", France: "FR", Germany: "DE",
  Greece: "GR", Hungary: "HU", Iceland: "IS", Ireland: "IE", Italy: "IT", Latvia: "LV",
  Lithuania: "LT", Luxembourg: "LU", Malta: "MT", Netherlands: "NL", Norway: "NO", Poland: "PL",
  Portugal: "PT", Romania: "RO", Serbia: "RS", Slovakia: "SK", Slovenia: "SI", Spain: "ES",
  Sweden: "SE", Switzerland: "CH", Türkiye: "TR", "United Kingdom": "GB", "United States": "US",
};

/** A country as the reader writes it: Switzerland, Suisse, Schweiz. */
export function country(name: string, lang: Lang = "en"): string {
  const code = REGION[name];
  if (lang === "en" || !code) return name;
  return new Intl.DisplayNames([INTL[lang]], { type: "region" }).of(code) ?? name;
}
