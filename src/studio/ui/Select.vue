<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { studioIcons } from "../iconRegistry";

defineOptions({ name: "UiSelect" });

export interface SelectOption {
  value: string;
  label: string;
  detail?: string;
  badge?: string;
  /** The Sample tag: top right on the name line, the check under it on the second line, the same
   *  as the samples in the product profile list (owner, 2026-12-11). */
  tag?: string;
  disabled?: boolean;
}

export interface SelectGroup {
  label?: string;
  /** A second line under the label, in sentence case. */
  note?: string;
  options: readonly SelectOption[];
}

const props = withDefaults(
  defineProps<{
    modelValue: string;
    options?: readonly SelectOption[];
    groups?: readonly SelectGroup[];
    placeholder?: string;
    size?: "md" | "sm";
    ariaLabel?: string;
    disabled?: boolean;
    block?: boolean;
  }>(),
  {
    size: "md",
    disabled: false,
    block: false,
  },
);

const emit = defineEmits<{ "update:modelValue": [value: string] }>();

const triggerRef = ref<HTMLButtonElement | null>(null);
const menuRef = ref<HTMLElement | null>(null);
const open = ref(false);
const activeIndex = ref(0);
const menuPos = ref({ left: 0, top: 0, minWidth: 160, openUp: false, maxHeight: 340 });

const normalizedGroups = computed<readonly SelectGroup[]>(() => {
  if (props.groups?.length) return props.groups;
  if (props.options?.length) return [{ options: props.options }];
  return [];
});

const flatOptions = computed<SelectOption[]>(() =>
  normalizedGroups.value.flatMap((g) => g.options),
);

const selectedOption = computed(() =>
  flatOptions.value.find((opt) => opt.value === props.modelValue),
);

function positionMenu() {
  const trigger = triggerRef.value;
  if (!trigger) return;
  const rect = trigger.getBoundingClientRect();
  const estHeight = Math.min(320, Math.max(88, flatOptions.value.length * 36 + 24));
  const spaceBelow = window.innerHeight - rect.bottom - 10;
  const openUp = spaceBelow < estHeight && rect.top > spaceBelow;
  const minWidth = Math.max(rect.width, 180);
  // Keep the whole menu on screen: it can be wider than its trigger (a short "Fix" button).
  const width = Math.max(minWidth, menuRef.value?.offsetWidth ?? 0);
  const left = Math.max(8, Math.min(window.innerWidth - width - 8, rect.left));
  const top = openUp ? Math.max(8, rect.top - 6) : rect.bottom + 6;
  // As tall as the room on its side allows (up to 640), so a long list such as the phone models
  // shows whole instead of hiding rows below a fixed 340 px cut (owner, 2026-12-11).
  const maxHeight = Math.max(120, Math.min(640, openUp ? rect.top - 14 : spaceBelow - 6));
  menuPos.value = { left, top, minWidth, openUp, maxHeight };
}

async function openMenu() {
  if (props.disabled || !flatOptions.value.length) return;
  const idx = flatOptions.value.findIndex((o) => o.value === props.modelValue && !o.disabled);
  activeIndex.value = idx >= 0 ? idx : Math.max(0, flatOptions.value.findIndex((o) => !o.disabled));
  positionMenu();
  open.value = true;
  await nextTick();
  positionMenu();
}

function closeMenu(refocus = false) {
  open.value = false;
  if (refocus) triggerRef.value?.focus();
}

function toggleMenu() {
  if (open.value) closeMenu(true);
  else void openMenu();
}

function choose(option: SelectOption) {
  if (option.disabled) return;
  emit("update:modelValue", option.value);
  closeMenu(true);
}

function moveCursor(step: 1 | -1) {
  const list = flatOptions.value;
  if (!list.length) return;
  let next = activeIndex.value;
  for (let i = 0; i < list.length; i++) {
    next = (next + step + list.length) % list.length;
    if (!list[next].disabled) {
      activeIndex.value = next;
      return;
    }
  }
}

