<script setup lang="ts">
defineOptions({ name: "StudioOsIcon" });

withDefaults(
  defineProps<{
    name:
      | "ios-wifi"
      | "ios-cellular"
      | "ios-airplane"
      | "ios-moon"
      | "ios-globe"
      | "ios-mic"
      | "ios-backspace"
      | "ios-shift"
      | "ios-shift-fill"
      | "ios-chevron-up"
      | "ios-chevron-down"
      | "ios-chevron-right"
      | "ios-chevron-left"
      | "ios-check"
      | "ios-location"
      | "ios-return-tri"
      | "ios-return"
      | "ios-arrow-up"
      | "ios-arrow-right"
      | "ios-search"
      | "ios-emoji"
      | "md-wifi"
      | "md-cellular"
      | "md-airplane"
      | "md-dnd"
      | "md-backspace"
      | "md-shift"
      | "md-shift-fill"
      | "md-keyboard-hide"
      | "md-grid"
      | "md-mic"
      | "md-gear"
      | "md-check"
      | "md-arrow-right"
      | "md-search"
      | "md-send"
      | "md-return"
      | "md-space"
      | "md-emoji"
      | "md-sticker"
      | "md-clipboard"
      | "md-palette";
    size?: number;
  }>(),
  { size: 18 },
);
</script>

