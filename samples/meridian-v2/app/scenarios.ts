import type { ScenarioBranch, ScenarioModel, SceneChoice } from "../../../src/platform/app/types";
import type { StudioContext } from "../../../src/platform/app/context";
import { arrive } from "../../../src/platform/app/arrival";
import type { MeridianBooking, MeridianData } from "./data/types";
import { meridianSession } from "./data/session";
import { todayFlight } from "./data/model";

const COMMON_PAGE_STATES: readonly SceneChoice[] = [
  { id: "ready", label: "Ready", detail: "Normal interactive screen" },
  { id: "skeleton", label: "Skeleton", detail: "Initial flight schedule shimmer" },
  { id: "loading", label: "Loading", detail: "Blocking spinner over screen" },
  { id: "offline", label: "Offline (page)", detail: "Full-screen offline recovery view" },
  { id: "load-error", label: "Load error (page)", detail: "Retryable airline server error" },
  { id: "maintenance", label: "Maintenance", detail: "Scheduled airline maintenance notice" },
  { id: "offline-sheet", label: "Offline (sheet)", detail: "Blocking sheet over current page" },
  { id: "load-error-sheet", label: "Load error (sheet)", detail: "Retryable sheet overlay" },
];

function resolveActiveBooking(data: MeridianData): MeridianBooking | undefined {
  return (
    data.bookings.find((b) => b.id === meridianSession.selectedBookingId) ??
    data.bookings.find((b) => b.status !== "completed") ??
    data.bookings[0]
  );
}

/** The flight the counter QR brings in. Also what "Add a flight" gives a trigger that needs one. */
const COUNTER_FLIGHT_ID = "bk-mr208-qr";
function addCounterFlight(studio: StudioContext) {
  studio.editPreviewData((cur) => {
    const data = cur as MeridianData;
    if (!data.bookings.some((b) => b.id === COUNTER_FLIGHT_ID)) {
      data.bookings.unshift({
        id: COUNTER_FLIGHT_ID,
        pnr: "MR9L2V",
        flightNumber: "MR 208",
        origin: "ZRH",
        originCity: "Zurich",
        originTerminal: "A",
        destination: "CDG",
        destinationCity: "Paris",
        destinationTerminal: "T1",
        dateLabel: "May 22",
        departTime: "09:20",
        arriveTime: "10:40",
        duration: "1h 20m",
        aircraft: "Airbus A220-100",
        cabin: "economy",
        seat: "9A",
        gate: "A64",
        boardingTime: "08:45",
        boardingGroup: "Group 1",
        sequenceNo: "031",
        status: "checkin-open",
        totalUsd: 195,
      });
    }
  });
}

/**
 * Every trigger that acts on a flight says so when the traveller has none, with both ways to get
 * one: added now in place, or booked in the app from Home.
 */
const needsFlight: ScenarioBranch["needs"] = (studio) =>
  resolveActiveBooking(studio.data.value as MeridianData)
    ? null
    : {
        reason: "Needs a flight in Trips",
        ways: [
          { label: "Add a flight now", run: addCounterFlight },
          { label: "Book one in the app", goTo: "book" },
        ],
      };

/** A flight that is the traveller's today: what Home's travel-day card is drawn from. */
const flyingToday = (data: MeridianData) =>
  data.bookings.some((b) =>
    ["checkin-open", "checked-in", "boarding", "boarded"].includes(b.status),
  );

// Scan's "how the read goes" set: an error picked there turns every scan into its message, shown on
// the camera, instead of a result.
const SCAN_READ_ERRORS: Record<string, string> = {
  expired: "This kiosk QR code has expired. Tap Refresh on the kiosk screen and try again.",
  unreadable: "We couldn't read this code. Hold your phone steady, avoid glare and fit the whole code in the frame.",
};
function scanReadFails(studio: StudioContext): boolean {
  const message = SCAN_READ_ERRORS[studio.conditionIn("scan-read")];
  if (!message) return false;
  meridianSession.scanError = message;
  return true;
}

