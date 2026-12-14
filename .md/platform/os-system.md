# The OS around the app

The phone runs an operating system, not only the app: a home screen, Settings, an app switcher,
permissions, notifications, connectivity, a keyboard, a clock. Code: `os/os.ts` (state and rules,
one controller per product, reached as `studio.os`), `os/osMeta.ts`, the OS screens in `os/`, and
`device/DevicePreview.vue`, which draws whichever surface is in front.

## Why it exists

A design file draws app screens. What a real phone does around them (asks for the camera, lets the
user refuse, lets them leave to Settings and come back, loses signal, shows a banner) is where real
apps break and where a test needs to go. The OS layer makes those states reachable without real
hardware: nothing here asks the computer for a camera, location or notifications (`AGENTS.md`).

## Surfaces and the app's life

- One surface is in front: `surface` is `app`, `home`, `settings` or `switcher`. `goHome()`,
  `openApp()`, `openOsSettings(target?)`, `openSwitcher()` move between them; `quickSwitchApp()`
  flips between the app and Settings when both run. `runningApps` lists what is running, most
  recent first. Leaving the app closes the keyboard and cancels an open permission prompt
  **without** counting it as a refusal.
- Settings is a real stack (`settingsStack`, `settingsRoute`, `pushSettingsRoute`,
  `popSettingsRoute`). Its routes name network, wifi, cellular, focus, notifications, privacy,
  location services, apps, the app's detail and its permissions; each system draws the pages it
  really has, and a route it lacks lands on its nearest page (`drawnSettingsRoute`, also when the
  system is switched).
  `openOsSettings("app-permissions")` lands on the app's own page, the way a "Open Settings" link
  in an app does; `returnedFromApp` remembers that it came from the app.
- **Killing the app** (`killApp("app")`, `killAllApps()`): the app's process number
  (`appProcessRevision`) goes up, and the phone remounts the app from scratch because that number is
  part of every screen's key. It cancels active prompts without counting a refusal, dismisses any
  banner, closes the keyboard, clears `cameraInUse`, resets any `"once"` permission back to
  never-asked, and invokes `onAppKilled` so the engine clears transient UI, navigation checkpoints,
  and `pack.sessionState` and resets the router to `startRoute` (matching iOS App Switcher and
  Android Recents cold launches; see [cross-feature-invariants.md](cross-feature-invariants.md)).
- `dismissTransient()` clears transient OS overlays (active banner, open permission prompt without
  denying, software keyboard, and `cameraInUse`) whenever the workbench switches branch or resets.
- `setPlatform("ios" | "android")` swaps the whole OS: transitions, Settings layout, keyboard
  height, permission rules. The app's data is untouched.

## Permissions

Three kinds: `notifications`, `camera`, `location`. A fresh test phone starts **allowed**
(notifications and camera granted, location while-using), so a flow works with no setup; denying is
something a designer chooses to test.

- A page asks with `requestPermission(kind, { reason })` and awaits the answer. If the permission
  can still be asked, the OS dialog shows (`activePrompt`, drawn by `OsPermissionDialog.vue`) and
  `resolvePrompt(choice)` answers it: `granted`, `while-using`, `once` or `deny`.
- The dialog's look is measured from the real systems (2026-12-11), not drawn from memory. iOS 26.3
  simulator: a 320pt glass card, 34pt corners, title and message left-aligned, three grey 48pt
  capsules. Android 16 emulator: a 358dp card, icon, title with the app name bold, Precise and
  Approximate as two round maps (the chosen one ringed), 56dp tonal buttons grouped 12/4 corners, in
  the studio's green Android tint. The iOS simulator shows no map in the location alert; the studio
  keeps a flat Apple-Maps-style map with the Precise switch until a real iPhone settles it.
- Statuses: `not-determined`, `denied-once`, `permanently-denied`, `once`, `while-using`, `granted`.
- **The two systems differ, as in life.** iOS: one refusal blocks it for good; the app can only
  send the user to Settings. Android: the first refusal is `denied-once` and the app may explain
  and ask once more (`shouldShowRationale`); the second refusal blocks it.
- `getPermissionState(kind)` gives the whole picture a page needs (`isAllowed`, `canAskAgain`,
  `isBlocked`, `shouldShowRationale`, `isNeverAsked`, `denialCount`, `masterSwitchOff`);
  `checkPermission` and `isPermissionAllowed` are the short forms.
- Location has a master switch: with Location Services off (`environment.locationServices`), the
  app's own location permission reads as blocked whatever it was.
- The workbench and triggers set states directly: `setPermission`, `revokePermission`,
  `revokeAllPermissions`, `resetPermission`, `resetPermissions`. `denialCounts` and `permissions`
  hold the raw values.
- `cameraInUse` / `setCameraInUse` light the camera indicator in the status bar while a page uses
  the camera.

## Appearance: light and dark

- The phone's setting is `environment.appearance` (`"light"` or `"dark"`), set in the studio's
  Settings › Device & OS (`OsDeviceControls.vue`) and kept with the rest of the environment.
- An app's own setting is `appAppearance` (`"system"`, `"light"` or `"dark"`), set by the app's
  settings screen with `setAppAppearance(choice)` and kept per app, as a real app keeps it (owner,
  2026-12-11: "normally app has way to turn in within app").
- What the app shows is `appearance`: its own setting, else the phone's. It is always `"light"`
  when the design system has no `dark` colours (`hasDarkAppearance` false), so a settings screen
  can hide the choice.
