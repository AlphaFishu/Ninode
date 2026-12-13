# Chat thread

## Real behaviour

- A thread is a pushed screen over the inbox: back returns to the inbox, no tab bar, the top bar
  is titled with the contact.
- Messages stack from the bottom: the newest sits on the composer; a short thread leaves the
  empty space at the top. The thread opens on the newest message.
- The composer is a bottom bar: pinned, above the home indicator, riding on the keyboard.
- Send is disabled while the field is empty. After sending, the field clears, the keyboard stays
  up and the thread shows the new message.
- When the keyboard opens, the newest message stays on top of the composer.

## The platform does

Pushed routes, `usePageTitle`, `AppBottomBar`, the keyboard, and end-anchored scrolling for any page
marked with `data-scroll-anchor="end"` (`DevicePreview.vue` + `previewData.ts`):
- Opens the thread on its newest message after mount, bottom-bar mount, and push transition settle.
- Keeps the viewport pinned to the end whenever the viewport shrinks or grows (keyboard up/down,
  composer growing) or new content arrives while the user is at the end.
- Preserves reading position when the user scrolls up to read older history (incoming messages do
  not jump), and re-pins to the end whenever the user submits the composer form (Enter or Send
  button), keeping the keyboard up.

## A screen does

Reference: `samples/nestway/app/pages/MessageThreadPage.vue` (route `message-thread`).

1. Route of its own; the inbox emits an action that pushes it.
2. `usePageTitle(() => thread.contactName)`.
3. Root: `data-scroll-anchor="end"` with `display: flex; flex-direction: column; justify-content: flex-end`.
   Context above the messages takes `margin-bottom: auto` (or `flex: 1 0 auto`) so it stays at the
   top while short threads sit at the bottom.
4. Composer inside `<AppBottomBar>` as a `<form @submit.prevent="send">` with
   `enterkeyhint="send"`; send button keeps a 44 pt touch area. No manual scroll calls.

## Never

A header, back button or avatar row in the thread content; a composer in the scroll flow;
`studio.os.closeKeyboard()` after sending.

## Recheck only when

The bottom bar, keyboard or navigation shard changes.
