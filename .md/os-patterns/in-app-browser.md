# In-app browser

## Real behaviour

Source: Apple Human Interface Guidelines and Material 3, from known guidance; not re-read against iOS 27 on 2026-12-06. Check before relying on an exact value.

- **iOS** (Safari view): slides up as a full-screen modal. Top: Done (close) at the leading edge,
  the site's domain in the middle, reader / text-size control at the trailing edge. Bottom
  toolbar: back, forward, share, open in Safari. The app's own top bar and tab bar are not shown.
  Web form fields get Safari's chevrons + Done bar above the keyboard.
- **Android** (Custom Tabs): a toolbar with close ✕, page title over the domain, and an overflow
  menu; the app may tint the toolbar. Newer versions can open it as a partial-height sheet.
- The design system styles none of this: it is drawn by the OS.

## The platform does

Nothing yet.

## A screen does

Until it is built, link out with an action the owner can see in the flow map (for example
`open-terms`), and do not draw browser chrome in a page.

## Never

A fake browser bar, URL field or toolbar drawn with the product's design system.

## Not built yet

The whole pattern: an OS-drawn in-app browser surface in `src/platform/os/` for both platforms.

## Recheck only when

The in-app browser surface is built.
