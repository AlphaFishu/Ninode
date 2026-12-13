# Flight Booking (`meridian-booking`)

- Code paths: `BookPage.vue`, `FlightResultsPage.vue`, `SeatSelectPage.vue`, `ConfirmBookingPage.vue`, `BookingConfirmedPage.vue`.
- Summary: Search direct routes, switch cabin classes (`economy`, `premium`, `business`), pick a seat on the cabin map, review fare + taxes, and issue an e-ticket via `studio.runOperation({ scope: "booking" })`.
- Key states & edge cases: Supports instant ticket issue (happy path), queued airline hold (pending, resolvable on Trips), fare sold out / card declined, ticketing timeout, and offline guard.
