# Feedback: loading, toast, and what leaves by itself

How the phone tells a person that something is happening, has happened, or is about to go away.
Recorded 2026-12-10 from what was learned building Meridian's Scan and its airline triggers.
Live specimens: Design System tab → **OS** → Loading, Toast, Countdown.

## Real behaviour

- A wait is said in words where the eye already is. A spinner alone says nothing.
- A result is said once, briefly, and gets out of the way by itself.
- Anything that leaves by itself shows how long it has left.

## The platform does

- **Loading, three kinds.**
  - *Full screen* (`studio.beginFullscreenLoading()`, the design system's `FullscreenLoading`): an
    action that must finish before anything else, such as paying.
  - *Skeleton* (the page state `loading`, the design system's `Skeleton`): a page or section
    whose content is on its way, drawn as the shape of what will arrive.
  - *Said in steps*, in place: found, then checking, then the answer. Meridian's Scan says
    "Code found" for 0.7 s, then "Checking with Meridian…" for 1.5 s in the middle of the camera
    view, then the result. While it checks, the screen offers nothing to tap that would move on.
- **Toast** (`studio.showToast(title, tone?)`, the design system's `Toast`): one message above the
  bottom bar. `tone: "error"` is for an action the person just pressed that failed (Pay, Check in):
  the design system draws it with a warning mark and the error colour. The Platform shows it for `TOAST_MS` (4.0 s, `src/platform/engine/usePrototypeStudio.ts`),
  hands that same duration to the design system, and removes it. A new toast replaces the one
  showing. `studio.dismissToast()` is its close button.
- **Countdown, then gone.** The design system's toast draws a bar that drains over the duration
  it was handed; when the bar is empty the Platform fades the toast away. A notification banner
  stays `BANNER_MS` (4.2 s, `src/platform/os/os.ts`) and lifts away.
- **Notification banner** (`studio.os.sendOsNotification(title, body)`): drops from the top over
  whatever is showing, only when notifications are allowed and Do Not Disturb is off.

## A design system does

- Draws `FullscreenLoading`, `Skeleton` and `Toast` in its own look, from the props it is handed.
- Draws the time running out from the `duration` it receives. It never sets its own time.

## A page does

- Calls the Platform; it never draws its own spinner overlay, toast or timer.
- Says each step in words, and keeps every step on screen long enough to read. A step that would
  flash by is skipped.
- On failure leaves everything as it was and says why where the eye is: an action pressed at the
  bottom of a long page (Pay) fails as an error toast, never as a message up or down the page the
  person may not scroll to (owner, 2026-12-12). A failure tied to one field stays at that field.

## Never

- A toast for a choice, or for an error that asks a question (keep or cancel?): that is a sheet.
  An error that says what failed and leaves the next step on the page (pay another way, try again)
  is an error toast.
- A countdown on anything that needs a decision. If the person must answer, it waits.
- A toast that looks like a button, or two toasts at once.
- The same news twice in one form: what happened elsewhere gets a banner and its own place in the
  app; what the person just did gets a toast.
- A page-made duration that differs from the Platform's.
