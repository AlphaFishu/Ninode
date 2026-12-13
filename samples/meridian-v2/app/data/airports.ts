/**
 * Every airport the traveller can type into From and To: the main airports of Europe, and New York
 * for the long-haul route (owner, 2026-12-11: "type to search with quick pick choice", "flexible to
 * type anywhere in EU"). Codes, cities, countries and positions are the real ones; `utc` is the
 * summer clock (minutes ahead of UTC), as the sample's dates run May to October. Flights between
 * any two of them are made from these facts in schedule.ts, so no airport needs a table or a photo.
 */
export interface AirportFact {
  code: string;
  city: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  utc: number;
  /** Where Meridian checks in; "1" where the airport has one main terminal for us. */
  terminal: string;
}

type Row = readonly [code: string, city: string, name: string, country: string, lat: number, lon: number, utc: number, terminal?: string];

const ROWS: readonly Row[] = [
  // Switzerland
  ["ZRH", "Zurich", "Zurich Airport", "Switzerland", 47.458, 8.555, 120, "E"],
  ["GVA", "Geneva", "Geneva Airport", "Switzerland", 46.238, 6.109, 120],
  ["BSL", "Basel", "EuroAirport", "Switzerland", 47.59, 7.53, 120],
  ["BRN", "Bern", "Belp", "Switzerland", 46.914, 7.499, 120],
  ["LUG", "Lugano", "Agno", "Switzerland", 46.004, 8.911, 120],
  // United Kingdom and Ireland
  ["LHR", "London", "Heathrow Airport", "United Kingdom", 51.47, -0.454, 60, "T2"],
  ["LGW", "London", "Gatwick Airport", "United Kingdom", 51.148, -0.19, 60, "S"],
  ["LCY", "London", "London City Airport", "United Kingdom", 51.505, 0.055, 60],
  ["STN", "London", "Stansted Airport", "United Kingdom", 51.885, 0.235, 60],
  ["LTN", "London", "Luton Airport", "United Kingdom", 51.875, -0.368, 60],
  ["MAN", "Manchester", "Manchester Airport", "United Kingdom", 53.354, -2.275, 60, "T2"],
  ["BHX", "Birmingham", "Birmingham Airport", "United Kingdom", 52.454, -1.748, 60],
  ["BRS", "Bristol", "Bristol Airport", "United Kingdom", 51.383, -2.719, 60],
  ["EDI", "Edinburgh", "Edinburgh Airport", "United Kingdom", 55.95, -3.373, 60],
  ["GLA", "Glasgow", "Glasgow Airport", "United Kingdom", 55.872, -4.433, 60],
  ["BFS", "Belfast", "Belfast International", "United Kingdom", 54.658, -6.216, 60],
  ["DUB", "Dublin", "Dublin Airport", "Ireland", 53.421, -6.27, 60, "T2"],
  ["ORK", "Cork", "Cork Airport", "Ireland", 51.841, -8.491, 60],
  // France
  ["CDG", "Paris", "Charles de Gaulle", "France", 49.01, 2.55, 120, "T1"],
  ["ORY", "Paris", "Orly Airport", "France", 48.723, 2.379, 120, "4"],
  ["NCE", "Nice", "Nice Côte d'Azur", "France", 43.658, 7.216, 120, "2"],
  ["LYS", "Lyon", "Lyon–Saint-Exupéry", "France", 45.726, 5.091, 120],
  ["MRS", "Marseille", "Marseille Provence", "France", 43.437, 5.215, 120],
  ["TLS", "Toulouse", "Toulouse–Blagnac", "France", 43.629, 1.364, 120],
  ["BOD", "Bordeaux", "Bordeaux–Mérignac", "France", 44.828, -0.716, 120],
  ["NTE", "Nantes", "Nantes Atlantique", "France", 47.153, -1.611, 120],
  // Benelux
  ["AMS", "Amsterdam", "Schiphol Airport", "Netherlands", 52.31, 4.764, 120, "B"],
  ["RTM", "Rotterdam", "Rotterdam The Hague", "Netherlands", 51.957, 4.437, 120],
  ["EIN", "Eindhoven", "Eindhoven Airport", "Netherlands", 51.45, 5.375, 120],
  ["BRU", "Brussels", "Brussels Airport", "Belgium", 50.901, 4.484, 120, "A"],
  ["CRL", "Brussels", "Brussels South Charleroi", "Belgium", 50.459, 4.453, 120],
  ["LUX", "Luxembourg", "Luxembourg Airport", "Luxembourg", 49.627, 6.204, 120],
  // Germany and Austria
  ["FRA", "Frankfurt", "Frankfurt Airport", "Germany", 50.033, 8.571, 120, "T1"],
  ["MUC", "Munich", "Munich Airport", "Germany", 48.354, 11.786, 120, "T2"],
  ["BER", "Berlin", "Berlin Brandenburg", "Germany", 52.366, 13.503, 120],
  ["HAM", "Hamburg", "Hamburg Airport", "Germany", 53.63, 9.988, 120],
  ["DUS", "Düsseldorf", "Düsseldorf Airport", "Germany", 51.289, 6.767, 120],
  ["CGN", "Cologne", "Cologne Bonn Airport", "Germany", 50.866, 7.143, 120],
  ["STR", "Stuttgart", "Stuttgart Airport", "Germany", 48.69, 9.222, 120],
  ["HAJ", "Hanover", "Hannover Airport", "Germany", 52.461, 9.685, 120],
  ["NUE", "Nuremberg", "Nuremberg Airport", "Germany", 49.499, 11.067, 120],
  ["VIE", "Vienna", "Vienna International", "Austria", 48.11, 16.57, 120, "3"],
  ["SZG", "Salzburg", "Salzburg Airport", "Austria", 47.793, 13.004, 120],
  ["INN", "Innsbruck", "Innsbruck Airport", "Austria", 47.26, 11.344, 120],
  // Spain and Portugal
  ["MAD", "Madrid", "Madrid–Barajas", "Spain", 40.472, -3.561, 120, "T4"],
  ["BCN", "Barcelona", "Barcelona–El Prat", "Spain", 41.297, 2.078, 120, "T1"],
  ["AGP", "Málaga", "Málaga Airport", "Spain", 36.675, -4.499, 120],
  ["PMI", "Palma de Mallorca", "Palma de Mallorca Airport", "Spain", 39.552, 2.739, 120],
  ["IBZ", "Ibiza", "Ibiza Airport", "Spain", 38.873, 1.373, 120],
  ["ALC", "Alicante", "Alicante–Elche", "Spain", 38.282, -0.558, 120],
  ["VLC", "Valencia", "Valencia Airport", "Spain", 39.489, -0.482, 120],
  ["SVQ", "Seville", "Seville Airport", "Spain", 37.418, -5.893, 120],
  ["BIO", "Bilbao", "Bilbao Airport", "Spain", 43.301, -2.911, 120],
  ["TFS", "Tenerife", "Tenerife South", "Spain", 28.044, -16.573, 60],
  ["LPA", "Gran Canaria", "Gran Canaria Airport", "Spain", 27.932, -15.387, 60],
  ["LIS", "Lisbon", "Humberto Delgado Airport", "Portugal", 38.774, -9.134, 60],
  ["OPO", "Porto", "Francisco Sá Carneiro", "Portugal", 41.248, -8.681, 60],
  ["FAO", "Faro", "Faro Airport", "Portugal", 37.014, -7.966, 60],
  ["FNC", "Funchal", "Madeira Airport", "Portugal", 32.698, -16.774, 60],
  // Italy and Malta
  ["FCO", "Rome", "Fiumicino Airport", "Italy", 41.8, 12.239, 120, "T1"],
  ["CIA", "Rome", "Ciampino Airport", "Italy", 41.799, 12.595, 120],
  ["MXP", "Milan", "Malpensa Airport", "Italy", 45.63, 8.723, 120, "T1"],
  ["LIN", "Milan", "Linate Airport", "Italy", 45.445, 9.277, 120],
  ["BGY", "Milan", "Bergamo Airport", "Italy", 45.674, 9.704, 120],
  ["VCE", "Venice", "Marco Polo Airport", "Italy", 45.505, 12.352, 120],
  ["FLR", "Florence", "Florence Airport", "Italy", 43.81, 11.205, 120],
  ["PSA", "Pisa", "Pisa Airport", "Italy", 43.684, 10.393, 120],
  ["BLQ", "Bologna", "Bologna Airport", "Italy", 44.535, 11.289, 120],
  ["TRN", "Turin", "Turin Airport", "Italy", 45.201, 7.65, 120],
  ["NAP", "Naples", "Naples Airport", "Italy", 40.886, 14.291, 120],
  ["BRI", "Bari", "Bari Airport", "Italy", 41.139, 16.761, 120],
  ["CTA", "Catania", "Catania Airport", "Italy", 37.467, 15.066, 120],
  ["PMO", "Palermo", "Palermo Airport", "Italy", 38.176, 13.091, 120],
  ["CAG", "Cagliari", "Cagliari Airport", "Italy", 39.251, 9.054, 120],
  ["OLB", "Olbia", "Olbia Costa Smeralda", "Italy", 40.899, 9.518, 120],
  ["MLA", "Valletta", "Malta International", "Malta", 35.857, 14.477, 120],
  // Greece, Cyprus and Türkiye
  ["ATH", "Athens", "Athens International", "Greece", 37.936, 23.947, 180],
  ["SKG", "Thessaloniki", "Thessaloniki Airport", "Greece", 40.52, 22.971, 180],
  ["HER", "Heraklion", "Heraklion Airport", "Greece", 35.34, 25.18, 180],
  ["CHQ", "Chania", "Chania Airport", "Greece", 35.532, 24.15, 180],
  ["JTR", "Santorini", "Santorini Airport", "Greece", 36.399, 25.479, 180],
  ["JMK", "Mykonos", "Mykonos Airport", "Greece", 37.435, 25.348, 180],
  ["RHO", "Rhodes", "Rhodes Airport", "Greece", 36.405, 28.086, 180],
  ["CFU", "Corfu", "Corfu Airport", "Greece", 39.602, 19.912, 180],
  ["LCA", "Larnaca", "Larnaca Airport", "Cyprus", 34.875, 33.625, 180],
  ["PFO", "Paphos", "Paphos Airport", "Cyprus", 34.718, 32.486, 180],
  ["IST", "Istanbul", "Istanbul Airport", "Türkiye", 41.262, 28.742, 180],
  ["SAW", "Istanbul", "Sabiha Gökçen", "Türkiye", 40.899, 29.309, 180],
  ["AYT", "Antalya", "Antalya Airport", "Türkiye", 36.899, 30.8, 180],
  // The Nordics and Iceland
  ["CPH", "Copenhagen", "Copenhagen Airport", "Denmark", 55.618, 12.656, 120, "3"],
  ["BLL", "Billund", "Billund Airport", "Denmark", 55.74, 9.152, 120],
  ["ARN", "Stockholm", "Arlanda Airport", "Sweden", 59.652, 17.919, 120, "5"],
  ["GOT", "Gothenburg", "Landvetter Airport", "Sweden", 57.663, 12.28, 120],
  ["OSL", "Oslo", "Oslo Gardermoen", "Norway", 60.194, 11.1, 120],
  ["BGO", "Bergen", "Bergen Flesland", "Norway", 60.294, 5.218, 120],
  ["HEL", "Helsinki", "Helsinki-Vantaa", "Finland", 60.317, 24.963, 180, "2"],
  ["KEF", "Reykjavík", "Keflavík International", "Iceland", 63.985, -22.606, 0],
  // The Baltics, Central and Eastern Europe
  ["RIX", "Riga", "Riga International", "Latvia", 56.924, 23.971, 180],
  ["TLL", "Tallinn", "Tallinn Airport", "Estonia", 59.413, 24.833, 180],
  ["VNO", "Vilnius", "Vilnius Airport", "Lithuania", 54.634, 25.286, 180],
  ["WAW", "Warsaw", "Warsaw Chopin", "Poland", 52.166, 20.967, 120],
  ["KRK", "Kraków", "Kraków Airport", "Poland", 50.078, 19.785, 120],
  ["GDN", "Gdańsk", "Gdańsk Airport", "Poland", 54.378, 18.466, 120],
  ["PRG", "Prague", "Václav Havel Airport", "Czechia", 50.101, 14.26, 120, "1"],
  ["BTS", "Bratislava", "Bratislava Airport", "Slovakia", 48.17, 17.213, 120],
  ["BUD", "Budapest", "Budapest Ferenc Liszt", "Hungary", 47.439, 19.262, 120, "2"],
  ["LJU", "Ljubljana", "Ljubljana Jože Pučnik", "Slovenia", 46.224, 14.458, 120],
  ["ZAG", "Zagreb", "Zagreb Airport", "Croatia", 45.743, 16.069, 120],
  ["SPU", "Split", "Split Airport", "Croatia", 43.539, 16.298, 120],
  ["DBV", "Dubrovnik", "Dubrovnik Airport", "Croatia", 42.561, 18.268, 120],
  ["BEG", "Belgrade", "Nikola Tesla Airport", "Serbia", 44.818, 20.309, 120],
  ["TIA", "Tirana", "Tirana International", "Albania", 41.415, 19.721, 120],
  ["SOF", "Sofia", "Sofia Airport", "Bulgaria", 42.697, 23.411, 180],
  ["OTP", "Bucharest", "Henri Coandă Airport", "Romania", 44.571, 26.085, 180],
  // Long haul
  ["JFK", "New York", "John F. Kennedy", "United States", 40.641, -73.778, -240, "T4"],
];

