import type { CabinClass, MeridianFlightOffer } from "./types";
import { AIRPORTS, airportFact, distanceKm } from "./airports";
import { INTL, money, type Lang, type Text } from "../i18n";

/**
 * The airline's timetable and price list, worked out rather than stored.
 *
 * A real booking screen offers every flight of the day, for any day, and a price that moves with
 * the day and the hour. A handful of hand-written flights cannot do that (owner, 2026-12-09: "too
 * few data flights"). So the timetable is fixed per route (the same flights leave at the same
 * times every day, as they do in life) and the price of each seat is worked out from the route,
 * the weekday, the hour and how full the flight is. The same question always gets the same answer.
 */

// ---------------------------------------------------------------- days
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const YEAR = 2026;

/** The prototype's "today". Bookings marked "Today" fly on this day. */
export const TODAY = "May 18";

/** Days since 1 Jan of the prototype's year, from a label like "May 18". */
export function dayIndex(label: string): number {
  const [m, d] = label.replace(/^Today · /, "").split(" ");
  const month = Math.max(0, MONTHS.indexOf(m));
  return Math.round((Date.UTC(YEAR, month, Number(d) || 1) - Date.UTC(YEAR, 0, 1)) / 86400000);
}

export function dayLabel(index: number): string {
  const date = new Date(Date.UTC(YEAR, 0, 1 + index));
  return `${MONTHS[date.getUTCMonth()]} ${String(date.getUTCDate()).padStart(2, "0")}`;
}