<template>
  <!-- Wi-Fi, iOS style: two bold rounded-cap arcs and a dot, even spacing, no clipping. Drawn for Ninode Studio. -->
  <svg
    v-if="name === 'ios-wifi'"
    :width="size"
    :height="Math.round(size * 0.8)"
    viewBox="3 4.5 18 14.5"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M5.07 9.27a9.8 9.8 0 0 1 13.86 0"
      stroke="currentColor"
      stroke-width="2.35"
      stroke-linecap="round"
    />
    <path
      d="M8.04 12.24a5.6 5.6 0 0 1 7.92 0"
      stroke="currentColor"
      stroke-width="2.35"
      stroke-linecap="round"
    />
    <circle cx="12" cy="16.2" r="2.05" fill="currentColor" />
  </svg>

  <!-- Cellular signal, iOS style: four rounded bars. Drawn for Ninode Studio. -->
  <svg
    v-else-if="name === 'ios-cellular'"
    :width="size"
    :height="Math.round(size * 0.72)"
    viewBox="0 0 18 13"
    fill="currentColor"
    aria-hidden="true"
  >
    <rect x="0.8" y="8.6" width="2.9" height="3.8" rx="1" />
    <rect x="5.2" y="6.2" width="2.9" height="6.2" rx="1" />
    <rect x="9.6" y="3.5" width="2.9" height="8.9" rx="1" />
    <rect x="14" y="0.8" width="2.9" height="11.6" rx="1" />
  </svg>

  <!-- Airplane (iOS and Android): adapted from Google Material Symbols "flight" (Apache 2.0, see NOTICE). -->
  <svg
    v-else-if="name === 'ios-airplane' || name === 'md-airplane'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path
      d="M21 15v-2l-8-4.8V3.5a1.5 1.5 0 0 0-3 0v4.7L2 13v2l8-2.4V18l-2.2 1.6V21l3.7-1 3.7 1v-1.4L13 18v-5.4L21 15z"
    />
  </svg>

  <!-- Moon (Focus), iOS style. Drawn for Ninode Studio. -->
  <svg
    v-else-if="name === 'ios-moon'"
    :width="size"
    :height="size"
    viewBox="0 0 16 16"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M12.9 10.1A5.8 5.8 0 0 1 6 3.1a5.8 5.8 0 1 0 6.9 7z" />
  </svg>

  <!-- Globe key, iOS style: a monochrome wireframe, never a colour emoji. Drawn for Ninode Studio. -->
  <svg
    v-else-if="name === 'ios-globe'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.65"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9.2" />
    <ellipse cx="12" cy="12" rx="4.2" ry="9.2" />
    <path d="M3.2 9.2h17.6M3.2 14.8h17.6" />
  </svg>

  <!-- Microphone (dictation), iOS style, monochrome. Drawn for Ninode Studio. -->
  <svg
    v-else-if="name === 'ios-mic' || name === 'md-mic'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3.5M9 21h6" />
  </svg>

  <!-- Gboard keys and toolbar in the outlined Material style: emoji, stickers, clipboard, theme. Drawn for Ninode Studio. -->
  <svg
    v-else-if="name === 'md-emoji' || name === 'md-sticker' || name === 'md-clipboard' || name === 'md-palette'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <template v-if="name === 'md-emoji'">
      <circle cx="12" cy="12" r="9" />
      <path d="M8.3 14.2a4.4 4.4 0 0 0 7.4 0" />
      <circle cx="9" cy="9.8" r="0.6" fill="currentColor" />
      <circle cx="15" cy="9.8" r="0.6" fill="currentColor" />
    </template>
    <template v-else-if="name === 'md-sticker'">
      <path d="M20 13.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7.5z" />
      <path d="M13.5 20v-4.5a2 2 0 0 1 2-2H20" />
      <path d="M9 9.5v.5M14 9.5v.5" />
    </template>
    <template v-else-if="name === 'md-clipboard'">
      <rect x="5" y="4.5" width="14" height="16.5" rx="2" />
      <rect x="9" y="3" width="6" height="3" rx="1" />
      <path d="M8.5 11h7M8.5 14.5h7M8.5 18h4" />
    </template>
    <template v-else>
      <path d="M12 3a9 9 0 0 0 0 18c1 0 1.6-.8 1.6-1.6 0-.5-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6h1.9A4.7 4.7 0 0 0 21 11c0-4.4-4-8-9-8Z" />
      <circle cx="7.5" cy="11.5" r="1" fill="currentColor" />
      <circle cx="10" cy="7.5" r="1" fill="currentColor" />
      <circle cx="14.5" cy="7.5" r="1" fill="currentColor" />
      <circle cx="17" cy="11.5" r="1" fill="currentColor" />
    </template>
  </svg>

  <!-- Delete key (iOS and Android). Drawn for Ninode Studio. -->
  <svg
    v-else-if="name === 'ios-backspace' || name === 'md-backspace'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path
      d="M20 5H9.2a1.8 1.8 0 0 0-1.35.6L3.2 11.2a1.2 1.2 0 0 0 0 1.6l4.65 5.6a1.8 1.8 0 0 0 1.35.6H20a1.8 1.8 0 0 0 1.8-1.8V6.8A1.8 1.8 0 0 0 20 5z"
    />
    <path d="M16.2 9.5l-5 5M11.2 9.5l5 5" />
  </svg>

  <!-- Shift outlined -->
  <svg
    v-else-if="name === 'ios-shift' || name === 'md-shift'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M12 4l8 8.2h-4.5V19h-7v-6.8H4L12 4z" />
  </svg>

  <!-- Shift filled -->
  <svg
    v-else-if="name === 'ios-shift-fill' || name === 'md-shift-fill'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M12 3.6l8.4 8.6h-4.7V19.4h-7.4v-7.2H3.6L12 3.6z" />
  </svg>

  <!-- iOS Form Accessory Up Chevron -->
  <svg
    v-else-if="name === 'ios-chevron-up'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M6 15l6-6 6 6" />
  </svg>

  <!-- iOS Form Accessory Down Chevron / Android Gboard Collapse Chevron -->
  <svg
    v-else-if="name === 'ios-chevron-down' || name === 'md-keyboard-hide'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M6 9l6 6 6-6" />
  </svg>

  <!-- iOS Settings Right Disclosure Chevron -->
  <svg
    v-else-if="name === 'ios-chevron-right'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.4"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M9 6l6 6-6 6" />
  </svg>

  <!-- iOS Back Chevron -->
  <svg
    v-else-if="name === 'ios-chevron-left'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M15 6l-6 6 6 6" />
  </svg>

  <!-- iOS Return Breadcrumb Left Triangle -->
  <svg
    v-else-if="name === 'ios-return-tri'"
    :width="size"
    :height="size"
    viewBox="0 0 12 12"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M8.8 1.8L2.6 6l6.2 4.2V1.8z" />
  </svg>

  <!-- iOS 26/27 return-key symbols (return.left, arrow.up, arrow.right, magnifyingglass) and the emoji key -->
  <svg
    v-else-if="name === 'ios-return'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M19 6v5a3 3 0 0 1-3 3H6" />
    <path d="M9.5 10.5 6 14l3.5 3.5" />
  </svg>

  <svg
    v-else-if="name === 'ios-arrow-up'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M12 19V5" />
    <path d="m6 11 6-6 6 6" />
  </svg>

  <svg
    v-else-if="name === 'ios-arrow-right'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M5 12h14" />
    <path d="m13 6 6 6-6 6" />
  </svg>

  <svg
    v-else-if="name === 'ios-search'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <circle cx="10.5" cy="10.5" r="6" />
    <path d="m15 15 5 5" />
  </svg>

  <svg
    v-else-if="name === 'ios-emoji'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 14.5a4.5 4.5 0 0 0 7 0" />
    <path d="M9 9.5v.5M15 9.5v.5" />
  </svg>

  <!-- Checkmark (iOS Settings & Android IME Done) -->
  <svg
    v-else-if="name === 'ios-check' || name === 'md-check'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M5 12.5l4.6 4.6L19.2 7.5" />
  </svg>

  <!-- Location arrow, iOS style (45-degree navigation arrow). Drawn for Ninode Studio. -->
  <svg
    v-else-if="name === 'ios-location'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path
      d="M19.4 4.6L3.9 11.1c-.7.3-.6 1.3.1 1.5l6.4 1.8 1.8 6.4c.2.7 1.2.8 1.5.1l6.5-15.5c.3-.6-.2-1.1-.8-.8z"
    />
  </svg>

  <!-- Google Material Symbols signal_wifi_4_bar (Apache 2.0, see NOTICE). -->
  <svg
    v-else-if="name === 'md-wifi'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path
      d="M12.01 21.49L23.64 7c-.45-.34-4.93-4-11.64-4C5.28 3 .81 6.66.36 7l11.63 14.49.01.01z"
    />
  </svg>

  <!-- Google Material Symbols signal_cellular_4_bar (Apache 2.0, see NOTICE). -->
  <svg
    v-else-if="name === 'md-cellular'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M2 22h20V2L2 22z" />
  </svg>

  <!-- Android Do Not Disturb circle-minus -->
  <svg
    v-else-if="name === 'md-dnd'"
    :width="size"
    :height="size"
    viewBox="0 0 16 16"
    fill="currentColor"
    aria-hidden="true"
  >
    <path
      fill-rule="evenodd"
      clip-rule="evenodd"
      d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zm-3.2 5.75h6.4v1.5H4.8v-1.5z"
    />
  </svg>

  <!-- Android Gboard 2x2 toolbar grid icon -->
  <svg
    v-else-if="name === 'md-grid'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <rect x="4" y="4" width="6.5" height="6.5" rx="1.8" />
    <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" />
    <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" />
    <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8" />
  </svg>

  <!-- Android Gboard gear -->
  <svg
    v-else-if="name === 'md-gear'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="3.2" />
    <path
      d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.5 1.5M16.9 16.9l1.5 1.5M18.4 5.6l-1.5 1.5M7.1 16.9l-1.5 1.5"
    />
  </svg>

  <!-- Android IME Next arrow -->
  <svg
    v-else-if="name === 'md-arrow-right'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.3"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>

  <!-- Android IME Search magnifier (monochrome SVG, NEVER color emoji!) -->
  <svg
    v-else-if="name === 'md-search'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.3"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <circle cx="10.8" cy="10.8" r="6.3" />
    <path d="M19.5 19.5l-3.9-3.9" />
  </svg>

  <!-- Android IME Send paper plane -->
  <svg
    v-else-if="name === 'md-send'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path
      d="M3.4 20.4l17.4-7.5c.8-.35.8-1.45 0-1.8L3.4 3.6c-.7-.3-1.45.3-1.3 1.05L3.6 11l9.4 1-9.4 1-1.5 6.35c-.15.75.6 1.35 1.3 1.05z"
    />
  </svg>

  <!-- Android IME Return corner arrow -->
  <svg
    v-else-if="name === 'md-return'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M19 7v6a2 2 0 0 1-2 2H6M10 11l-4 4 4 4" />
  </svg>

  <!-- Android Gboard space bracket -->
  <svg
    v-else-if="name === 'md-space'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.1"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M5 10v4h14v-4" />
  </svg>
</template>
