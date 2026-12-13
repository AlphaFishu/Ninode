/**
 * Discover: what Home offers below its tools, for the traveller who has nothing to do today and
 * is only looking (owner, 2026-12-09: "discover X Y Z content below home"). Three kinds, each
 * laid out differently so the page does not read as rows of the same box:
 * places to fly (a rail), city guides (one large, then a list) and good to know (wide pages).
 * Every piece opens to something to read and ends in something to do.
 */
import { money, type Text } from "../i18n";

const base = "/assets/products/meridian-v2";
const same = (text: string): Text => ({ en: text, fr: text, de: text });

export interface DiscoverStory {
  id: string;
  kicker: Text;
  title: Text;
  line: Text;
  photo: string;
  /** Short passages, each under its own small heading. */
  parts: readonly { head: Text; text: Text }[];
  /** Rows of a small table, for a piece that compares things. */
  table?: { columns: readonly Text[]; rows: readonly (readonly Text[])[] };
  action:
    | { kind: "flights"; label: Text; destination: string }
    | { kind: "scan"; label: Text }
    | { kind: "profile"; label: Text }
    | { kind: "search"; label: Text };
}

export const CITY_GUIDES: readonly DiscoverStory[] = [
  {
    id: "guide-london",
    kicker: { en: "City guide · 4 min", fr: "Guide de la ville · 4 min", de: "Stadtführer · 4 Min." },
    title: { en: "Two days in London", fr: "Deux jours à Londres", de: "Zwei Tage in London" },
    line: {
      en: "Markets in the morning, the river at dusk",
      fr: "Les marchés le matin, la Tamise au crépuscule",
      de: "Märkte am Morgen, der Fluss in der Dämmerung",
    },
    photo: `${base}/guide-london.webp`,
    parts: [
      {
        head: { en: "Morning", fr: "Matin", de: "Morgen" },
        text: {
          en: "Be at Borough Market before ten, while the stalls are still setting up. Coffee in hand, follow the river path west to Tate Modern; the main hall is free.",
          fr: "Soyez à Borough Market avant dix heures, pendant que les étals s’installent. Un café à la main, suivez le chemin au bord de la Tamise vers l’ouest jusqu’à la Tate Modern ; le grand hall est gratuit.",
          de: "Seien Sie vor zehn Uhr im Borough Market, solange die Stände noch aufgebaut werden. Folgen Sie mit einem Kaffee in der Hand dem Flussweg nach Westen zur Tate Modern; die grosse Halle ist kostenlos.",
        },
      },
      {
        head: { en: "Afternoon", fr: "Après-midi", de: "Nachmittag" },
        text: {
          en: "Cross the footbridge to St Paul's and walk north into Clerkenwell for a late lunch. The side streets here are quieter than anything around Covent Garden.",
          fr: "Traversez la passerelle jusqu’à St Paul’s et remontez vers le nord, à Clerkenwell, pour un déjeuner tardif. Les petites rues y sont bien plus calmes que celles de Covent Garden.",
          de: "Überqueren Sie die Fussgängerbrücke zur St Paul’s Cathedral und gehen Sie nordwärts nach Clerkenwell zu einem späten Mittagessen. Die Seitenstrassen sind hier ruhiger als alles rund um Covent Garden.",
        },
      },
      {
        head: { en: "Evening", fr: "Soir", de: "Abend" },
        text: {
          en: "Take the Thames boat from Embankment to Greenwich as the light goes. It costs about the same as the Underground and it is the best view of the city.",
          fr: "Prenez le bateau sur la Tamise d’Embankment à Greenwich à la tombée du jour. Il coûte à peu près le prix du métro et offre la plus belle vue sur la ville.",
          de: "Nehmen Sie bei Einbruch der Dämmerung das Themse-Boot von Embankment nach Greenwich. Es kostet etwa gleich viel wie die U-Bahn und bietet die schönste Aussicht auf die Stadt.",
        },
      },
      {
        head: { en: "From the airport", fr: "Depuis l’aéroport", de: "Vom Flughafen" },
        text: {
          en: "The Elizabeth line reaches Paddington from Heathrow in about half an hour.",
          fr: "La ligne Elizabeth rejoint Paddington depuis Heathrow en une demi-heure environ.",
          de: "Die Elizabeth Line fährt in rund einer halben Stunde von Heathrow nach Paddington.",
        },
      },
    ],
    action: { kind: "flights", label: { en: "Flights to London", fr: "Vols vers Londres", de: "Flüge nach London" }, destination: "LHR" },
  },
  {
    id: "guide-paris",
    kicker: { en: "City guide · 3 min", fr: "Guide de la ville · 3 min", de: "Stadtführer · 3 Min." },
    title: { en: "Paris without the queues", fr: "Paris sans les files d’attente", de: "Paris ohne Warteschlangen" },
    line: {
      en: "Three museums that are never full",
      fr: "Trois musées jamais bondés",
      de: "Drei Museen, die nie überfüllt sind",
    },
    photo: `${base}/guide-paris.webp`,
    parts: [
      {
        head: { en: "Instead of the Louvre", fr: "Au lieu du Louvre", de: "Statt des Louvre" },
        text: {
          en: "The Musée Rodin has the sculpture, a garden to sit in, and no line on a weekday morning.",
          fr: "Le musée Rodin offre de la sculpture, un jardin où s’asseoir et pas de file d’attente un matin de semaine.",
          de: "Das Musée Rodin bietet Skulpturen, einen Garten zum Verweilen und an einem Wochentagmorgen keine Warteschlange.",
        },
      },
      {
        head: { en: "Instead of the tower", fr: "Au lieu de la tour", de: "Statt des Turms" },
        text: {
          en: "The roof of the Galeries Lafayette is free, open all day, and looks straight at it.",
          fr: "La terrasse des Galeries Lafayette est gratuite, ouverte toute la journée, et fait face à la tour.",
          de: "Die Dachterrasse der Galeries Lafayette ist kostenlos, ganztägig geöffnet und blickt direkt auf den Turm.",
        },
      },
      {
        head: { en: "Where to eat", fr: "Où manger", de: "Wo essen" },
        text: {
          en: "Book nothing. Walk the Canal Saint-Martin around eight and take the first terrace with a free table.",
          fr: "Ne réservez rien. Longez le canal Saint-Martin vers vingt heures et installez-vous à la première terrasse avec une table libre.",
          de: "Reservieren Sie nichts. Spazieren Sie gegen acht Uhr dem Canal Saint-Martin entlang und setzen Sie sich auf die erste Terrasse mit einem freien Tisch.",
        },
      },
      {
        head: { en: "From the airport", fr: "Depuis l’aéroport", de: "Vom Flughafen" },
        text: {
          en: "RER B runs from Charles de Gaulle to the centre in about forty minutes.",
          fr: "Le RER B relie Roissy-Charles-de-Gaulle au centre en quarante minutes environ.",
          de: "Die RER B fährt in rund vierzig Minuten vom Flughafen Charles de Gaulle ins Zentrum.",
        },
      },
    ],
    action: { kind: "flights", label: { en: "Flights to Paris", fr: "Vols vers Paris", de: "Flüge nach Paris" }, destination: "CDG" },
  },
  {
    id: "guide-milan",
    kicker: { en: "City guide · 3 min", fr: "Guide de la ville · 3 min", de: "Stadtführer · 3 Min." },
    title: { en: "Milan in an afternoon", fr: "Milan en un après-midi", de: "Mailand an einem Nachmittag" },
    line: {
      en: "For a long connection or a short stay",
      fr: "Pour une longue correspondance ou un court séjour",
      de: "Für einen langen Aufenthalt zwischen Flügen oder einen Kurztrip",
    },
    photo: `${base}/guide-milan.webp`,
    parts: [
      {
        head: { en: "First", fr: "D’abord", de: "Zuerst" },
        text: {
          en: "Walk through the Galleria to the Duomo and go up to the roof. The lift saves time; the stairs save a few euros.",
          fr: "Traversez la Galleria jusqu’au Duomo et montez sur le toit. L’ascenseur fait gagner du temps ; l’escalier fait économiser quelques euros.",
          de: "Gehen Sie durch die Galleria zum Dom und steigen Sie aufs Dach. Der Lift spart Zeit, die Treppe ein paar Euro.",
        },
      },
      {
        head: { en: "Then", fr: "Ensuite", de: "Danach" },
        text: {
          en: "Tram 1 from Piazza Cordusio is a wooden carriage from the 1920s and still an ordinary tram. Ride it to the castle.",
          fr: "Le tram 1 depuis la piazza Cordusio est une voiture en bois des années 1920, et pourtant un tram tout à fait ordinaire. Prenez-le jusqu’au château.",
          de: "Die Tramlinie 1 ab der Piazza Cordusio ist ein Holzwagen aus den 1920er-Jahren und trotzdem eine ganz normale Tram. Fahren Sie damit bis zum Castello.",
        },
      },
      {
        head: { en: "Before you leave", fr: "Avant de partir", de: "Bevor Sie gehen" },
        text: {
          en: "Aperitivo starts around six in Brera: order one drink and the food on the bar comes with it.",
          fr: "L’apéritif commence vers dix-huit heures à Brera : commandez une boisson et le buffet du comptoir est offert.",
          de: "Der Aperitivo beginnt gegen sechs Uhr in Brera: Bestellen Sie ein Getränk, und das Essen an der Bar gibt es dazu.",
        },
      },
      {
        head: { en: "From the airport", fr: "Depuis l’aéroport", de: "Vom Flughafen" },
        text: {
          en: "The Malpensa Express reaches Cadorna station in under forty minutes.",
          fr: "Le Malpensa Express rejoint la gare de Cadorna en moins de quarante minutes.",
          de: "Der Malpensa Express erreicht den Bahnhof Cadorna in weniger als vierzig Minuten.",
        },
      },
    ],
    action: { kind: "flights", label: { en: "Flights to Milan", fr: "Vols vers Milan", de: "Flüge nach Mailand" }, destination: "MXP" },
  },
];