export const meridianScenarios: ScenarioModel = {
  journeyScope(route) {
    // The outcome acts when Pay is pressed, so Review and pay alone lists it; the pages before it
    // list nothing (owner, 2026-12-12: a condition shows only on the page it changes).
    if (route === "confirm-booking") {
      return "booking";
    }
    if (route === "checkin-confirm") {
      return "checkin";
    }
    if (route === "scan") {
      return "scan";
    }
    if (route === "book") {
      return "home";
    }
    return "app";
  },
  journeyChoices(scope) {
    if (scope === "booking") {
      return [
        { id: "happy", label: "Instant ticket issued (Happy path)" },
        { id: "pending", label: "Pending airline confirmation" },
        { id: "declined", label: "Fare sold out / Card declined" },
        { id: "network-error", label: "Ticketing timeout on submit" },
      ];
    }
    if (scope === "checkin") {
      return [
        { id: "happy", label: "Check-in approved (Boarding pass issued)" },
        { id: "declined", label: "Passport verification required at desk" },
      ];
    }
    // Home has more than one state. These switch between them without touching the trip data:
    // "Boarding" is the day of travel (the flight and its next step lead), "Non-boarding" is any
    // other day (booking leads) (owner, 2026-12-08). Boarding is drawn from a flight that is today's,
    // so without one it says so and offers one (owner, 2026-12-12).
    if (scope === "home") {
      return [
        {
          id: "happy",
          label: "Boarding: a flight today",
          needs: (studio) =>
            flyingToday(studio.data.value as MeridianData)
              ? null
              : {
                  reason: "Needs a flight today",
                  ways: [
                    {
                      label: "Add today's flight now",
                      run: (s) =>
                        s.editPreviewData((cur) => {
                          const data = cur as MeridianData;
                          data.bookings = data.bookings.filter((b) => b.id !== "bk-mr412");
                          data.bookings.unshift(todayFlight());
                        }),
                    },
                  ],
                },
        },
        { id: "non-boarding", label: "Non-boarding: no flight today" },
      ];
    }
    // What the camera is pointed at on Scan. The app has no control for this: a scanner reads
    // whatever it is shown, so the scene is a studio condition (owner, 2026-12-08).
    if (scope === "scan") {
      return [
        { id: "happy", label: "Camera sees a check-in kiosk" },
        { id: "bag-drop", label: "Camera sees a bag-drop kiosk" },
        { id: "lounge", label: "Camera sees a lounge desk terminal" },
      ];
    }
    // How the read goes, whatever the camera sees: a second set on Scan (owner, 2026-12-10). With
    // an error picked, every scan stays on the camera with the matching message.
    if (scope === "scan-read") {
      return [
        { id: "happy", label: "QR code reads" },
        { id: "expired", label: "Kiosk QR code expired" },
        { id: "unreadable", label: "QR code can't be read (glare or damage)" },
      ];
    }
    return [{ id: "happy", label: "Standard flow" }];
  },
  conditionSets(scope) {
    return scope === "scan" ? ["scan-read"] : [];
  },
  conditionMode(scope) {
    // Home's travel-day switch and Scan's camera target change the screen immediately ("context");
    // booking, check-in and scan-read outcomes wait passively until the user acts ("outcome").
    return scope === "home" || scope === "scan" ? "context" : "outcome";
  },
  pageStates() {
    return COMMON_PAGE_STATES;
  },
  sectionSlots(route) {
    if (route === "book") {
      return [{ slot: "featured-routes", label: "Direct routes" }];
    }
    if (route === "trips") {
      return [{ slot: "trips-list", label: "Flight bookings" }];
    }
    return [];
  },
  pageData(route) {
    if (
      route === "book" ||
      route === "flight-results" ||
      route === "return-results" ||
      route === "passenger-details" ||
      route === "seat-select" ||
      route === "trip-extras"
    ) {
      return {
        capabilities: ["passportVerified", "tier"],
        fields: ["search.passengers", "search.cabin"],
      };
    }
    if (route === "confirm-booking" || route === "checkin-confirm") {
      return {
        capabilities: ["passportVerified", "tier", "flightAlerts"],
        fields: ["search.passengers", "traveler.miles"],
      };
    }
    if (route === "profile") {
      return {
        capabilities: ["passportVerified", "flightAlerts", "tier"],
        fields: ["traveler.miles"],
      };
    }
    return { capabilities: [], fields: [] };
  },
  branches: {
    // C→B Scan: Customer presents mobile boarding pass to airport gate/counter scanner.
    "boarding-pass": {
      label: "Gate & counter scanner (C→B API)",
      branches: [
        {
          id: "gate-scan-boarded",
          label: "Gate scanner validates pass (Boarded)",
          target: "Boarded confirmation",
          icon: "input",
          opensPage: true,
          needs: needsFlight,
          run(studio) {
            const d = studio.data.value as MeridianData;
            const target = resolveActiveBooking(d);
            if (!target) return;
            meridianSession.gateAlert = null;
            const boardedAt = studio.os.clockText.value || "10:04";
            studio.editPreviewData((cur) => {
              const b = (cur as MeridianData).bookings.find((x) => x.id === target.id);
              if (b) {
                b.status = "boarded";
                b.boardedAt = boardedAt;
              }
            });
            meridianSession.lastGateScan = {
              bookingId: target.id,
              flightNumber: target.flightNumber,
              routeLabel: `${target.origin} → ${target.destination}`,
              gate: target.gate,
              seat: target.seat,
              cabin: target.cabin,
              boardedAt,
              bagTag: target.baggageTag?.tagNumber,
            };
            // The push and the toast are Boarded's arrival (arrivals.ts).
            arrive(studio, "boarded-confirmed");
          },
        },
        {
          id: "counter-scan-baggage",
          label: "Counter scans pass (Bag drop confirmed)",
          target: "Tag 0205-91304 linked",
          icon: "input",
          needs: needsFlight,
          run(studio) {
            const d = studio.data.value as MeridianData;
            const target = resolveActiveBooking(d);
            if (!target) return;
            meridianSession.gateAlert = null;
            const droppedAt = studio.os.clockText.value || "09:20";
            studio.editPreviewData((cur) => {
              const b = (cur as MeridianData).bookings.find((x) => x.id === target.id);
              if (b) {
                b.baggageTag = {
                  tagNumber: "0205-91304",
                  weightKg: 19.2,
                  belt: "4",
                  droppedAt,
                };
              }
            });
            studio.showToast(studio.t({ en: "Your bag is checked in. We'll show it at arrival.", fr: "Votre bagage est enregistré. Nous vous l’indiquerons à l’arrivée.", de: "Ihr Gepäck ist aufgegeben. Wir zeigen es Ihnen bei der Ankunft an." }));
          },
        },
        {
          id: "gate-scan-upgrade",
          label: "Gate scanner issues cabin upgrade",
          target: "Business · Seat 2A",
          icon: "input",
          needs: needsFlight,
          run(studio) {
            const d = studio.data.value as MeridianData;
            const target = resolveActiveBooking(d);
            if (!target) return;
            meridianSession.gateAlert = null;
            studio.editPreviewData((cur) => {
              const b = (cur as MeridianData).bookings.find((x) => x.id === target.id);
              if (b) {
                b.cabin = "business";
                b.seat = "2A";
                b.boardingGroup = "Group 1";
                b.upgradedNote = {
                  en: "Meridian Gold cabin upgrade applied · Seat 2A (Business)",
                  fr: "Surclassement Meridian Gold appliqué · Siège 2A (Business)",
                  de: "Meridian Gold Kabinen-Upgrade erfolgt · Sitzplatz 2A (Business)",
                };
              }
            });
            studio.showToast(studio.t({ en: "You've been upgraded to Business. Your new seat is 2A.", fr: "Vous avez été surclassé en Business. Votre nouveau siège est le 2A.", de: "Sie wurden in die Business Class hochgestuft. Ihr neuer Sitzplatz ist 2A." }));
          },
        },
        {
          id: "gate-scan-wrong-gate",
          label: "Gate scanner rejects pass (Wrong gate)",
          target: "Alert · Move to E38",
          icon: "warning",
          needs: needsFlight,
          run(studio) {
            const d = studio.data.value as MeridianData;
            const target = resolveActiveBooking(d);
            if (!target) return;
            const oldGate = target.gate;
            studio.editPreviewData((cur) => {
              const b = (cur as MeridianData).bookings.find((x) => x.id === target.id);
              if (b) {
                b.gate = "E38";
                b.status = "boarding";
              }
            });
            meridianSession.gateAlert = {
              en: `Reader at Gate ${oldGate} declined this pass — ${target.flightNumber} now departs from Gate E38.`,
              fr: `Le lecteur de la porte ${oldGate} a refusé cette carte — le vol ${target.flightNumber} part maintenant de la porte E38.`,
              de: `Das Lesegerät bei Gate ${oldGate} hat diese Bordkarte abgelehnt — ${target.flightNumber} fliegt jetzt ab Gate E38.`,
            };
            studio.showToast(studio.t({ en: "Wrong gate. Your flight leaves from gate E38.", fr: "Mauvaise porte. Votre vol part de la porte E38.", de: "Falsches Gate. Ihr Flug geht ab Gate E38." }));
          },
        },
      ],
    },

    // B→C Scan: Customer aims phone camera at airport kiosk or counter QR code.
    scan: {
      label: "Kiosk & counter QR read (B→C API)",
      branches: [
        {
          id: "b2c-import-booking",
          label: "Scan counter booking QR (Import MR 208)",
          target: "Scan result → Trips",
          icon: "input",
          opensPage: true,
          run(studio) {
            if (!studio.os.isPermissionAllowed("camera")) {
              studio.os.setPermission("camera", "while-using");
            }
            if (scanReadFails(studio)) return;
            meridianSession.scanError = null;
            const scannedAt = studio.os.clockText.value || "09:42";
            const importedId = COUNTER_FLIGHT_ID;
            addCounterFlight(studio);
            meridianSession.selectedBookingId = importedId;
            meridianSession.lastScan = {
              kind: "import-booking",
              title: "Your flight is in Trips",
              subtitle: "We added MR 208 to your account. You can check in from Trips.",
              bookingId: importedId,
              flightNumber: "MR 208",
              routeLabel: "ZRH → CDG",
              referenceCode: "MR9L2V",
              scannedAt,
              details: [
                { label: "Departure", value: "May 22 · 09:20 (Concourse A)" },
                { label: "Seat assigned", value: "9A · Window" },
                { label: "Check-in status", value: "Open now" },
              ],
            };
            arrive(studio, "scan-result");
          },
        },
        {
          id: "b2c-bag-drop-kiosk",
          label: "Scan bag-drop kiosk QR (Link bag tag)",
          target: "Tag 0205-88412",
          icon: "input",
          opensPage: true,
          needs: needsFlight,
          run(studio) {
            if (!studio.os.isPermissionAllowed("camera")) {
              studio.os.setPermission("camera", "while-using");
            }
            if (scanReadFails(studio)) return;
            meridianSession.scanError = null;
            const d = studio.data.value as MeridianData;
            const target = resolveActiveBooking(d);
            if (!target) return;
            const scannedAt = studio.os.clockText.value || "09:38";
            studio.editPreviewData((cur) => {
              const b = (cur as MeridianData).bookings.find((x) => x.id === target.id);
              if (b) {
                b.baggageTag = {
                  tagNumber: "0205-88412",
                  weightKg: 18.4,
                  belt: "4",
                  droppedAt: scannedAt,
                };
              }
            });
            meridianSession.selectedBookingId = target.id;
            meridianSession.lastScan = {
              kind: "bag-drop",
              title: "Your bag is on its way",
              subtitle: "It will travel on your flight. Pick it up at arrivals.",
              bookingId: target.id,
              flightNumber: target.flightNumber,
              routeLabel: `${target.origin} → ${target.destination}`,
              referenceCode: "0205-88412",
              scannedAt,
              details: [
                { label: "Measured weight", value: "18.4 kg" },
                { label: "Drop carousel", value: "Concourse E · Belt 4" },
                { label: "Destination claim", value: target.destination },
              ],
            };
            arrive(studio, "scan-result");
          },
        },
        {
          id: "b2c-lounge-qr",
          label: "Scan lounge desk QR (Alpine Lounge)",
          target: "Lounge entry unlocked",
          icon: "input",
          opensPage: true,
          needs: needsFlight,
          run(studio) {
            if (!studio.os.isPermissionAllowed("camera")) {
              studio.os.setPermission("camera", "while-using");
            }
            if (scanReadFails(studio)) return;
            meridianSession.scanError = null;
            const d = studio.data.value as MeridianData;
            const target = resolveActiveBooking(d);
            if (!target) return;
            const scannedAt = studio.os.clockText.value || "09:15";
            studio.editPreviewData((cur) => {
              const b = (cur as MeridianData).bookings.find((x) => x.id === target.id);
              if (b) {
                b.loungeAccess = {
                  name: { en: "Meridian Alpine Lounge", fr: "Salon Meridian Alpine", de: "Meridian Alpine Lounge" },
                  location: {
                    en: `Concourse ${b.originTerminal} · Level 2`,
                    fr: `Zone ${b.originTerminal} · Niveau 2`,
                    de: `Concourse ${b.originTerminal} · Ebene 2`,
                  },
                  unlockedAt: scannedAt,
                };
              }
            });
            meridianSession.selectedBookingId = target.id;
            meridianSession.lastScan = {
              kind: "lounge-pass",
              title: "Welcome to the lounge",
              subtitle: "Your Meridian Gold membership lets you in, with one guest.",
              bookingId: target.id,
              flightNumber: target.flightNumber,
              routeLabel: `${target.origin} → ${target.destination}`,
              referenceCode: "ALP-E-02",
              scannedAt,
              details: [
                { label: "Lounge", value: "Meridian Alpine Lounge" },
                { label: "Location", value: `Concourse ${target.originTerminal} · Level 2` },
                { label: "Boarding call", value: `${target.boardingTime} · Gate ${target.gate}` },
              ],
            };
            arrive(studio, "scan-result");
          },
        },
      ],
    },

    // Operational airline push events on Flight Detail
    "flight-detail": {
      label: "Airline status push (API)",
      branches: [
        {
          id: "push-gate-change",
          label: "Gate changed (E24 → E38)",
          target: "Live flight update",
          icon: "warning",
          needs: needsFlight,
          run(studio) {
            const d = studio.data.value as MeridianData;
            const target = resolveActiveBooking(d);
            if (!target) return;
            studio.editPreviewData((cur) => {
              const b = (cur as MeridianData).bookings.find((x) => x.id === target.id);
              if (b) b.gate = "E38";
            });
            if (studio.os.isPermissionAllowed("notifications")) {
              studio.os.sendOsNotification(
                studio.t({ en: `Gate change · ${target.flightNumber}`, fr: `Changement de porte · ${target.flightNumber}`, de: `Gate-Wechsel · ${target.flightNumber}` }),
                studio.t({ en: "Departure moved to Gate E38 (Concourse E).", fr: "Le départ se fait désormais porte E38 (zone E).", de: "Der Abflug ist neu ab Gate E38 (Concourse E)." }),
              );
            }
            studio.showToast(studio.t({ en: "Your gate has changed. Go to gate E38.", fr: "Votre porte a changé. Rendez-vous porte E38.", de: "Ihr Gate hat gewechselt. Gehen Sie zu Gate E38." }));
          },
        },
        {
          id: "push-boarding-now",
          label: "Boarding started at gate",
          target: "Status → Boarding",
          icon: "input",
          needs: needsFlight,
          run(studio) {
            const d = studio.data.value as MeridianData;
            const target = resolveActiveBooking(d);
            if (!target) return;
            studio.editPreviewData((cur) => {
              const b = (cur as MeridianData).bookings.find((x) => x.id === target.id);
              if (b) b.status = "boarding";
            });
            // The airline pushes this to the phone as well: the banner drops from the top (owner, 2026-12-09).
            if (studio.os.isPermissionAllowed("notifications")) {
              const group = target.boardingGroup.replace(/^Group\s*/i, "");
              studio.os.sendOsNotification(
                studio.t({ en: `Boarding now · ${target.flightNumber}`, fr: `Embarquement · ${target.flightNumber}`, de: `Boarding · ${target.flightNumber}` }),
                studio.t({
                  en: `Go to gate ${target.gate}. Seat ${target.seat}, ${target.boardingGroup}.`,
                  fr: `Rendez-vous porte ${target.gate}. Siège ${target.seat}, groupe ${group}.`,
                  de: `Gehen Sie zu Gate ${target.gate}. Sitz ${target.seat}, Gruppe ${group}.`,
                }),
              );
            }
            studio.showToast(studio.t({ en: `Boarding has started. Go to gate ${target.gate}.`, fr: `L’embarquement a commencé. Rendez-vous porte ${target.gate}.`, de: `Das Boarding hat begonnen. Gehen Sie zu Gate ${target.gate}.` }));
          },
        },
        {
          id: "push-delay-25m",
          label: "Flight delayed +25 min",
          target: "New departure 11:00",
          icon: "warning",
          needs: needsFlight,
          run(studio) {
            const d = studio.data.value as MeridianData;
            const target = resolveActiveBooking(d);
            if (!target) return;
            studio.editPreviewData((cur) => {
              const b = (cur as MeridianData).bookings.find((x) => x.id === target.id);
              if (b) {
                b.departTime = "11:00";
                b.boardingTime = "10:20";
                b.delayNote = {
                  en: "Delayed 25 min · Inbound aircraft rotation · New boarding 10:20",
                  fr: "Retard de 25 min · Rotation de l’appareil entrant · Nouvel embarquement à 10:20",
                  de: "25 Min. Verspätung · Verspäteter Zubringerflug · Neues Boarding um 10:20",
                };
              }
            });
            studio.showToast(studio.t({ en: "Your flight is 25 minutes late. Boarding is now at 10:20.", fr: "Votre vol a 25 minutes de retard. L’embarquement aura lieu à 10:20.", de: "Ihr Flug hat 25 Minuten Verspätung. Das Boarding beginnt um 10:20." }));
          },
        },
      ],
    },

    // Pending ticket confirmation on Trips
    trips: {
      label: "Airline ticketing confirmation",
      when(studio) {
        const d = studio.data.value as MeridianData;
        return d.bookings.some((b) => b.status === "pending");
      },
      branches: [
        {
          id: "confirm-pending-ticket",
          label: "Airline issues pending ticket",
          target: "Check-in open",
          icon: "input",
          run(studio) {
            const d = studio.data.value as MeridianData;
            const pending = d.bookings.find((b) => b.status === "pending");
            if (!pending) return;
            if (pending.pendingOpId) studio.resolvePending(pending.pendingOpId, true);
            // A round trip waits as two tickets under one reference; both are issued together.
            studio.editPreviewData((cur) => {
              for (const item of (cur as MeridianData).bookings) {
                if (item.status !== "pending" || item.pnr !== pending.pnr) continue;
                const first = item.id === pending.id;
                item.status = first ? "checkin-open" : "confirmed";
                item.gate = first ? "E24" : "B36";
                item.pendingOpId = undefined;
              }
            });
            studio.showToast(studio.t({ en: "Your ticket is confirmed.", fr: "Votre billet est confirmé.", de: "Ihr Ticket ist bestätigt." }));
          },
        },
        {
          id: "cancel-pending-ticket",
          label: "Airline cancels hold",
          target: "Hold released",
          icon: "warning",
          run(studio) {
            const d = studio.data.value as MeridianData;
            const pending = d.bookings.find((b) => b.status === "pending");
            if (!pending) return;
            if (pending.pendingOpId) studio.resolvePending(pending.pendingOpId, false);
            studio.editPreviewData((cur) => {
              const data = cur as MeridianData;
              data.bookings = data.bookings.filter(
                (x) => !(x.status === "pending" && x.pnr === pending.pnr),
              );
            });
            studio.showToast(studio.t({ en: "Booking cancelled. You have not been charged.", fr: "Réservation annulée. Aucun montant n’a été débité.", de: "Buchung storniert. Ihnen wurde nichts belastet." }));
          },
        },
      ],
    },
  },
  // User-tappable airport pickers are State/Presentation previews, not Journey triggers.
  sheetPreviews: {
    book: {
      label: "Booking sheet previews",
      defaultPage(studio) {
        studio.editPreviewData((cur) => {
          (cur as MeridianData).interactions.activeSheet = "none";
        });
      },
      branches: [
        {
          id: "sheet-origin",
          label: "Departure airport picker",
          target: "Bottom sheet",
          icon: "popup",
          run(studio) {
            studio.editPreviewData((cur) => {
              (cur as MeridianData).interactions.activeSheet = "origin";
            });
          },
        },
        {
          id: "sheet-dest",
          label: "Destination airport picker",
          target: "Bottom sheet",
          icon: "popup",
          run(studio) {
            studio.editPreviewData((cur) => {
              (cur as MeridianData).interactions.activeSheet = "destination";
            });
          },
        },
      ],
    },
  },
  // App-wide external events that can arrive on any screen (e.g. airline push tap).
  appTriggers: [
    {
      label: "Airline push (any screen)",
      kind: "app-wide",
      branches: [
        {
          id: "app-push-boarding-open",
          label: "Boarding call push tapped",
          target: "Opens Boarding pass",
          icon: "input",
          opensPage: true,
          triggerKind: "app-wide",
          needs: needsFlight,
          run(studio) {
            const d = studio.data.value as MeridianData;
            const target = resolveActiveBooking(d);
            if (!target) return;
            meridianSession.selectedBookingId = target.id;
            studio.editPreviewData((cur) => {
              const b = (cur as MeridianData).bookings.find((x) => x.id === target.id);
              if (b && b.status !== "boarded") b.status = "boarding";
            });
            studio.os.sendOsNotification(
              studio.t({ en: `Boarding now · ${target.flightNumber}`, fr: `Embarquement · ${target.flightNumber}`, de: `Boarding · ${target.flightNumber}` }),
              studio.t({ en: `Proceed to gate ${target.gate}.`, fr: `Rendez-vous porte ${target.gate}.`, de: `Bitte zu Gate ${target.gate}.` }),
            );
            studio.os.openApp();
            studio.navigate("boarding-pass", true);
          },
        },
      ],
    },
  ],
};

