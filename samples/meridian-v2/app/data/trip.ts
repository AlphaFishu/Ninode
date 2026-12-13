import type { CabinClass, MeridianFlightOffer, MeridianTraveler } from "./types";
import type { FareOption } from "./schedule";
import type { Text } from "../i18n";

/**
 * The trip being booked: what has been chosen so far, and what it costs.
 *
 * Booking runs the way airlines run it: flight out, flight back, who is travelling, seats,
 * extras, then one review with every line of the price before paying (owner, 2026-12-09: "it
 * should mock passenger name selection ... baggage or meal or flight insurance"). Each page reads
 * and writes this one record, and the price is always worked out here, never on a page.
 */

export interface TripLeg {
  flight: MeridianFlightOffer;
  fare: FareOption;
  cabin: CabinClass;
}

export interface TripPassenger {
  title: "Ms" | "Mr" | "Mx";
  firstName: string;
  lastName: string;
  birth: string;
  nationality: string;
  passport: string;
  memberId: string;
}

export type LegKey = "outbound" | "ret";
export type MealId = "standard" | "vegetarian" | "vegan" | "gluten-free" | "alpine";
export type InsuranceId = "none" | "travel" | "full";

export interface TripDraft {
  outbound: TripLeg | null;
  ret: TripLeg | null;
  passengers: TripPassenger[];
  contact: { email: string; phone: string };
  /** One seat per traveller per flight; "" means "give me one at check-in". */
  seats: Record<LegKey, string[]>;
  /** Extra checked bags per flight, on top of what the fare includes. */
  extraBags: number;
  sports: boolean;
  meal: MealId;
  insurance: InsuranceId;
  priority: boolean;
  lounge: boolean;
}

export function emptyTrip(): TripDraft {
  return {
    outbound: null,
    ret: null,
    passengers: [],
    contact: { email: "", phone: "" },
    seats: { outbound: [], ret: [] },
    extraBags: 0,
    sports: false,
    meal: "standard",
    insurance: "none",
    priority: false,
    lounge: false,
  };
}

/** People the lead traveller has flown with before, offered when adding a traveller. */
export const SAVED_COMPANIONS: readonly TripPassenger[] = [
  { title: "Mr", firstName: "Julien", lastName: "Laurent", birth: "1989-11-02", nationality: "Switzerland", passport: "X5514207", memberId: "MR-771604" },
  { title: "Ms", firstName: "Amélie", lastName: "Roth", birth: "1994-06-21", nationality: "Switzerland", passport: "X6120955", memberId: "" },
  { title: "Mr", firstName: "Noah", lastName: "Laurent", birth: "2012-03-09", nationality: "Switzerland", passport: "X7003318", memberId: "" },
];

/** The lead traveller, filled in from the profile so nothing has to be typed twice. */
export function leadPassenger(traveler: MeridianTraveler): TripPassenger {
  const [firstName, ...rest] = traveler.name.split(" ");
  return {
    title: "Mr",
    firstName,
    lastName: rest.join(" "),
    birth: "1991-03-14",
    nationality: "Switzerland",
    passport: "X4827391",
    memberId: traveler.memberId,
  };
}

/** Make the traveller list match the number searched for, keeping what was already entered. */
export function fitPassengers(trip: TripDraft, traveler: MeridianTraveler, count: number) {
  if (!trip.passengers.length) trip.passengers.push(leadPassenger(traveler));
  while (trip.passengers.length < count) {
    const saved = SAVED_COMPANIONS[trip.passengers.length - 1];
    trip.passengers.push(saved ? { ...saved } : { title: "Mx", firstName: "", lastName: "", birth: "", nationality: "", passport: "", memberId: "" });
  }
  trip.passengers.length = count;
  if (!trip.contact.email) {
    trip.contact.email = `${trip.passengers[0].firstName}.${trip.passengers[0].lastName}@example.com`.toLowerCase().replace(/\s+/g, "");
    trip.contact.phone = "+41 79 555 01 42";
  }
  for (const key of ["outbound", "ret"] as const) {
    while (trip.seats[key].length < count) trip.seats[key].push("");
    trip.seats[key].length = count;
  }
}

export function passengerComplete(p: TripPassenger): boolean {
  return Boolean(p.firstName.trim() && p.lastName.trim() && p.birth && p.passport.trim());
}