const dateOf = (label: string) => new Date(Date.UTC(YEAR, 0, 1 + dayIndex(label)));
const fmt = (lang: Lang, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(INTL[lang], { timeZone: "UTC", ...options });
const TODAY_WORD: Record<Lang, string> = { en: "Today", fr: "Aujourd’hui", de: "Heute" };

/** The weekday, short: "Mon", "lun.", "Mo.". */
export function weekday(label: string, lang: Lang = "en"): string {
  if (lang !== "en") return fmt(lang, { weekday: "short" }).format(dateOf(label));
  return WEEKDAYS[dateOf(label).getUTCDay()];
}

export function addDays(label: string, days: number): string {
  return dayLabel(dayIndex(label) + days);
}

/** A day as the app writes it everywhere: "Mon May 18", "lun. 18 mai", "Mo., 18. Mai". */
export function shortDay(label: string, lang: Lang = "en"): string {
  const day = label.replace(/^Today · /, "");
  if (lang !== "en") return fmt(lang, { weekday: "short", day: "numeric", month: "short" }).format(dateOf(day));
  return `${weekday(day)} ${day.replace(/ 0/, " ")}`;
}

/** A day without its weekday: "May 18", "18 mai", "18. Mai"; "Today · May 18" keeps its Today. */
export function dayText(label: string, lang: Lang = "en"): string {
  const today = label.startsWith("Today · ");
  const day = label.replace(/^Today · /, "");
  const text = lang === "en" ? day.replace(/ 0/, " ") : fmt(lang, { day: "numeric", month: "short" }).format(dateOf(day));
  return today ? `${TODAY_WORD[lang]} · ${text}` : text;
}

/** The days of a trip as Home and Trips write them: "May 18 – May 25", or one day for a one-way. */
export function daySpan(from: string, to?: string, lang: Lang = "en"): string {
  const clean = (label: string) => dayText(label.replace(/^Today · /, ""), lang);
  return to ? `${clean(from)} – ${clean(to)}` : clean(from);
}

/** Nights between two days, never negative. */
export function nightsBetween(from: string, to: string): number {
  return Math.max(0, dayIndex(to) - dayIndex(from));
}

/** A month as rows of weeks, Monday first, for a calendar. Empty cells are "". */
export function monthGrid(month: number, lang: Lang = "en"): { title: string; days: string[] } {
  const first = new Date(Date.UTC(YEAR, month, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(YEAR, month + 1, 0)).getUTCDate();
  const days: string[] = Array.from({ length: lead }, () => "");
  for (let d = 1; d <= count; d++) days.push(`${MONTHS[month]} ${String(d).padStart(2, "0")}`);
  const name = first.toLocaleString(lang === "en" ? "en" : INTL[lang], { month: "long", timeZone: "UTC" });
  return { title: `${name.charAt(0).toUpperCase()}${name.slice(1)} ${YEAR}`, days };
}

// ---------------------------------------------------------------- routes
interface Place {
  city: string;
  terminal: string;
  /** Minutes ahead of UTC in summer. */
  utc: number;
}
/** Every airport in airports.ts: its city, where Meridian checks in and its summer clock. */
const PLACES: Record<string, Place> = Object.fromEntries(
  AIRPORTS.map((ap) => [ap.code, { city: ap.city, terminal: ap.terminal, utc: ap.utc }]),
);

interface Route {
  /** Flight time in minutes, out and back (headwinds differ). */
  out: number;
  back: number;
  /** Lowest Economy fare one way, USD. */
  base: number;
  /** First flight number of the route; out is even, back is odd. */
  series: number;
  /** Departure times of day, out and back. */
  outTimes: readonly string[];
  backTimes: readonly string[];
  aircraft: readonly string[];
}

const SHORT = ["Airbus A220-100", "Airbus A320neo", "Airbus A220-300"] as const;
const ROUTES: Record<string, Route> = {
  "ZRH-LHR": {
    out: 110,
    back: 105,
    base: 185,
    series: 408,
    outTimes: ["06:50", "08:15", "10:35", "12:40", "15:05", "17:15", "19:40"],
    backTimes: ["07:30", "09:55", "12:10", "14:15", "16:45", "18:50", "20:30"],
    aircraft: SHORT,
  },
  "ZRH-CDG": {
    out: 80,
    back: 75,
    base: 165,
    series: 206,
    outTimes: ["07:05", "09:20", "11:50", "14:30", "17:10", "19:55"],
    backTimes: ["08:40", "11:15", "13:45", "16:20", "18:55", "21:10"],
    aircraft: SHORT,
  },
  "ZRH-MXP": {
    out: 55,
    back: 55,
    base: 135,
    series: 114,
    outTimes: ["07:40", "09:30", "11:45", "15:20", "18:35"],
    backTimes: ["08:55", "11:00", "13:25", "17:05", "20:15"],
    aircraft: ["Airbus A220-100", "Airbus A220-300"],
  },
  "ZRH-AMS": {
    out: 95,
    back: 90,
    base: 175,
    series: 316,
    outTimes: ["06:45", "09:10", "12:25", "14:50", "17:30", "20:05"],
    backTimes: ["08:50", "11:20", "14:35", "17:00", "19:40", "21:55"],
    aircraft: SHORT,
  },
  "ZRH-JFK": {
    out: 545,
    back: 470,
    base: 690,
    series: 602,
    outTimes: ["10:10", "13:05", "17:40"],
    backTimes: ["16:55", "19:30", "22:15"],
    aircraft: ["Airbus A350-900", "Airbus A350-900", "Airbus A330-900"],
  },
};

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const toTime = (minutes: number) => {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
const toDuration = (minutes: number) => `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;

/** The route between two airports, in the direction asked for. Pairs without a table are made up consistently. */
function routeFor(origin: string, destination: string) {
  const forward = ROUTES[`${origin}-${destination}`];
  if (forward) {
    return { minutes: forward.out, times: forward.outTimes, number: forward.series, step: 2, route: forward };
  }
  const reverse = ROUTES[`${destination}-${origin}`];
  if (reverse) {
    return { minutes: reverse.back, times: reverse.backTimes, number: reverse.series - 1, step: 2, route: reverse };
  }
  // Routes without a table are worked out from the real distance: about 40 minutes of taxi, climb
  // and landing plus cruise at about 840 km/h, a fare that grows with the distance, and fewer
  // flights a day the further it goes.
  const seed = hash([origin, destination].sort().join("-"));
  const a = airportFact(origin);
  const b = airportFact(destination);
  const km = a && b ? distanceKm(a, b) : 800;
  const minutes = Math.round((40 + km / 14) / 5) * 5;
  const made: Route = {
    out: minutes,
    back: minutes,
    base: Math.round((95 + km * 0.085 + (seed % 25)) / 5) * 5,
    series: 700 + (seed % 140) * 2,
    outTimes: km > 2200 ? ["08:10", "13:35", "18:20"] : km > 1300 ? ["07:20", "11:15", "15:40", "19:30"] : ["07:20", "10:05", "13:40", "17:25", "20:10"],
    backTimes: km > 2200 ? ["09:45", "15:20", "20:05"] : km > 1300 ? ["08:50", "12:55", "17:20", "21:05"] : ["08:35", "11:30", "15:00", "18:45", "21:20"],
    aircraft: km > 2200 ? ["Airbus A321neo", "Airbus A320neo"] : SHORT,
  };
  const outward = origin < destination;
  return {
    minutes: made.out,
    times: outward ? made.outTimes : made.backTimes,
    number: made.series + (outward ? 0 : 1),
    step: 2,
    route: made,
  };
}

const CABIN_FACTOR: Record<CabinClass, number> = { economy: 1, premium: 1.72, business: 3.3 };

/** Every Meridian flight between two airports on one day, earliest first. */
export function flightsOn(origin: string, destination: string, date: string): MeridianFlightOffer[] {
  if (!PLACES[origin] || !PLACES[destination] || origin === destination) return [];
  const { minutes, times, number, step, route } = routeFor(origin, destination);
  const from = PLACES[origin];
  const to = PLACES[destination];
  const day = weekday(date);
  // Fridays and Sundays cost more; midweek costs less.
  const dayFactor = day === "Fri" || day === "Sun" ? 1.22 : day === "Tue" || day === "Wed" ? 0.92 : 1;

  return times.map((departTime, i) => {
    const flightNumber = `MR ${number + i * step}`;
    const seed = hash(`${flightNumber}-${date}`);
    const depart = toMinutes(departTime);
    const arrive = depart + minutes + (to.utc - from.utc);
    // The first and last flights of the day are the cheap ones; mid-morning and after work cost most.
    const hourFactor = depart < 450 || depart > 1170 ? 0.94 : depart < 660 || (depart > 960 && depart < 1110) ? 1.16 : 1.04;
    const seatsLeft = 1 + (seed % 14);
    const fill = seatsLeft <= 3 ? 1.12 : 1;
    const economy = Math.round((route.base * dayFactor * hourFactor * fill * (0.97 + ((seed >>> 4) % 9) / 100)) / 5) * 5;
    return {
      id: `${flightNumber.replace(" ", "").toLowerCase()}-${origin}-${destination}-${date.replace(" ", "")}`.toLowerCase(),
      flightNumber,
      origin,
      originCity: from.city,
      originTerminal: from.terminal,
      destination,
      destinationCity: to.city,
      destinationTerminal: to.terminal,
      dateLabel: date,
      departTime,
      arriveTime: toTime(arrive),
      nextDay: arrive >= 1440,
      duration: toDuration(minutes),
      aircraft: route.aircraft[i % route.aircraft.length],
      nonstop: true,
      seatsLeft,
      fares: {
        economy,
        premium: Math.round((economy * CABIN_FACTOR.premium) / 5) * 5,
        business: Math.round((economy * CABIN_FACTOR.business) / 10) * 10,
      },
    };
  });
}

/** The cheapest seat of the day in one cabin, for the row of days above the list. 0 when nothing flies. */
// The timetable never changes, so a day's lowest fare is worked out once; the day row and Home ask often.
const lowestFares = new Map<string, number>();
export function lowestFareOn(origin: string, destination: string, date: string, cabin: CabinClass): number {
  const key = `${origin}-${destination}-${date}-${cabin}`;
  let fare = lowestFares.get(key);
  if (fare === undefined) {
    const fares = flightsOn(origin, destination, date).map((f) => f.fares[cabin]);
    fare = fares.length ? Math.min(...fares) : 0;
    lowestFares.set(key, fare);
  }
  return fare;
}

// ---------------------------------------------------------------- fares
export type FareId = "light" | "classic" | "flex";

export interface FareOption {
  id: FareId;
  name: string;
  /** Price of this fare for one traveller on one flight, USD. */
  price: number;
  /** Checked bags included per traveller. */
  bags: number;
  bagKg: number;
  bagNote: Text;
  seatNote: Text;
  changeNote: Text;
  refundNote: Text;
  /** Standard seats cost nothing; extra-legroom seats cost nothing. */
  seatIncluded: boolean;
  legroomIncluded: boolean;
}

/**
 * What the cabin itself gives, whichever fare is bought in it, said once above the fares. Only
 * what the rest of the app delivers: the seat plan (trip.ts), the lounge and the boarding group.
 * Economy is the baseline, so it has nothing to add.
 */
export const CABIN_GIVES: Record<CabinClass, readonly { icon: string; text: Text }[]> = {
  economy: [],
  premium: [
    {
      icon: "seat",
      text: { en: "Rows 4 and 5, with more room for your legs", fr: "Rangées 4 et 5, avec plus d’espace pour les jambes", de: "Reihen 4 und 5, mit mehr Beinfreiheit" },
    },
  ],
  business: [
    {
      icon: "seat",
      text: { en: "Rows 1 to 3, the seat beside you kept free", fr: "Rangées 1 à 3, le siège voisin reste libre", de: "Reihen 1 bis 3, der Nebensitz bleibt frei" },
    },
    { icon: "lounge", text: { en: "Lounge before you fly", fr: "Salon avant le vol", de: "Lounge vor dem Flug" } },
    { icon: "priority", text: { en: "Boards first, in Group 1", fr: "Embarquement en priorité, groupe 1", de: "Boarding als Erste, Gruppe 1" } },
  ],
};

/** What you can buy on one flight in one cabin: the same seat, sold with more or less freedom. */
export function fareOptions(flight: MeridianFlightOffer, cabin: CabinClass): FareOption[] {
  const base = flight.fares[cabin];
  const longHaul = Number(flight.duration.split("h")[0]) >= 6;
  const kg = cabin === "business" ? 32 : 23;
  const included = cabin === "economy" ? 1 : 2;
  const step = cabin === "business" ? 4 : cabin === "premium" ? 2 : 1;
  const withBags: Text = {
    en: `Cabin bag + ${included} × ${kg} kg`,
    fr: `Bagage cabine + ${included} × ${kg} kg`,
    de: `Handgepäck + ${included} × ${kg} kg`,
  };
  const changes = (usd: number): Text => ({
    en: `Changes ${money(usd, "en")}`,
    fr: `Modification ${money(usd, "fr")}`,
    de: `Umbuchung ${money(usd, "de")}`,
  });
  const changesUntil = (usd: number): Text => ({
    en: `Changes ${money(usd, "en")} until 2 hours before`,
    fr: `Modification ${money(usd, "fr")} jusqu’à 2 heures avant le départ`,
    de: `Umbuchung ${money(usd, "de")} bis 2 Stunden vor Abflug`,
  });
  const light: FareOption = {
    id: "light",
    name: "Light",
    price: base,
    bags: 0,
    bagKg: kg,
    bagNote: { en: "Cabin bag only", fr: "Bagage cabine seul", de: "Nur Handgepäck" },
    seatNote: { en: "Seat given at check-in", fr: "Siège attribué à l’enregistrement", de: "Sitzplatz wird beim Check-in zugewiesen" },
    changeNote: changes(longHaul ? 180 : 90),
    refundNote: { en: "No refund", fr: "Non remboursable", de: "Keine Rückerstattung" },
    seatIncluded: false,
    legroomIncluded: false,
  };
  const classic: FareOption = {
    id: "classic",
    name: "Classic",
    price: base + (cabin === "economy" ? (longHaul ? 70 : 35) : 0),
    bags: included,
    bagKg: kg,
    bagNote: withBags,
    seatNote:
      cabin === "economy"
        ? { en: "Choose a standard seat", fr: "Choisissez un siège standard", de: "Standardsitzplatz wählen" }
        : { en: "Choose your seat", fr: "Choisissez votre siège", de: "Sitzplatz wählen" },
    changeNote: changesUntil(longHaul ? 120 : 60),
    refundNote: { en: "Refund as travel credit", fr: "Remboursement sous forme d’avoir", de: "Rückerstattung als Reisegutschein" },
    seatIncluded: true,
    legroomIncluded: cabin !== "economy",
  };
  const flex: FareOption = {
    id: "flex",
    name: "Flex",
    price: base + (longHaul ? 210 : 95) * step,
    bags: included,
    bagKg: kg,
    bagNote: withBags,
    seatNote: { en: "Choose any seat", fr: "Choisissez n’importe quel siège", de: "Beliebigen Sitzplatz wählen" },
    changeNote: { en: "Free changes", fr: "Modifications gratuites", de: "Kostenlose Umbuchungen" },
    refundNote: { en: "Full refund", fr: "Remboursement intégral", de: "Volle Rückerstattung" },
    seatIncluded: true,
    legroomIncluded: true,
  };
  // Light is an Economy fare: the cabins in front always carry bags.
  return cabin === "economy" ? [light, classic, flex] : [classic, flex];
}

// ---------------------------------------------------------------- the route itself
/** Where each airport is (latitude, longitude), so distance is worked out, not typed in. */
const COORDS: Record<string, readonly [number, number]> = Object.fromEntries(
  AIRPORTS.map((ap) => [ap.code, [ap.lat, ap.lon] as const]),
);

export interface RouteFacts {
  /** Great-circle distance, rounded to 10 km. */
  km: number;
  /** Hours the destination's clock is ahead of the origin's (negative: behind). */
  clockShift: number;
  /** Where the two airports are (latitude, longitude), for the map. */
  from: readonly [number, number];
  to: readonly [number, number];
}

export function routeFacts(origin: string, destination: string): RouteFacts | null {
  const a = COORDS[origin];
  const b = COORDS[destination];
  if (!a || !b) return null;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const h =
    Math.sin(rad(b[0] - a[0]) / 2) ** 2 +
    Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2;
  const km = Math.round((2 * 6371 * Math.asin(Math.sqrt(h))) / 10) * 10;
  return {
    km,
    clockShift: ((PLACES[destination]?.utc ?? 0) - (PLACES[origin]?.utc ?? 0)) / 60,
    from: a,
    to: b,
  };
}

