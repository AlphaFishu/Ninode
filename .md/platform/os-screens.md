# The OS screens

What each OS screen shows and what its controls do, per platform. Code: the screens in `os/`; the
state behind them is in [os-system.md](os-system.md). `device/DevicePreview.vue` draws one surface
at a time (`OsHomeScreen`, `OsSettingsScreen`, `OsTaskSwitcher`), with the status bar, home bar,
permission dialog and banner over all of them and the keyboard over the app and Settings only.

## The status bar

`OsStatusBar.vue`. Left: the clock (`clockText`), plus a moon (iOS) or Do Not Disturb icon (Android)
when `doNotDisturb` is on. Middle: a Dynamic Island (iOS) or a punch hole (Android). Right: an
airplane icon in airplane mode, else cellular and wifi icons for whichever is on (Android adds
"5G"), then the battery, filled by `batteryPercent` and red at 20% or less. Android prints the percent.
On iOS, in Settings reached from the app (`returnedFromApp`), the clock becomes a pill with the
product's name that calls `openApp()`. A green camera dot shows while `cameraInUse` and the app is
in front: in the island on iOS, at the right end on Android.

## Home screen and the app's icon

Two tiles work on both: Settings (`openOsSettings('root')`) and the app (`openApp()`). The app shows
a badge while notifications are allowed: "1" on iOS, a dot on Android. iOS (`OsHomeIos.vue`) adds
Wallet, a Search pill and a dock of Phone, Browser, Messages and Music, all drawings that do nothing.
Android (`OsHomeAndroid.vue`) shows the date (`dateText`) above the two tiles.

A product gives its icon through `appIcon` on its pack (`app/types.ts`): `{ image, androidImage?,
label? }`. `image` is a square full-bleed picture; the phone rounds it. Android uses `androidImage`
when set, else `image`. `label` goes under the icon, else the pack's `name`. Without `appIcon` the
tile shows the first letter of `name`. Example: `samples/farnest/app/pack.ts`. The switcher (24 px)
and the banner (34 px) show the same picture through `OsAppIcon.vue`, in the iOS outline or the
Android circle, and the letter when there is no `appIcon`.

## Leaving and returning: the home bar

`OsHomeBar.vue` is the pill at the bottom of every surface; on the iOS home screen it is invisible
but still works (`device-preview.css`). Distances are phone pixels (divided by `phoneScale`).

| Gesture | Result |
| --- | --- |
| Drag up 120 px or more, release | `goHome()`; the home screen peeks behind the card while dragging |
| Swipe sideways 56 px or more, under 28 px up | `quickSwitchApp()` (app and Settings) |
| Enter or Space on the focused pill | `goHome()` |

No gesture opens the switcher; the workbench does (`studio/os/OsDeviceControls.vue`, `openSwitcher()`).

## Settings, screen by screen

A row pushes a route (`pushSettingsRoute`); back pops it (`popSettingsRoute`). iOS labels back with
the parent's name; Android shows an arrow and the page title. The root search field filters nothing.
A route a system does not draw lands on the nearest page it does (`drawnSettingsRoute` in `os.ts`),
whether opened, pushed or left showing when the system is switched; the table names where.