function onTriggerKeyDown(event: KeyboardEvent) {
  if (event.key === "ArrowDown") {
    event.preventDefault();
    if (!open.value) void openMenu();
    else moveCursor(1);
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    if (!open.value) void openMenu();
    else moveCursor(-1);
  } else if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    if (!open.value) void openMenu();
    else {
      const target = flatOptions.value[activeIndex.value];
      if (target) choose(target);
    }
  } else if (event.key === "Escape" && open.value) {
    event.preventDefault();
    closeMenu(true);
  } else if (event.key === "Tab" && open.value) {
    closeMenu(false);
  }
}

function onDocPointerDown(event: PointerEvent) {
  if (!open.value) return;
  const target = event.target as Node | null;
  if (triggerRef.value?.contains(target) || menuRef.value?.contains(target)) return;
  closeMenu(false);
}

function onViewportChange() {
  if (open.value) positionMenu();
}

watch(
  () => props.modelValue,
  () => {
    if (open.value) closeMenu(false);
  },
);

onMounted(() => {
  window.addEventListener("pointerdown", onDocPointerDown, true);
  window.addEventListener("resize", onViewportChange);
  window.addEventListener("scroll", onViewportChange, true);
});

onBeforeUnmount(() => {
  window.removeEventListener("pointerdown", onDocPointerDown, true);
  window.removeEventListener("resize", onViewportChange);
  window.removeEventListener("scroll", onViewportChange, true);
});
</script>

<template>
  <button
    ref="triggerRef"
    type="button"
    role="combobox"
    class="ui-select-trigger"
    :class="[
      {
        'ui-select-trigger--sm': size === 'sm',
        'ui-select-trigger--open': open,
        'ui-select-trigger--block': block,
      },
    ]"
    :aria-label="ariaLabel"
    :aria-expanded="open"
    aria-haspopup="listbox"
    :disabled="disabled"
    @click="toggleMenu"
    @keydown="onTriggerKeyDown"
  >
    <span class="ui-select-value">
      <span class="ui-select-label">{{ selectedOption?.label ?? placeholder ?? modelValue }}</span>
      <span v-if="selectedOption?.badge" class="ui-select-inline-badge">
        {{ selectedOption.badge }}
      </span>
    </span>
    <svg
      class="ui-select-chev"
      :class="{ 'ui-select-chev--open': open }"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path :d="studioIcons['chevron-down']" />
    </svg>
  </button>

  <Teleport to="body">
    <div
      v-if="open"
      ref="menuRef"
      class="saas-ui ui-select-menu"
      :class="{ 'ui-select-menu--up': menuPos.openUp }"
      role="listbox"
      :aria-label="ariaLabel"
      :style="{
        left: menuPos.left + 'px',
        top: menuPos.top + 'px',
        minWidth: menuPos.minWidth + 'px',
        maxHeight: menuPos.maxHeight + 'px',
      }"
    >
      <div
        v-for="(group, gIdx) in normalizedGroups"
        :key="group.label ?? gIdx"
        class="ui-select-group"
      >
        <div v-if="group.label" class="ui-select-group-label">{{ group.label }}</div>
        <div v-if="group.note" class="ui-select-group-note">{{ group.note }}</div>
        <button
          v-for="opt in group.options"
          :key="opt.value"
          type="button"
          role="option"
          class="ui-select-opt"
          :class="{
            'ui-select-opt--selected': opt.value === modelValue,
            'ui-select-opt--active': flatOptions[activeIndex]?.value === opt.value,
          }"
          :aria-selected="opt.value === modelValue"
          :disabled="opt.disabled"
          @mouseenter="
            activeIndex = flatOptions.findIndex((item) => item.value === opt.value)
          "
          @click="choose(opt)"
        >
          <span class="ui-select-opt-main">
            <span class="ui-select-opt-label">{{ opt.label }}</span>
            <span v-if="opt.detail" class="ui-select-opt-detail">{{ opt.detail }}</span>
          </span>
          <span class="ui-select-opt-end" :class="{ 'ui-select-opt-end--stack': opt.tag }">
            <span v-if="opt.tag" class="ui-select-inline-badge ui-select-inline-badge--sample">{{ opt.tag }}</span>
            <span v-if="opt.badge" class="ui-badge">{{ opt.badge }}</span>
            <svg
              v-if="opt.value === modelValue"
              class="ui-select-check"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path :d="studioIcons.check" />
            </svg>
          </span>
        </button>
      </div>
    </div>
  </Teleport>
</template>
