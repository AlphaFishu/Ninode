<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useStudioContext } from "../../app/context";
import OsKeyboard from "../OsKeyboard.vue";

/** A field to try the keyboard with in the OS gallery (owner, 2026-12-11: "no input bar and i
 *  cant click to test typing?"). Tap the field and the keyboard rises; its keys type into the
 *  field; the return key or the keyboard's close key puts it away, as on the phone. It works on
 *  the gallery's own sample phone (OsSpecimen), never on the Build phone. */
defineOptions({ name: "StudioOsTypingField" });

const props = withDefaults(defineProps<{ placeholder?: string; numeric?: boolean }>(), {
  placeholder: "Tap to type",
  numeric: false,
});

const os = useStudioContext().os;
const isIos = computed(() => os.platform.value === "ios");
const field = ref<HTMLInputElement | null>(null);
const text = ref("");
const focused = ref(false);

function setKeyboard(visible: boolean) {
  os.keyboard.value = { ...os.keyboard.value, visible };
}
function onFocus() {
  focused.value = true;
  setKeyboard(true);
}
function close() {
  focused.value = false;
  setKeyboard(false);
  field.value?.blur();
}
function insertChar(ch: string) {
  if (props.numeric && !/[0-9.,\- ]/.test(ch)) return;
  text.value += ch;
}
function backspace() {
  text.value = text.value.slice(0, -1);
}

// Keep the field just above the keyboard, as a page does when the keyboard rises.
const wrap = ref<HTMLElement | null>(null);
const kbHeight = ref(0);
let ro: ResizeObserver | null = null;
watch(
  wrap,
  (el) => {
    ro?.disconnect();
    if (!el || typeof ResizeObserver === "undefined") return;
    ro = new ResizeObserver(() => {
      const kb = el.querySelector<HTMLElement>(".os-kb");
      kbHeight.value = kb && os.keyboard.value.visible ? kb.offsetHeight : 0;
    });
    ro.observe(el);
    const watchKb = new MutationObserver(() => {
      const kb = el.querySelector<HTMLElement>(".os-kb");
      if (kb) ro?.observe(kb);
      kbHeight.value = kb && os.keyboard.value.visible ? kb.offsetHeight : 0;
    });
    watchKb.observe(el, { childList: true, subtree: true });
  },
  { flush: "post" },
);
watch(
  () => os.keyboard.value.visible,
  (v) => {
    if (!v) kbHeight.value = 0;
  },
);
onBeforeUnmount(() => ro?.disconnect());
</script>

<template>
  <div ref="wrap" class="os-try" :class="isIos ? 'os-try--ios' : 'os-try--android'">
    <label class="os-try-field" :class="{ 'os-try-field--on': focused }" :style="{ bottom: `calc(${kbHeight ? `${kbHeight}px` : 'var(--app-safe-bottom, 0px)'} + 12px)` }">
      <input
        ref="field"
        v-model="text"
        type="text"
        inputmode="none"
        :placeholder="placeholder"
        autocomplete="off"
        spellcheck="false"
        @focus="onFocus"
        @click="onFocus"
        @keydown.enter.prevent="close"
      />
    </label>
    <OsKeyboard
      @key-char="insertChar"
      @key-backspace="backspace"
      @key-action="close"
      @focus-next="close"
      @dismiss="close"
    />
  </div>
</template>

<style scoped>
.os-try {
  position: absolute;
  inset: 0;
}
.os-try-field {
  position: absolute;
  right: 16px;
  left: 16px;
  display: block;
  transition: bottom 280ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.os-try-field input {
  box-sizing: border-box;
  width: 100%;
  height: 48px;
  padding: 0 16px;
  border: 1px solid rgb(0 0 0 / 14%);
  border-radius: 12px;
  background: #ffffff;
  color: #111111;
  font-size: 17px;
  outline: none;
  cursor: text;
}
.os-try--ios .os-try-field input {
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif;
  caret-color: #0a84ff;
}
.os-try--android .os-try-field input {
  font-family: "Roboto", system-ui, sans-serif;
  font-size: 16px;
  caret-color: #386a20;
}
.os-try--ios .os-try-field--on input {
  border-color: #0a84ff;
}
.os-try--android .os-try-field--on input {
  border: 2px solid #386a20;
  padding: 0 15px;
}
</style>