export const AIRPORTS: readonly AirportFact[] = ROWS.map(([code, city, name, country, lat, lon, utc, terminal]) => ({
  code,
  city,
  name,
  country,
  lat,
  lon,
  utc,
  terminal: terminal ?? "1",
}));

const BY_CODE = new Map(AIRPORTS.map((a) => [a.code, a]));
export const airportFact = (code: string): AirportFact | undefined => BY_CODE.get(code);

/** Great-circle distance between two airports, in km. */
export function distanceKm(a: AirportFact, b: AirportFact): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Folded for matching: "kraków", "Krakow" and "KRAKOW" all find Kraków. */
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ø/g, "o")
    .replace(/ł/g, "l")
    .toLowerCase();

/**
 * Airports for what the traveller has typed, best first: the exact code, then a city that starts
 * with it, then an airport name, then a country, then anything that contains it. A city's main
 * airport comes before its others, in the order the list gives them; a country lists its
 * airports biggest first, as the list is written.
 */
export function searchAirports(query: string, limit = 25): AirportFact[] {
  const q = fold(query.trim());
  if (!q) return [];
  const scored: { a: AirportFact; score: number; at: number }[] = [];
  AIRPORTS.forEach((a, at) => {
    const code = a.code.toLowerCase();
    const city = fold(a.city);
    const name = fold(a.name);
    const country = fold(a.country);
    const words = `${city} ${name}`.split(/[\s–-]+/);
    let score = -1;
    if (code === q) score = 0;
    else if (city.startsWith(q)) score = 1;
    else if (code.startsWith(q)) score = 2;
    else if (words.some((w) => w.startsWith(q))) score = 3;
    else if (country.startsWith(q)) score = 4;
    // Inside a word only once enough is typed: "lon" is London, not Barcelona or Thessaloniki.
    else if (q.length >= 4 && (city.includes(q) || name.includes(q))) score = 5;
    if (score >= 0) scored.push({ a, score, at });
  });
  return scored
    .sort((x, y) => x.score - y.score || (x.score === 4 ? 0 : x.a.city.localeCompare(y.a.city)) || x.at - y.at)
    .slice(0, limit)
    .map((s) => s.a);
}

/** The airports closest to one airport, itself first: "Nearby" when choosing where from. */
export function nearbyAirports(code: string, count = 3): AirportFact[] {
  const home = airportFact(code);
  if (!home) return [];
  return [...AIRPORTS].sort((x, y) => distanceKm(home, x) - distanceKm(home, y)).slice(0, count);
}

/** Where travellers from Switzerland fly most: the quick picks before anything is typed. */
export const POPULAR_DESTINATIONS = ["LHR", "CDG", "BCN", "FCO", "LIS", "AMS", "ATH", "JFK"] as const;