// ---------------------------------------------------------------- the cabin
/**
 * Every aircraft type has its own cabin: how many rows it is long, how many seats sit across
 * each cabin and where the aisles run, where the exits are and where the wing joins. The row
 * counts follow the real aircraft (owner, 2026-12-10: "plane is not short as this"): a
 * five-across A220, a six-across A320neo, and the two-aisle A350 and A330 for long haul. The
 * seat letters are the ones airlines use on each type.
 *
 *   A220-100  35.0 m  123 seats      A350-900  66.8 m  313 seats
 *   A220-300  38.7 m  142 seats      A330-900  63.7 m  273 seats
 *   A320neo   37.6 m  174 seats
 */
export interface CabinSection {
  id: CabinClass;
  /** First and last row. */
  rows: readonly [number, number];
  /** Seat letters across, one list per block; an aisle runs between blocks. */
  blocks: readonly (readonly string[])[];
}
export interface CabinPlan {
  /** Cabins from the nose to the tail. */
  sections: readonly CabinSection[];
  /** Rows with an exit in front of them. */
  exits: readonly number[];
  /** First and last row beside the wing. */
  wing: readonly [number, number];
}

const cabin = (id: CabinClass, first: number, last: number, across: string): CabinSection => ({
  id,
  rows: [first, last],
  blocks: across.split(" ").map((block) => [...block]),
});

const PLANS: Record<string, CabinPlan> = {
  "Airbus A220-100": {
    sections: [cabin("business", 1, 2, "AC DF"), cabin("premium", 3, 4, "AC DEF"), cabin("economy", 5, 25, "AC DEF")],
    exits: [12],
    wing: [10, 15],
  },
  "Airbus A220-300": {
    sections: [cabin("business", 1, 3, "AC DF"), cabin("premium", 4, 5, "AC DEF"), cabin("economy", 6, 29, "AC DEF")],
    exits: [14, 15],
    wing: [12, 18],
  },
  "Airbus A320neo": {
    sections: [cabin("business", 1, 3, "AC DF"), cabin("premium", 4, 5, "ABC DEF"), cabin("economy", 6, 30, "ABC DEF")],
    exits: [12, 13],
    wing: [10, 17],
  },
  // Two aisles. The exits here are the second and third pair of doors, not hatches over the wing.
  "Airbus A350-900": {
    sections: [cabin("business", 1, 7, "A DG K"), cabin("premium", 8, 10, "AC DEFG HK"), cabin("economy", 11, 39, "ABC DEG HJK")],
    exits: [8, 24],
    wing: [16, 27],
  },
  "Airbus A330-900": {
    sections: [cabin("business", 1, 7, "A DG K"), cabin("premium", 8, 10, "AC DEG HK"), cabin("economy", 11, 38, "AC DEFG HK")],
    exits: [8, 23],
    wing: [15, 25],
  },
};

export function cabinPlan(aircraft: string): CabinPlan {
  return PLANS[aircraft] ?? PLANS["Airbus A320neo"];
}

/** How many seats the aircraft has. */
export function seatCount(plan: CabinPlan): number {
  return plan.sections.reduce((n, s) => n + (s.rows[1] - s.rows[0] + 1) * s.blocks.flat().length, 0);
}

export function rowSection(plan: CabinPlan, row: number): CabinSection {
  return plan.sections.find((s) => row >= s.rows[0] && row <= s.rows[1]) ?? plan.sections[plan.sections.length - 1];
}

/** The Economy rows behind an exit have room to stretch out. */
export function isLegroomRow(plan: CabinPlan, row: number): boolean {
  return plan.exits.includes(row) && rowSection(plan, row).id === "economy";
}

/** The seat positions as a traveller reads them. `seatPosition` keeps the English id; this is what is shown. */
export const SEAT_POSITION: Record<"Window" | "Aisle" | "Middle", Text> = {
  Window: { en: "Window", fr: "Fenêtre", de: "Fenster" },
  Aisle: { en: "Aisle", fr: "Couloir", de: "Gang" },
  Middle: { en: "Middle", fr: "Milieu", de: "Mitte" },
};

/** A seat at a wall is a window seat; any other seat at the end of its block is on an aisle. */
export function seatPosition(plan: CabinPlan, seat: string): "Window" | "Aisle" | "Middle" {
  const { blocks } = rowSection(plan, Number.parseInt(seat, 10));
  const letter = seat.slice(-1);
  const b = blocks.findIndex((block) => block.includes(letter));
  if (b < 0) return "Aisle";
  const i = blocks[b].indexOf(letter);
  if ((b === 0 && i === 0) || (b === blocks.length - 1 && i === blocks[b].length - 1)) return "Window";
  return i === 0 || i === blocks[b].length - 1 ? "Aisle" : "Middle";
}