- The status bar re-reads what is under it when `appearance` changes; the home bar is light over a
  dark app. The OS's own screens (home, Settings, keyboard) stay light.

## Connectivity and the rest of the environment

- `environment`: appearance (above), airplane mode, wifi, cellular, bluetooth, do not disturb, location services,
  precise location, battery percent. Change it with `setEnvironment(patch)`, restore with
  `resetEnvironment()`.
- **Offline is derived, never set:** `isOffline` is true in airplane mode or when both wifi and
  cellular are off. Turning airplane mode on turns both off; turning it off with both still off
  turns both on. A page reads `studio.os.isOffline`; it never keeps its own offline flag. While
  `isOffline` is true, network `runOperation` calls block cleanly with `{ outcome: "offline", status: "blocked", reason: "You are offline…" }`
  unless the operation sets `offlineOk: true`.
- `clockText` and `dateText` are the status bar's time, refreshed every 10 seconds.

## Notifications

`sendOsNotification(title, body)` shows the OS banner (`activeBanner`, `OsNotificationBanner.vue`)
for about 4 seconds and returns whether it was shown: it is **not** shown when notifications are
not allowed or Do Not Disturb is on. `dismissBanner()` closes it. A push the user would get while
outside the app is this, not a toast.

On iOS the banner is Liquid Glass: the page shows through it, blurred, with a bright rim. It
takes its tone from what is under it, using the same signal that turns the status bar's text
white (`routeChrome.light`, or the home screen and app switcher): dark glass with white text
there, light glass with dark text elsewhere. Over a white page it reads white, as on a phone.
Android's banner is a solid Material card.

The iOS banner's size is measured from a real one (iOS 26.3 simulator, iPhone 17), not guessed:
10pt from each screen edge, 4pt under the top safe area, corners 24pt, a 38pt app icon, title
and message both 16pt on 19pt lines (title semibold), "now" at the right of the title. The
message wraps up to four lines, so the banner is 64pt tall with one line of message and 83pt
with two. Change these only against a new measurement.

It moves as on a phone (owner, 2026-12-11): pushed in from above the screen's top edge and pushed
back out the same way, never just gone. iPhone: in about 0.46 s on a spring that overshoots about
4pt and settles; out in about 0.32 s, speeding up. The same exit plays when its time is up, when it
is swiped up (from where the finger let go, the rest of the trip only) and when a tap opens the
app. A new banner while one shows: the old one leaves, then the new one arrives (never both).
Android's heads-up takes the same path with plainer curves (0.3 s in, 0.25 s out). With reduced
motion it fades in place instead. The motion is the banner's own (Web Animations in
`OsNotificationBanner.vue`), so the catalogue specimen moves the same.

## Keyboard

`keyboard` holds whether it is up, its type (`default`, `number`, `decimal`, `email`, `phone`), the
return key (`return`, `done`, `next`, `search`, `send`, `go`; `return` when the field names none),
whether the field starts sentences with a capital (`autoCapitalize`: Shift on while it is empty or
after ". "), whether it has several lines (`multiline`) and its height. `openKeyboard`,
`closeKeyboard`, `setKeyboardMeasuredHeight` and `setHardwareKeyboard` are driven by the phone
(`device/usePhoneKeyboard.ts`) when a field is focused; a page never calls them. With a hardware
keyboard connected, no keyboard shows. What a page must do: [../os-patterns/keyboard.md](../os-patterns/keyboard.md).

A sheet with a field typed into owns the keyboard (`app/AppSheet.vue`). `pushKeyboard(px, ease?)`
moves the keyboard down by `px` (`sheetPush`): pulled down, the sheet carries it in step; let go,
both ride back up with the field still active; closed (outside tap, X, long pull), the keyboard
leaves on the sheet's own curve. Presses on a sheet or its dim area (`data-keyboard-own`) never
drop the keyboard early, and while a sheet leaves it ignores the room the keyboard gives back.

## What is remembered

The OS choice, permissions, refusal counts, environment and the hardware-keyboard switch are kept
per product in browser storage (`<product>:os`), so a refresh keeps them. The surface in front is
not: a refresh comes back in the app. `dispose()` stops the clock and any banner when a product is
swapped.

## Seen, not only read

The Design System tab's **OS** record (`os/catalog/`: `OsPartsGallery.vue` for the parts,
`OsBehavioursGallery.vue` for the behaviours) mounts the real things as specimens, dressed by the
open design system.

Every part and behaviour is shown twice, **iOS on the left and Android on the right** (owner,
2026-12-11). `OsSpecimen.vue` mounts the real part in a phone of one platform: the phone in Build
when it is that platform, else the platform's default (`specimenDevice.ts`), both at one scale so
their real sizes compare. It gives the part its own sample state (a keyboard, a permission prompt, a
banner, a sheet) and turns every action into nothing, so a specimen never changes the phone in
Build. Whatever moves in and out (banner, keyboard, toast, sheet, the back swipe) also has a row
that plays it by itself, over and over.

Specimens are pictures that take no presses, except the keyboard's Letters and Numbers rows
(`interactive`): there `OsTypingField.vue` puts a field above the keyboard to try by hand (owner,
2026-12-11). A key press shows as on the phone, here and in Build: the iOS letter pop-up, and on
Android the key emptying under a white round pop-up (measured on the Android 16 emulator), held at
least 110 ms so a mouse click is seen. The location maps in the permission dialog are pictures
made in the owner's Gemini, in `src/platform/os/assets/`.

## Recheck only when

A surface, a permission kind or status, an environment switch, or what the OS keeps across a
refresh changes.