// A real reader does not answer at once. Every scan, whichever side holds the code, is read first
// (the frame locks or the gate beeps), then checked with the airline, and only then moves on.
// Uses platform `studio.waitFor` so leaving the screen, resetting or switching branch cancels
// cleanly with zero zombie navigation, and the Journey console awaits real completion.
const READ_MS = 700;
const CHECK_MS = 1500;
for (const route of ["boarding-pass", "scan"] as const) {
  const entry = meridianScenarios.branches[route];
  const groups = !entry ? [] : Array.isArray(entry) ? entry : [entry];
  for (const group of groups) {
    for (const branch of group.branches) {
      const answer = branch.run;
      branch.run = async (studio: StudioContext) => {
        if (meridianSession.scanPhase !== "idle") return;
        meridianSession.scanError = null;
        meridianSession.gateAlert = null;
        // A code the camera can't read never locks: no "Code found", no airline check, just the
        // message after a moment. An expired one reads, then the airline turns it down.
        if (route === "scan" && studio.conditionIn("scan-read") === "unreadable") {
          if (!(await studio.waitFor(READ_MS))) return;
          await answer(studio);
          return;
        }
        meridianSession.scanPhase = "reading";
        try {
          if (!(await studio.waitFor(READ_MS))) return;
          meridianSession.scanPhase = "checking";
          if (!(await studio.waitFor(CHECK_MS))) return;
          meridianSession.scanPhase = "idle";
          await answer(studio);
        } finally {
          meridianSession.scanPhase = "idle";
        }
      };
    }
  }
}
