<script setup lang="ts">
import { ref } from "vue";

defineOptions({ name: "UiTooltip" });

const props = defineProps<{
  text?: string;
  /** Beside the item instead of under it, for an item with text close below (an upright label). */
  side?: "right";
}>();

const visible = ref(false);
const pos = ref({ left: 0, top: 0 });

function show(event: MouseEvent | FocusEvent) {
  if (!props.text) return;
  const el = event.currentTarget as HTMLElement | null;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const beside = props.side === "right";
  const top = beside
    ? rect.top
    : rect.bottom + 42 > window.innerHeight ? rect.top - 30 : rect.bottom + 6;
  const left = Math.max(8, Math.min(window.innerWidth - 260, beside ? rect.right + 6 : rect.left));
  pos.value = { left, top };
  visible.value = true;
}

function hide() {
  visible.value = false;
}
</script>

<template>
  <span
    class="ui-tip-wrap"
    @mouseenter="show"
    @mouseleave="hide"
    @focusin="show"
    @focusout="hide"
  >
    <slot />
    <Teleport v-if="visible && text" to="body">
      <span
        class="saas-ui ui-tip"
        :style="{ left: pos.left + 'px', top: pos.top + 'px' }"
        role="tooltip"
      >
        {{ text }}
      </span>
    </Teleport>
  </span>
</template>
