# B→C Kiosk & Counter QR Camera Scanner (`meridian-scanner-b2c`)

- Code paths: `ScanPage.vue`, `ScanResultPage.vue`, `ProfilePage.vue`.
- Summary: Requests real OS Camera permission via `studio.os.requestPermission("camera")`, renders a live non-interactive viewfinder, and advances strictly via `1 Journey` external QR decode events (`Scan counter booking QR`, `Scan bag-drop kiosk QR`, or `Scan lounge desk QR`). Two condition sets: what the camera sees, and how the read goes (reads, kiosk code expired, can't be read); with an error picked, every scan stays on the camera with its message (owner, 2026-12-10).
- Key states & edge cases: Handles never-asked, Android rationale, permanently-denied OS Settings deep-link, inline expired or unreadable QR alert without leaving viewfinder, and verified `scan-result` API receipts linking directly into `flight-detail`.
