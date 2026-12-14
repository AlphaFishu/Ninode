# OS patterns

Platform rule for every product, design system and project screen. Read the shard for the
pattern you are building, before you build it.

## Why this exists

A team's design file draws screens; it almost never says how the keyboard pushes content, where a
bar sits above the home indicator, or how a sheet snaps. Agents fill that gap by guessing, and
the guess looks wrong on a real phone. So the platform owns OS behaviour and every design system
gets it for free. A design system styles these patterns; it never changes their structure
(owner rule, 2026-12-06: the source wins on looks, OS behaviour wins over both; see
[../workbench/design-contract.md](../workbench/design-contract.md)).

## Shards

- [screen.md](screen.md): status bar, safe areas, a page fills the screen, no seams.
- [navigation.md](navigation.md): top bar, push and back, tab bar, page titles.
- [bottom-bar.md](bottom-bar.md): composer, reserve bar, primary action pinned at the bottom.
- [keyboard.md](keyboard.md): iOS and Android keyboards, return key, what taps do.
- [chat.md](chat.md): a chat thread with a composer.
- [sheet.md](sheet.md): half sheets and full sheets.
- [in-app-browser.md](in-app-browser.md): a web page opened inside the app.
- [feedback.md](feedback.md): loading (full screen, skeleton, said in steps), toast, and the
  countdown on what leaves by itself.

## Platform sizes, measured

Basic sizes come from the real platform, never a guess (owner, 2026-12-10: Ninode is a platform
benchmark). iOS: measured on the iOS 26.3 simulator (iPhone 17) with Apple's own controls, 2026-12-10/11.
Android: measured on the Android 16 emulator (Pixel 9 profile, Gboard, gesture navigation), with
Material 3 figures where Google's own apps differ. Values in pt / dp.

| Part | iOS 26 | Android | Platform owns it as |
| --- | --- | --- | --- |
| Top bar (pushed screen) | 54; buttons 44, 16 from edge | 64 (Material 3; Settings' older bar 56); back button centred 28 from edge | `--app-nav-height`, `--app-nav-button`, `--app-nav-inset` |
| Large title bar | 106 under the status bar | — | page's own heading |
| Tab bar | 49 + 34 home strip (system floating pill: 62 tall, 16 up, 19 in) | 64 + 24 gesture inset (measured) | `--app-tab-bar-height`, `DeviceDef.safeBottom` |
| Bottom safe area | 34 (SE 0) | 24 | `DeviceDef.safeBottom` |
| Phone body past the screen | 12 (SE 28 / 110) | Pixel 10 / 9: 22; 10 Pro, Pro XL: 20 (Google's body and display sizes); Galaxy 12 | `DeviceDef.body` |
| Screen corners, camera hole | per phone | Pixel 10: 50, hole 32 at 33; 10 Pro 52, 32.7 at 34; 10 Pro XL 51, 31.3 at 33.2 (Google's emulator overlays) | `DeviceDef.radius`, `OsStatusBar` |
| Side buttons | Apple's dimensional drawings, per iPhone (SE mute switch; 16 family Camera Control) | Pixel: power above volume, from Google Store side photos; Galaxy: volume above side key, from Samsung photos | `DeviceDef.buttons` |
| Half sheet | floats 8 from sides and bottom; grabber 36 × 5, 5 from top | edge-attached; handle 32 × 4 in 48 band | `AppSheet` |
| Keyboard (letters) | 335: suggestions to first row 51, keys 43 every 54, foot 78 | 337: toolbar to first row 53, keys 47 every 59, foot 60 with the gesture strip | `OsKeyboard` |
| List row, one line | 52 (inset grouped) | 56 (M3 list item) | design system, min `size.touch` |
| Buttons | small 28, regular 34, large ~50 | 40 (M3 default) | design system |
| Text field (rounded) | 33 | 56 (M3 filled) | design system |

## Seen, not only read

The Design System tab has an **OS** record first in its list (`src/platform/os/catalog/`): every
OS part and behaviour with the real part mounted as a specimen, dressed by the open app's design
system. An app's own design system records only how it dresses these. Add a new OS part or
behaviour there and in a shard here, never in one app's design system.

## Drawn by the OS, never by a design system

Status bar, home indicator, keyboard, permission alerts, notification banners, system share
sheet. They live in `src/platform/os/` and follow the chosen platform (iOS 26/27 or Android 15).

## Every shard answers

**Real behaviour** (iOS / Android) → **The platform does** → **A screen does** → **Never** →
**Not built yet** (what to do until it is). Facts carry their source or are marked as observed.

> **Core architecture.** This note describes how the platform works for every app, not one app or
> sample. Change it only when the owner re-architects it, and then update its rules and their
> reasons in the same change, so the next agent reads why, not only what.

## Recheck only when

A new iOS or Android major version changes a pattern, or the platform builds a "Not built yet" item.