function seatHash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  return (h ^ (h >>> 13)) >>> 0;
}

/** Whether someone else already has this seat on this flight. Fuller flights have fewer free seats. */
export function seatTaken(flight: MeridianFlightOffer, seat: string): boolean {
  const busy = flight.seatsLeft <= 3 ? 62 : flight.seatsLeft <= 7 ? 46 : 34;
  return seatHash(`${flight.id}:${seat}`) % 100 < busy;
}

/** What one seat costs on top of the fare. */
export function seatFee(leg: TripLeg, seat: string): number {
  if (!seat) return 0;
  const plan = cabinPlan(leg.flight.aircraft);
  const row = Number.parseInt(seat, 10);
  if (rowSection(plan, row).id !== "economy") return 0;
  const longHaul = Number(leg.flight.duration.split("h")[0]) >= 6;
  if (isLegroomRow(plan, row)) return leg.fare.legroomIncluded ? 0 : longHaul ? 95 : 45;
  return leg.fare.seatIncluded ? 0 : longHaul ? 28 : 12;
}

/** A free seat in the traveller's cabin that suits their habit, for anyone who skips choosing. */
export function suggestSeat(leg: TripLeg, prefer: "Window" | "Aisle", taken: readonly string[]): string {
  const plan = cabinPlan(leg.flight.aircraft);
  const section = plan.sections.find((s) => s.id === leg.cabin) ?? plan.sections[plan.sections.length - 1];
  for (let row = section.rows[0]; row <= section.rows[1]; row++) {
    if (isLegroomRow(plan, row)) continue;
    for (const letter of section.blocks.flat()) {
      const seat = `${row}${letter}`;
      if (seatPosition(plan, seat) === prefer && !seatTaken(leg.flight, seat) && !taken.includes(seat)) return seat;
    }
  }
  return `${section.rows[0]}A`;
}

// ---------------------------------------------------------------- extras
export const MEALS: readonly { id: MealId; name: Text; note: Text; price: number }[] = [
  {
    id: "standard",
    name: { en: "Standard", fr: "Standard", de: "Standard" },
    note: { en: "Whatever is served on the day", fr: "Le plat servi le jour du vol", de: "Das, was am Flugtag serviert wird" },
    price: 0,
  },
  {
    id: "vegetarian",
    name: { en: "Vegetarian", fr: "Végétarien", de: "Vegetarisch" },
    note: { en: "No meat or fish", fr: "Sans viande ni poisson", de: "Ohne Fleisch und Fisch" },
    price: 0,
  },
  {
    id: "vegan",
    name: { en: "Vegan", fr: "Végétalien", de: "Vegan" },
    note: { en: "No animal products", fr: "Sans produits d’origine animale", de: "Ohne tierische Produkte" },
    price: 0,
  },
  {
    id: "gluten-free",
    name: { en: "Gluten-free", fr: "Sans gluten", de: "Glutenfrei" },
    note: { en: "Prepared without gluten", fr: "Préparé sans gluten", de: "Ohne Gluten zubereitet" },
    price: 0,
  },
  {
    id: "alpine",
    name: { en: "Alpine kitchen", fr: "Cuisine alpine", de: "Alpenküche" },
    note: {
      en: "A cooked meal from the Swiss menu, with a drink",
      fr: "Un plat chaud de la carte suisse, boisson comprise",
      de: "Ein warmes Gericht von der Schweizer Karte, inklusive Getränk",
    },
    price: 18,
  },
];

export const INSURANCE: readonly { id: InsuranceId; name: Text; note: Text; price: number }[] = [
  {
    id: "none",
    name: { en: "No cover", fr: "Sans assurance", de: "Ohne Versicherung" },
    note: { en: "Travel at your own risk", fr: "Voyagez à vos propres risques", de: "Reisen auf eigenes Risiko" },
    price: 0,
  },
  {
    id: "travel",
    name: { en: "Travel cover", fr: "Assurance voyage", de: "Reiseversicherung" },
    note: {
      en: "Cancellation for illness, medical costs abroad, lost or late bags",
      fr: "Annulation pour maladie, frais médicaux à l’étranger, bagages perdus ou retardés",
      de: "Annullierung bei Krankheit, medizinische Kosten im Ausland, verlorenes oder verspätetes Gepäck",
    },
    price: 19,
  },
  {
    id: "full",
    name: { en: "Full cover", fr: "Assurance complète", de: "Komplettschutz" },
    note: {
      en: "Everything in Travel cover, and cancel for any reason up to 24 hours before",
      fr: "Tout ce que couvre l’assurance voyage, et annulation pour n’importe quel motif jusqu’à 24 heures avant le départ",
      de: "Alles aus der Reiseversicherung, plus Annullierung aus jedem Grund bis 24 Stunden vor Abflug",
    },
    price: 34,
  },
];