| Route | iOS (`OsSettingsIos.vue`) | Android (`OsSettingsAndroid.vue`) |
| --- | --- | --- |
| `root` | Airplane Mode, Bluetooth, Focus · Do Not Disturb switches; Wi-Fi, Cellular, Notifications, Privacy & Security, Apps rows | Network & internet, Apps, Notifications, Location rows with live summaries |
| `network` | lands on `wifi` | Wi-Fi, Mobile data, Airplane mode switches |
| `wifi` / `cellular` | one switch each; Wi-Fi lists "Studio-5G" | lands on `network` |
| `notifications` | the app's row ("Banners, Badges" or "Off") | Do Not Disturb switch; the app's row |
| `privacy` | Location Services row; Camera row (to `app-detail`) | lands on `root` |
| `location-services` | Location Services switch; the app's row while on | "Use location" switch; the app's row |
| `apps` | the app's row | the app's row, "Just now" |
| `app-detail` | Location row, Camera switch, Notifications row | Open (`openApp()`), Force stop (`killApp("app")`, `runFromStart()`), Notifications, Permissions |
| `app-permissions` | same screen as `app-detail` | Allowed and Not allowed lists |
| `app-location` | Never, Ask Next Time Or When I Share, While Using the App; Precise Location | Allow only while using the app, Ask every time, Don't allow; precise switch |
| `app-camera` | lands on `app-detail` (its Camera switch) | the same three choices |
| `app-notifications` | Allow Notifications switch | "All <app> notifications" switch |
| `focus` | lands on `root` (its Focus · Do Not Disturb switch) | lands on `notifications` (its Do Not Disturb switch) |

Network, Bluetooth, Do Not Disturb, Location Services and precise switches call `setEnvironment`.
Camera and notification switches call `setPermission` with `granted` or `permanently-denied`; the
three choices write while-using (`granted` for camera), `once` or `permanently-denied`. Value
labels come from `iosLocationLabel` and `androidPermissionShort` in `osMeta.ts`.

## The app switcher and the banner

`OsTaskSwitcher.vue` shows a card per `runningApps` entry: the app (name and `routeTitle`) or
Settings. Tap opens it; Settings opens on its last route. Dragging a card up 78 px calls `killApp`,
then `runFromStart()` for the app. Tapping the empty area calls `goHome()`. Android has "Clear all"
(`killAllApps()`, `runFromStart()`); iOS reads "Swipe card up to close". Empty: "No recent apps".

The banner (`OsNotificationBanner.vue`) shows `activeBanner`: the app's icon (or letter), title,
"now" and body. Tapping it dismisses it and calls `openApp()`; swiping it up 24 px calls `dismissBanner()`.

## The permission dialog

`OsPermissionDialog.vue` draws `activePrompt`. A `reason` replaces the iOS body text, which
otherwise says nothing about any one product ("This lets you take photos and scan codes in App.",
"This lets App show what is near you."); Android shows no body text. First and second prompts use the same wording.

| Kind | iOS title; buttons | Android title; buttons |
| --- | --- | --- |
| Notifications | "“App” Would Like to Send You Notifications"; Don't Allow, Allow | "Allow App to send you notifications?"; Allow, Don't allow |
| Camera | "“App” Would Like to Access the Camera"; Don't Allow, Allow | "Allow App to take pictures and record video?"; While using the app, Only this time, Don't allow |
| Location | "Allow “App” to use your location?"; map with a Precise chip; Allow Once, Allow While Using App, Don't Allow | "Allow App to access this device's location?"; Precise / Approximate; the camera's three buttons |

Allow writes `granted`, Allow Once and Only this time `once`, the while-using buttons `while-using`,
Don't allow `deny` (`resolvePrompt`). The precise controls set `preciseLocation`.

## The keyboard's layouts

`OsKeyboard.vue` follows `keyboard.type` and `keyboard.enterKeyHint`. No previous / next / Done bar.

- **iOS letters** (`default`, `email`): up to three QuickType suggestions, QWERTY, shift, 123/ABC,
  space, return; email adds @ and . by the space. Return is a symbol per hint; send, go, search and
  done are blue and do nothing while the field is empty. No hide key.
- **iOS numbers** (`number`, `decimal`): a 3x4 pad; `decimal` adds a dot. No return key.
- **Android letters:** QWERTY, shift, ?123/ABC, comma (@ for email), an "English" space bar, dot,
  a round action key, and a strip below that hides the keyboard.
- **Android numbers:** a 4-column pad with minus, space, backspace, comma, dot and the action key,
  which has its own icon for next, search, send and return, and a check for done and go.

## Recheck only when

A Settings route, the dialog's wording or buttons, a home-bar gesture or distance, a keyboard
layout, or the `appIcon` field changes.
