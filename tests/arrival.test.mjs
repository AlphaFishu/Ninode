import test from "node:test";
import assert from "node:assert/strict";
import { ref } from "vue";
import { arrivalOf, arrive, replayArrival } from "../src/platform/app/arrival.ts";
import { arrivalSummary } from "../src/studio/scenarios/arrivalSummary.ts";

function fakeStudio() {
  const fired = [];
  const route = ref("gate");
  const runRevision = ref(0);
  const data = ref({ seat: "6A" });
  const studio = {
    route,
    runRevision,
    data,
    pack: {
      featureRoutes: [],
      domains: [
        {
          routes: [
            { id: "gate" },
            {
              id: "boarded",
              arrival: (s) => ({
                notification: { title: "Boarded", body: `Seat ${s.data.value.seat}` },
                toast: { title: "Welcome aboard" },
              }),
            },
            { id: "empty", arrival: () => ({}) },
          ],
        },
      ],
    },
    navigate(to) {
      route.value = to;
      return to;
    },
    refreshPage() {
      runRevision.value += 1;
    },
    showToast: (title, tone) => fired.push(["toast", title, tone]),
    os: { sendOsNotification: (title, body) => (fired.push(["push", title, body]), true) },
  };
  return { studio, fired };
}

test("an arrival is declared once on the route; the real flow and the replay fire the same", () => {
  const { studio, fired } = fakeStudio();
  assert.equal(arrivalOf(studio, "gate"), null);
  assert.equal(arrivalOf(studio, "empty"), null, "an arrival that fires nothing counts as none");

  arrive(studio, "boarded");
  assert.equal(studio.route.value, "boarded");
  assert.deepEqual(fired, [
    ["push", "Boarded", "Seat 6A"],
    ["toast", "Welcome aboard", undefined],
  ]);

  // Replay: the page remounts in place, nothing moves, the data is untouched, the same fires again.
  const before = JSON.stringify(studio.data.value);
  replayArrival(studio);
  replayArrival(studio);
  assert.equal(studio.route.value, "boarded");
  assert.equal(studio.runRevision.value, 2);
  assert.equal(JSON.stringify(studio.data.value), before);
  assert.equal(fired.length, 6);
  assert.deepEqual(fired.slice(4), fired.slice(0, 2));
});

test("Play Animation Again says what plays, and why a push will not show", () => {
  const both = { notification: { title: "a", body: "b" }, toast: { title: "c" } };
  const ok = { notificationsAllowed: true, doNotDisturb: false };
  assert.deepEqual(arrivalSummary(both, ok), { plays: "Push notification, toast", note: null });
  assert.deepEqual(arrivalSummary({ toast: { title: "c" } }, ok), { plays: "Toast", note: null });
  assert.equal(
    arrivalSummary(both, { notificationsAllowed: false, doNotDisturb: false }).note,
    "Notifications are off on this phone, so the push will not show; the toast still plays",
  );
  assert.equal(
    arrivalSummary({ notification: both.notification }, { notificationsAllowed: true, doNotDisturb: true }).note,
    "Do Not Disturb is on, so the push will not show",
  );
  // A toast-only arrival never mentions the push.
  assert.equal(arrivalSummary({ toast: { title: "c" } }, { notificationsAllowed: false, doNotDisturb: true }).note, null);
});