const yes: Text = { en: "Yes", fr: "Oui", de: "Ja" };
const no: Text = { en: "No", fr: "Non", de: "Nein" };
const usd = (n: number): Text => ({ en: money(n, "en"), fr: money(n, "fr"), de: money(n, "de") });
const bag = same("1 × 23 kg");

export const GOOD_TO_KNOW: readonly DiscoverStory[] = [
  {
    id: "know-fares",
    kicker: { en: "Fares", fr: "Tarifs", de: "Tarife" },
    title: { en: "Light, Classic or Flex?", fr: "Light, Classic ou Flex ?", de: "Light, Classic oder Flex?" },
    line: {
      en: "What each fare includes, in one minute",
      fr: "Ce qu’inclut chaque tarif, en une minute",
      de: "Was jeder Tarif beinhaltet, in einer Minute",
    },
    photo: `${base}/wing.webp`,
    parts: [
      {
        head: { en: "The short answer", fr: "En bref", de: "Die Kurzantwort" },
        text: {
          en: "Every fare is the same seat on the same flight. What changes is the bag you may check, when you choose a seat, and what happens if your plans move.",
          fr: "Tous les tarifs donnent le même siège sur le même vol. Ce qui change : le bagage que vous pouvez enregistrer, le moment où vous choisissez votre siège et ce qui se passe si vos projets changent.",
          de: "Jeder Tarif bedeutet denselben Sitzplatz im selben Flug. Der Unterschied liegt beim Gepäckstück, das Sie aufgeben dürfen, beim Zeitpunkt der Sitzplatzwahl und bei dem, was passiert, wenn sich Ihre Pläne ändern.",
        },
      },
    ],
    table: {
      columns: [same(""), same("Light"), same("Classic"), same("Flex")],
      rows: [
        [{ en: "Cabin bag", fr: "Bagage cabine", de: "Handgepäck" }, yes, yes, yes],
        [{ en: "Checked bag", fr: "Bagage en soute", de: "Aufgabegepäck" }, no, bag, bag],
        [
          { en: "Seat", fr: "Siège", de: "Sitzplatz" },
          { en: "At check-in", fr: "À l’enregistrement", de: "Beim Check-in" },
          { en: "Standard", fr: "Standard", de: "Standard" },
          { en: "Any seat", fr: "Au choix", de: "Beliebig" },
        ],
        [
          { en: "Changes", fr: "Modifications", de: "Umbuchungen" },
          usd(90),
          usd(60),
          { en: "Free", fr: "Gratuites", de: "Gratis" },
        ],
        [
          { en: "Refund", fr: "Remboursement", de: "Rückerstattung" },
          no,
          { en: "Credit", fr: "Avoir", de: "Gutschein" },
          { en: "In full", fr: "Intégral", de: "Voll" },
        ],
      ],
    },
    action: { kind: "search", label: { en: "Search flights", fr: "Rechercher des vols", de: "Flüge suchen" } },
  },
  {
    id: "know-bagdrop",
    kicker: { en: "At the airport", fr: "À l’aéroport", de: "Am Flughafen" },
    title: { en: "Tag your own bag", fr: "Étiquetez vous-même votre bagage", de: "Gepäck selbst etikettieren" },
    line: {
      en: "Skip the desk with the bag-drop kiosk",
      fr: "Évitez le comptoir grâce à la borne de dépôt bagages",
      de: "Ohne Schalter dank Gepäckautomat",
    },
    photo: `${base}/gate.webp`,
    parts: [
      {
        head: { en: "How it works", fr: "Comment ça marche", de: "So funktioniert es" },
        text: {
          en: "Check in here first. At the airport, open Scan and point it at the code on any Meridian bag-drop kiosk. The kiosk prints the tag; you fix it on and put the bag on the belt.",
          fr: "Enregistrez-vous d’abord ici. À l’aéroport, ouvrez Scanner et pointez-le sur le code de n’importe quelle borne de dépôt bagages Meridian. La borne imprime l’étiquette ; vous la fixez et posez le bagage sur le tapis.",
          de: "Checken Sie zuerst hier ein. Öffnen Sie am Flughafen Scannen und richten Sie die Kamera auf den Code eines beliebigen Meridian-Gepäckautomaten. Der Automat druckt das Label; Sie bringen es an und legen das Gepäck aufs Band.",
        },
      },
      {
        head: { en: "When", fr: "Quand", de: "Wann" },
        text: {
          en: "Bag drop opens three hours before departure and closes forty-five minutes before.",
          fr: "Le dépôt des bagages ouvre trois heures avant le départ et ferme quarante-cinq minutes avant.",
          de: "Die Gepäckaufgabe öffnet drei Stunden vor Abflug und schliesst fünfundvierzig Minuten davor.",
        },
      },
      {
        head: { en: "After", fr: "Ensuite", de: "Danach" },
        text: {
          en: "The tag number and the belt at arrival appear on your flight in Trips.",
          fr: "Le numéro d’étiquette et le tapis de livraison à l’arrivée apparaissent sur votre vol dans Voyages.",
          de: "Die Labelnummer und das Gepäckband bei der Ankunft erscheinen bei Ihrem Flug unter Reisen.",
        },
      },
    ],
    action: { kind: "scan", label: { en: "Open Scan", fr: "Ouvrir Scanner", de: "Scannen öffnen" } },
  },
  {
    id: "know-lounge",
    kicker: { en: "Before you fly", fr: "Avant le vol", de: "Vor dem Flug" },
    title: { en: "The lounge at Zurich", fr: "Le salon de Zurich", de: "Die Lounge in Zürich" },
    line: {
      en: "Who gets in, and what is inside",
      fr: "Qui peut entrer, et ce qu’il y a à l’intérieur",
      de: "Wer Zutritt hat und was Sie erwartet",
    },
    photo: `${base}/lounge.webp`,
    parts: [
      {
        head: { en: "Who gets in", fr: "Qui peut entrer", de: "Wer Zutritt hat" },
        text: {
          en: `Business travellers and Gold and Platinum members, with one guest. Anyone else can add the lounge to a booking for ${money(39, "en")}.`,
          fr: `Les voyageurs en Business et les membres Gold et Platinum, avec un invité. Tous les autres peuvent ajouter le salon à leur réservation pour ${money(39, "fr")}.`,
          de: `Reisende in der Business Class sowie Gold- und Platinum-Mitglieder, mit einer Begleitperson. Alle anderen können die Lounge für ${money(39, "de")} zur Buchung hinzufügen.`,
        },
      },
      {
        head: { en: "Inside", fr: "À l’intérieur", de: "Im Innern" },
        text: {
          en: "A kitchen that cooks to order until an hour before the last departure, showers, and quiet rooms facing the runway.",
          fr: "Une cuisine qui prépare à la commande jusqu’à une heure avant le dernier départ, des douches et des salles calmes face à la piste.",
          de: "Eine Küche, die bis eine Stunde vor dem letzten Abflug frisch zubereitet, Duschen und ruhige Räume mit Blick auf die Piste.",
        },
      },
      {
        head: { en: "Where", fr: "Où", de: "Wo" },
        text: {
          en: "Terminal E, one level above the gates. Scan the code at the desk to enter.",
          fr: "Terminal E, un niveau au-dessus des portes. Scannez le code à l’accueil pour entrer.",
          de: "Terminal E, eine Ebene über den Gates. Scannen Sie den Code am Empfang, um einzutreten.",
        },
      },
    ],
    action: { kind: "profile", label: { en: "See your membership", fr: "Voir votre statut membre", de: "Ihre Mitgliedschaft ansehen" } },
  },
];
