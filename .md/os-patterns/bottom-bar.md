# Bottom bar: composer, reserve bar, primary action

## Real behaviour

- A bar pinned to the bottom (chat composer, price + Reserve, Search / Clear all) sits outside
  the scrolling content; content scrolls above it and ends at it.
- Above the home indicator with no tab bar, the bar's fill continues down to the screen edge; its
  controls stay above the indicator.
- On a root screen it sits on top of the tab bar.
- When the keyboard opens it rides on the keyboard; the keyboard covers the home-indicator area,
  so the extra bottom inset disappears.

## The platform does

`AppBottomBar` (`src/platform/app/AppBottomBar.ts`) moves its content into a slot of the current screen,
below the scroll area, and:

- pads the home-indicator area in the bar's fill (`fill="surface"` by default, any contract colour
  role) only when there is no tab bar and no keyboard;
- removes the page's own bottom scroll padding, so content ends at the bar;
- follows the keyboard on the same curve as the keyboard itself.

## A screen does

```vue
<AppBottomBar fill="surface">
  <div class="my-bar">…</div>   <!-- style this element: padding, border-top, layout -->
</AppBottomBar>
```

For a **floating bottom pill / FAB** (such as a `Map view` toggle over a scrolling feed), pass
`floating`:

```vue
<AppBottomBar floating>
  <button class="my-fab">Map view</button>
</AppBottomBar>
```

`floating` pins the control outside the scroll container right above the tab bar or home indicator
without reserving a solid strip or moving upward when the list reaches its bottom padding, and lets
taps around the pill pass through to the feed underneath.

- Put your own element inside and style that element (a class on `AppBottomBar` itself does not
  reach scoped styles).
- Side padding `var(--app-screen-margin)`, a `border-top` in `var(--app-color-line)` when the
  design has one. Controls keep the 44 pt touch area (`var(--app-size-touch)`).

## Never

- `position: sticky` / `fixed` / `absolute` bottom bars or floating bottom pills inside a scrolling
  page (sticky bottom pills get pushed upward by bottom scroll padding when the user reaches the end
  of the list), fixed bottom padding (24, 26, 34 px) for the home indicator, or a spacer under the
  bar.
- A bottom bar or floating pill that scrolls away or shifts with the content.

## Recheck only when

`AppBottomBar`, the page-bottom slot or keyboard inset in `DevicePreview.vue` change.
