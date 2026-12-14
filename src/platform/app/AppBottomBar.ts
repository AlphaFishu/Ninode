import { defineComponent, h, onMounted, ref, shallowRef, Teleport } from "vue";

/** DOM contract between the phone preview and pages (see .md/os-patterns/bottom-bar.md & chat.md). */
export const SCREEN_LAYER_ATTR = "data-screen-layer";
export const PAGE_BOTTOM_ATTR = "data-page-bottom";
export const SCROLL_VIEWPORT_ATTR = "data-scroll-viewport";
export const SCROLL_ANCHOR_ATTR = "data-scroll-anchor";
export const SCROLL_PINNED_END_ATTR = "data-scroll-pinned-end";

/**
 * A bar pinned to the bottom of the screen: chat composer, reserve bar, primary action.
 * The platform places it outside the scrolling page, directly above the tab bar or the
 * keyboard, and carries its fill down through the home-indicator area. Pages never
 * position the bar, pad the safe area or add keyboard space themselves.
 */
export const AppBottomBar = defineComponent({
  name: "AppBottomBar",
  props: {
    /** A colour token by name, e.g. "surface" or "surface-page"; "transparent" for none. */
    fill: { type: String, default: "surface" },
    /** Float over the bottom of the scroll area without reserving a solid bar band (e.g. Map/List pill, FAB). */
    floating: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    const anchor = ref<HTMLElement | null>(null);
    const host = shallowRef<Element | null>(null);
    const mounted = ref(false);
    onMounted(() => {
      host.value =
        anchor.value
          ?.closest(`[${SCREEN_LAYER_ATTR}]`)
          ?.querySelector(`:scope > [${PAGE_BOTTOM_ATTR}]`) ?? null;
      mounted.value = true;
    });
    return () => {
      const bar = props.floating
        ? h(
            "div",
            {
              class: "app-floating-bottom",
              "data-floating": "",
              style: {
                position: "absolute",
                left: "0",
                right: "0",
                bottom: "0",
                display: "flex",
                justifyContent: "center",
                pointerEvents: "none",
                paddingBottom: "var(--app-bottom-inset, 0px)",
              },
            },
            slots.default?.(),
          )
        : h(
            "div",
            {
              class: "app-bottom-bar",
              style: {
                background:
                  props.fill === "transparent"
                    ? "transparent"
                    : `var(--app-color-${props.fill})`,
                paddingBottom: "var(--app-bottom-inset, 0px)",
              },
            },
            slots.default?.(),
          );
      // Outside the phone (e.g. a catalog preview) the bar simply renders in place.
      if (!mounted.value) return h("span", { ref: anchor, hidden: true });
      return host.value
        ? [
            h("span", { ref: anchor, hidden: true }),
            h(Teleport, { to: host.value }, bar),
          ]
        : bar;
    };
  },
});

/** Scroll the page that contains `from` to its end, e.g. a chat thread opening on the newest message. */
export function scrollPageToEnd(from: Element | null | undefined) {
  const viewport = from?.closest(`[${SCROLL_VIEWPORT_ATTR}]`);
  if (viewport) viewport.scrollTop = viewport.scrollHeight;
}
