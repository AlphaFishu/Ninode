# Trips, Host Messages & Notifications

## Local decisions

- **Trips (`TripsPage.vue`):** Serif `title-1` header, upcoming confirmed/pending reservation cards with confirmation codes and quick host messaging, plus past stays list.
- **Messages (`MessagesPage.vue`, `MessageThreadPage.vue`):** Root inbox with filter chips opening a pushed bottom-anchored chat thread (`message-thread`) with a platform-pinned `AppBottomBar` composer and mock OS software keyboard.
- **Profile & Notifications (`ProfilePage.vue`, `NotificationsPage.vue`):** Account overview, `Host with Farnest` promo card, settings sheets, and an in-app Notifications inbox (`notifications`) plus optional OS push-notification permission binding. No location permission is requested.
