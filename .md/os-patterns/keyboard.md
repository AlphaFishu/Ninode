# Keyboard

## Real behaviour

**iOS 26/27** (iOS 27 makes it every app's keyboard). Sources: 9to5mac and MacObserver on iOS 27;
measurements in public keyboard projects (OpenWhispr #2726, Hex #938, Dictus #1025), read
2026-12-06.

- Docked Liquid Glass platter with rounded top corners. One colour for every key: Shift, 123,
  Delete and Return are no longer darker (iOS 27). Space bar is blank.
- Return key is a symbol, not a word: Send ↑, Go →, Search magnifier, Done ✓ are blue and greyed
  out (inert) while the field is empty; Next › and Return ↵ stay plain.
- Native app fields show the QuickType row (three suggestions) above the keys. The chevrons +
  Done bar is Safari's web-form bar: only web content gets it.
- Emoji key bottom-left and dictation bottom-right, under the keys. Key press shows a plain
  rounded-rectangle callout (iOS 27).
- Exact radii and greys are not published; ours are matched by eye (observed).

**Both platforms**

- The keyboard slides up from below and the app shrinks with it in the same motion.
- Tapping a control (send, chip, stepper) keeps the keyboard up and the field focused. Tapping
  empty space dismisses it in most apps. Return: Send submits and stays up; Search and Go submit
  and close; Done closes; Next moves to the next field; Return in a multi-line field adds a line.
- The keyboard covers the tab bar and the home-indicator area.

## The platform does

`src/platform/os/OsKeyboard.vue` + `src/platform/device/usePhoneKeyboard.ts` do all of the
above for iOS and Android (Gboard); `DevicePreview.vue` shrinks the app by the keyboard inset.
The keyboard belongs to the app window: while the home bar is dragged up it lifts and shrinks
with the app card (same transform, clipped to the card corners), and it leaves with the app
when the swipe goes home, never sliding down over the home screen (owner, 2026-12-07).

## A screen does

Set the field, the platform picks the keyboard:

| Want | Attribute |
| --- | --- |
| Number pad / decimal pad | `inputmode="numeric"` / `inputmode="decimal"` |
| Email keyboard | `type="email"` |
| Return key | `enterkeyhint="send"`, `"search"`, `"go"`, `"next"` or `"done"` (default `done`) |

Put send/submit controls in a `<form @submit.prevent>` so the return key submits it.

## Never

- Draw a keyboard, an accessory bar or a Done bar in a page.
- Close the keyboard after sending a chat message, or blur the field from a button.
- Add keyboard padding or `scrollIntoView` in a page; the platform keeps the field visible.

## Not built yet

Interactive dismiss (drag the chat down to pull the keyboard away), dark keyboard, real word
predictions (the row uses a small word list).

## Recheck only when

A new iOS or Android release changes the keyboard, or `OsKeyboard.vue` changes.
