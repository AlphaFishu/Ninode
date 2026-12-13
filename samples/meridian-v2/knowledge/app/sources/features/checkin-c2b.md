# Check-in & C→B Boarding Pass Scan (`meridian-checkin-c2b`)

- Code paths: `TripsPage.vue`, `FlightDetailPage.vue`, `CheckinConfirmPage.vue`, `BoardingPassPage.vue`, `BoardedConfirmedPage.vue`.
- Summary: Manage upcoming bookings in Trips, inspect live flight status & progress on Flight Detail (with airline status push triggers in `1 Journey`), complete 1-step check-in, and present the Aztec mobile boarding pass (`boarding-pass`).
- Scan-only C→B progression: `BoardingPassPage.vue` exposes no tap-to-board control; progression to `boarded-confirmed`, live bag-drop linking, cabin upgrade (`Seat 2A`), or wrong-gate rejection (`148A`) fires strictly via `1 Journey` external scanner events.
