import assert from "node:assert/strict";
import test from "node:test";
import { addDays, dayIndex, fareOptions, flightsOn, lowestFareOn, weekday } from "../samples/meridian-v2/app/data/schedule.ts";
import { cabinPlan, emptyTrip, fitPassengers, isLegroomRow, seatCount, seatFee, seatPosition, tripPrice } from "../samples/meridian-v2/app/data/trip.ts";

const traveler = { name: "Koi Fishé", memberId: "MR-1", tier: "Meridian Silver", miles: 0, passportVerified: true, passportExpiry: "2031-08", seatPreference: "Window", flightAlerts: false };

test("the timetable keeps the flights existing bookings refer to, on real days", () => {
  assert.equal(weekday("May 18"), "Mon");
  assert.equal(addDays("May 28", 7), "Jun 04");
  assert.equal(dayIndex("Today · May 18"), dayIndex("May 18"));
  const out = flightsOn("ZRH", "LHR", "May 18");
  assert.ok(out.length >= 6);
  assert.deepEqual(out.find((f) => f.flightNumber === "MR 412")?.departTime, "10:35");
  assert.equal(out.find((f) => f.flightNumber === "MR 412")?.arriveTime, "11:25");
  assert.equal(flightsOn("LHR", "ZRH", "May 25").find((f) => f.flightNumber === "MR 413")?.departTime, "14:15");
  assert.deepEqual(flightsOn("ZRH", "LHR", "May 18"), out, "the same question gets the same answer");
  assert.equal(lowestFareOn("ZRH", "LHR", "May 18", "economy"), Math.min(...out.map((f) => f.fares.economy)));
});

test("the price of a trip is the sum of its lines", () => {
  const trip = emptyTrip();
  const [flight] = flightsOn("ZRH", "LHR", "May 18");
  const [light, classic] = fareOptions(flight, "economy");
  trip.outbound = { flight, fare: light, cabin: "economy" };
  trip.ret = { flight: flightsOn("LHR", "ZRH", "May 25")[0], fare: classic, cabin: "economy" };
  trip.ret.fare = fareOptions(trip.ret.flight, "economy")[1];
  fitPassengers(trip, traveler, 2);
  assert.equal(trip.passengers.length, 2);
  // Light pays for a standard seat, Classic does not; exit rows cost more on both.
  assert.equal(seatFee(trip.outbound, "14A"), 12);
  assert.equal(seatFee(trip.ret, "14A"), 0);
  assert.equal(seatFee(trip.ret, "12A"), 45);
  trip.seats.outbound = ["14A", ""];
  trip.extraBags = 1;
  trip.insurance = "travel";
  const { lines, total } = tripPrice(trip, traveler);
  assert.equal(total, lines.reduce((sum, l) => sum + l.amount, 0));
  const amount = (id) => lines.find((l) => l.id === id)?.amount;
  assert.equal(amount("fare-outbound"), light.price * 2);
  assert.equal(amount("seats"), 12);
  assert.equal(amount("bags"), 90);
  assert.equal(amount("insurance"), 38);
});

test("each aircraft has its own cabin, as long and as wide as the real one", () => {
  const seats = (name) => seatCount(cabinPlan(name));
  assert.deepEqual(
    ["Airbus A220-100", "Airbus A220-300", "Airbus A320neo", "Airbus A330-900", "Airbus A350-900"].map(seats),
    [123, 142, 174, 273, 313],
  );
  const a220 = cabinPlan("Airbus A220-300");
  assert.equal(seatPosition(a220, "14A"), "Window");
  assert.equal(seatPosition(a220, "14C"), "Aisle", "two seats on the left: the second is on the aisle");
  assert.equal(seatPosition(a220, "14E"), "Middle");
  const a350 = cabinPlan("Airbus A350-900");
  assert.equal(seatPosition(a350, "30E"), "Middle");
  assert.equal(seatPosition(a350, "30D"), "Aisle");
  assert.equal(seatPosition(a350, "30K"), "Window");
  assert.equal(seatPosition(a350, "2A"), "Window");
  assert.ok(isLegroomRow(a350, 24) && !isLegroomRow(a350, 8), "legroom is sold in Economy only");
});
