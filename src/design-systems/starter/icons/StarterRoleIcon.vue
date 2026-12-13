<script setup lang="ts">
import { computed } from "vue";
import type { IconRole } from "../../../platform/app/iconRoles";

defineOptions({ name: "StarterRoleIcon" });

const props = withDefaults(
  defineProps<{
    role: IconRole | string;
    size?: number;
  }>(),
  { size: 18 },
);

const initial = computed(() =>
  props.role
    .replace(/^(nav|status|tab|product)-/, "")
    .charAt(0)
    .toUpperCase(),
);
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <template v-if="role === 'nav-back'">
      <path d="M12.5 4.5 7 10l5.5 5.5" />
    </template>
    <template v-else-if="role === 'nav-close'">
      <path d="M5.5 5.5 14.5 14.5M14.5 5.5 5.5 14.5" />
    </template>
    <template v-else-if="role === 'disclosure'">
      <path d="M7.5 4.5 13 10l-5.5 5.5" />
    </template>
    <template v-else-if="role === 'check'">
      <path d="M4.5 10.5 8.5 14.5 15.5 6.5" />
    </template>
    <template v-else-if="role === 'info'">
      <circle cx="10" cy="10" r="7" />
      <path d="M10 9v4.5M10 6.5h.01" />
    </template>
    <template v-else-if="role === 'warning'">
      <path d="M10 3.5 17 16H3L10 3.5Z" />
      <path d="M10 8v3.5M10 13.8h.01" />
    </template>
    <template v-else-if="role === 'error'">
      <circle cx="10" cy="10" r="7" />
      <path d="M7.5 7.5 12.5 12.5M12.5 7.5 7.5 12.5" />
    </template>
    <template v-else-if="role === 'success'">
      <circle cx="10" cy="10" r="7" />
      <path d="M7 10.2 9.2 12.4 13.2 7.8" />
    </template>
    <template v-else-if="role === 'offline'">
      <path d="M3 7.5a10 10 0 0 1 14 0M5.8 10.5a6 6 0 0 1 8.4 0M3.5 3.5l13 13" />
    </template>
    <template v-else-if="role === 'maintenance'">
      <circle cx="10" cy="10" r="7" />
      <path d="M10 6.5V10l2.5 1.8" />
    </template>
    <template v-else-if="role === 'spinner'">
      <path d="M10 3a7 7 0 1 0 7 7" />
    </template>
    <template v-else-if="role === 'status-signal'">
      <path d="M3 15v-2M7 15v-4.5M11 15V8M15 15V5.5" />
    </template>
    <template v-else-if="role === 'status-network'">
      <path d="M3.5 8a9.5 9.5 0 0 1 13 0M6.2 11a5.5 5.5 0 0 1 7.6 0M10 14.5h.01" />
    </template>
    <template v-else-if="role === 'status-battery'">
      <rect x="2.5" y="6" width="13" height="8" rx="1.8" />
      <path d="M17.5 8.5v3" />
      <rect x="4.5" y="8" width="9" height="4" rx="0.6" fill="currentColor" stroke="none" />
    </template>
    <template v-else>
      <!-- Neutral outlined placeholder square with role initial -->
      <rect x="3" y="3" width="14" height="14" rx="3" />
      <text
        x="10"
        y="13.5"
        text-anchor="middle"
        fill="currentColor"
        stroke="none"
        font-size="9"
        font-family="system-ui, sans-serif"
        font-weight="600"
      >
        {{ initial }}
      </text>
    </template>
  </svg>
</template>