export const EXTRA_BAG_PRICE = 45;
export const SPORTS_PRICE = 60;
export const PRIORITY_PRICE = 15;
export const LOUNGE_PRICE = 39;
const TAX_RATE = 0.12;

export function tripLegs(trip: TripDraft): { key: LegKey; leg: TripLeg }[] {
  const legs: { key: LegKey; leg: TripLeg }[] = [];
  if (trip.outbound) legs.push({ key: "outbound", leg: trip.outbound });
  if (trip.ret) legs.push({ key: "ret", leg: trip.ret });
  return legs;
}

/** The lounge is part of the ticket in Business and for Gold and Platinum members. */
export function loungeIncluded(trip: TripDraft, traveler: MeridianTraveler): boolean {
  return trip.outbound?.cabin === "business" || traveler.tier !== "Meridian Silver";
}

export interface PriceLine {
  id: string;
  label: Text;
  amount: number;
}

const same = (text: string): Text => ({ en: text, fr: text, de: text });

/** Every line of the price, in the order a receipt lists them, and the total. */
export function tripPrice(trip: TripDraft, traveler: MeridianTraveler): { lines: PriceLine[]; total: number } {
  const legs = tripLegs(trip);
  const people = Math.max(1, trip.passengers.length);
  const lines: PriceLine[] = [];
  let fares = 0;
  for (const { key, leg } of legs) {
    const amount = leg.fare.price * people;
    fares += amount;
    lines.push({
      id: `fare-${key}`,
      label: same(`${leg.flight.origin} – ${leg.flight.destination} · ${leg.fare.name}${people > 1 ? ` × ${people}` : ""}`),
      amount,
    });
  }
  const seats = legs.reduce(
    (sum, { key, leg }) => sum + trip.seats[key].reduce((s, seat) => s + seatFee(leg, seat), 0),
    0,
  );
  if (seats) lines.push({ id: "seats", label: { en: "Seats", fr: "Sièges", de: "Sitzplätze" }, amount: seats });
  if (trip.extraBags) {
    lines.push({
      id: "bags",
      label: {
        en: `Extra bag × ${trip.extraBags}${legs.length > 1 ? ", both flights" : ""}`,
        fr: `Bagage supplémentaire × ${trip.extraBags}${legs.length > 1 ? ", les deux vols" : ""}`,
        de: `Zusätzliches Gepäckstück × ${trip.extraBags}${legs.length > 1 ? ", beide Flüge" : ""}`,
      },
      amount: trip.extraBags * EXTRA_BAG_PRICE * legs.length,
    });
  }
  if (trip.sports) lines.push({ id: "sports", label: { en: "Sports equipment", fr: "Équipement sportif", de: "Sportgepäck" }, amount: SPORTS_PRICE * legs.length });
  const meal = MEALS.find((m) => m.id === trip.meal);
  if (meal?.price) lines.push({ id: "meal", label: { en: `${meal.name.en} meal`, fr: `Repas · ${meal.name.fr}`, de: `Menü · ${meal.name.de}` }, amount: meal.price * people * legs.length });
  if (trip.priority) lines.push({ id: "priority", label: { en: "Priority and fast track", fr: "Accès prioritaire et fast track", de: "Priority und Fast Track" }, amount: PRIORITY_PRICE * people * legs.length });
  if (trip.lounge && !loungeIncluded(trip, traveler)) lines.push({ id: "lounge", label: { en: "Lounge before departure", fr: "Salon avant le départ", de: "Lounge vor dem Abflug" }, amount: LOUNGE_PRICE * people });
  const cover = INSURANCE.find((i) => i.id === trip.insurance);
  if (cover?.price) lines.push({ id: "insurance", label: cover.name, amount: cover.price * people });
  lines.push({ id: "taxes", label: { en: "Taxes and airport fees", fr: "Taxes et redevances aéroportuaires", de: "Steuern und Flughafengebühren" }, amount: Math.round(fares * TAX_RATE) });
  return { lines, total: lines.reduce((sum, line) => sum + line.amount, 0) };
}
