<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import { useStudioContext } from "../app/context";
import OsIcon from "./OsIcon.vue";

defineOptions({ name: "StudioOsKeyboard" });

const props = withDefaults(
  defineProps<{
    canFocusPrev?: boolean;
    canFocusNext?: boolean;
  }>(),
  {
    canFocusPrev: false,
    canFocusNext: false,
  },
);

const emit = defineEmits<{
  "key-char": [char: string];
  "key-backspace": [];
  "key-action": [];
  "focus-prev": [];
  "focus-next": [];
  dismiss: [];
}>();

const studio = useStudioContext();
const os = studio.os;

const kbRootRef = ref<HTMLElement | null>(null);
let ro: ResizeObserver | null = null;

const kb = computed(() => os.keyboard.value);
const isIos = computed(() => os.platform.value === "ios");
const isNumeric = computed(
  () => kb.value.type === "number" || kb.value.type === "decimal" || kb.value.type === "phone",
);
const isPhone = computed(() => kb.value.type === "phone");
const isEmail = computed(() => kb.value.type === "email");

const shifted = ref(false);
const symbolMode = ref(false);

const row1 = computed(() =>
  symbolMode.value
    ? ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"]
    : ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
);
const row2 = computed(() =>
  symbolMode.value
    ? ["-", "/", ":", ";", "(", ")", "¥", "&", "@", '"']
    : ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
);
const row3 = computed(() =>
  symbolMode.value
    ? [".", ",", "?", "!", "'", "+", "%"]
    : ["z", "x", "c", "v", "b", "n", "m"],
);

const iosNumPad = [
  { digit: "1", sub: "" },
  { digit: "2", sub: "ABC" },
  { digit: "3", sub: "DEF" },
  { digit: "4", sub: "GHI" },
  { digit: "5", sub: "JKL" },
  { digit: "6", sub: "MNO" },
  { digit: "7", sub: "PQRS" },
  { digit: "8", sub: "TUV" },
  { digit: "9", sub: "WXYZ" },
] as const;

const iosReturnLabel = computed(() => {
  const hint = kb.value.enterKeyHint;
  if (hint === "search") return "search";
  if (hint === "send") return "send";
  if (hint === "next") return "next";
  if (hint === "go") return "go";
  if (hint === "done") return "done";
  return "return";
});

// iOS 26/27 draws a symbol, not a word. Send, Go, Search and Done are blue; Next and Return stay
// plain. Measured in a native field (iOS 26.3, 2026-12-11): the blue key works on an empty field too.
const IOS_RETURN_GLYPH = {
  send: "ios-arrow-up",
  go: "ios-arrow-right",
  search: "ios-search",
  done: "ios-check",
  next: "ios-chevron-right",
  return: "ios-return",
} as const;
const iosReturnBlue = computed(() =>
  ["send", "go", "search", "done"].includes(kb.value.enterKeyHint),
);
function pressIosReturn() {
  emit("key-action");
}

// The focused field's text. shortcut: read once per frame while the keyboard is up, because
// v-model writes (a page clearing its draft after sending) fire no input event.
const fieldText = ref("");
let fieldRaf = 0;
function liveFieldText() {
  if (typeof document === "undefined") return "";
  const el = document.activeElement;
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement
    ? el.value
    : "";
}
function readField() {
  fieldText.value = liveFieldText();
  fieldRaf = requestAnimationFrame(readField);
}
watch(
  () => kb.value.visible,
  (visible) => {
    if (typeof cancelAnimationFrame !== "undefined") cancelAnimationFrame(fieldRaf);
    if (visible && typeof requestAnimationFrame !== "undefined") readField();
  },
  { immediate: true },
);

// QuickType row: the typed word in quotes, then completions. shortcut: a small word list, not a
// language model; enough for the row to behave like the real one.
const WORDS =
  "the to and you for that this thanks thank there here see soon arriving around about after before check late early tomorrow today tonight time please perfect great good hello hi hey how what when where are have just need know let me my your yes no okay sure sorry luggage keypad door code will can".split(
    " ",
  );
const predictions = computed<{ label: string; insert: string }[]>(() => {
  const text = fieldText.value;
  const word = /(\S+)$/.exec(text)?.[1] ?? "";
  if (!word) {
    const start = text.trim() === "" || /[.!?]\s*$/.test(text);
    return (start ? ["I", "The", "I'm"] : ["the", "to", "and"]).map((w) => ({
      label: w,
      insert: w,
    }));
  }
  const lower = word.toLowerCase();
  const fits = WORDS.filter((w) => w.startsWith(lower) && w !== lower).slice(
    0,
    2,
  );
  const cased = (w: string) =>
    word[0] === word[0].toUpperCase() ? w[0].toUpperCase() + w.slice(1) : w;
  return [
    { label: `“${word}”`, insert: word },
    ...fits.map((w) => ({ label: cased(w), insert: cased(w) })),
  ];
});

function acceptPrediction(insert: string) {
  const word = /(\S+)$/.exec(liveFieldText())?.[1] ?? "";
  for (let i = 0; i < word.length; i += 1) emit("key-backspace");
  for (const ch of `${insert} `) emit("key-char", ch);
}

// Gboard: a single-line field with no return key of its own gets the check (measured, Android 16);
// only a field of several lines gets the return arrow.
const androidActionIcon = computed(() => {
  const hint = kb.value.enterKeyHint;
  if (hint === "next") return "md-arrow-right" as const;
  if (hint === "search") return "md-search" as const;
  if (hint === "send") return "md-send" as const;
  if (hint === "return" && kb.value.multiline) return "md-return" as const;
  return "md-check" as const;
});

// Gboard's small number hints on the top letter row (hold a letter for its digit).
const GB_HINTS: Record<string, string> = { q: "1", w: "2", e: "3", r: "4", t: "5", y: "6", u: "7", i: "8", o: "9", p: "0" };

// Android phone pad (measured, Gboard on Android 16): letters beside each digit.
const gbPhonePad = [
  { digit: "1", sub: "" },
  { digit: "2", sub: "ABC" },
  { digit: "3", sub: "DEF" },
  { digit: "4", sub: "GHI" },
  { digit: "5", sub: "JKL" },
  { digit: "6", sub: "MNO" },
  { digit: "7", sub: "PQRS" },
  { digit: "8", sub: "TUV" },
  { digit: "9", sub: "WXYZ" },
] as const;

// Shift turns itself on where a sentence starts: an empty field, or after ". " (both phones, for a
// field that capitalises), and off again as soon as that stops being true.
const sentenceStart = computed(
  () =>
    kb.value.visible &&
    Boolean(kb.value.autoCapitalize) &&
    (fieldText.value === "" || /[.!?]\s+$/.test(fieldText.value)),
);
watch(sentenceStart, (start) => {
  shifted.value = start;
}, { immediate: true });

function displayKey(k: string): string {
  if (symbolMode.value) return k;
  return shifted.value ? k.toUpperCase() : k;
}

function pressLetter(k: string) {
  emit("key-char", displayKey(k));
  if (shifted.value && !symbolMode.value) shifted.value = false;
}

// Key press: the pressed key shows its press look (the letter pop-up above it, a darker
// function key) for as long as the finger is down, and at least PRESS_MS, because a mouse click
// is over before the eye can see it; a finger on a phone holds about this long.
const PRESS_MS = 110;
function onPress(e: PointerEvent) {
  const key = (e.target as Element | null)?.closest?.("button");
  if (!key || !kbRootRef.value?.contains(key)) return;
  key.setAttribute("data-pressed", "");
  const at = performance.now();
  const release = () => {
    window.removeEventListener("pointerup", release);
    window.removeEventListener("pointercancel", release);
    setTimeout(() => key.removeAttribute("data-pressed"), Math.max(0, PRESS_MS - (performance.now() - at)));
  };
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
}

function syncMeasuredHeight() {
  const el = kbRootRef.value;
  if (el && kb.value.visible) {
    os.setKeyboardMeasuredHeight(el.offsetHeight);
  }
}

watch(
  kbRootRef,
  (el) => {
    ro?.disconnect();
    ro = null;
    if (el && typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(syncMeasuredHeight);
      ro.observe(el);
      syncMeasuredHeight();
    }
  },
  { flush: "post" },
);

watch(
  () => [kb.value.visible, kb.value.type, os.platform.value],
  () => {
    symbolMode.value = false;
    void nextTick(syncMeasuredHeight);
  },
);

onBeforeUnmount(() => {
  ro?.disconnect();
  cancelAnimationFrame(fieldRaf);
});
</script>

<template>
  <!-- Slides up from below; the app moves with it (DevicePreview animates the inset on the same curve). -->
  <Transition name="os-kb">
    <div
      v-if="kb.visible"
      ref="kbRootRef"
      class="os-kb"
      :class="isIos ? 'os-kb--ios' : 'os-kb--android'"
      role="group"
      :aria-label="`${isIos ? 'iOS' : 'Android'} virtual keyboard`"
      @mousedown.prevent
      @pointerdown.stop="onPress"
    >
      <!-- ==================== iOS 26/27 KEYBOARD (Liquid Glass) ==================== -->
      <!-- Native app fields get the QuickType row; the chevrons + Done bar is Safari's web-form bar. -->
      <template v-if="isIos">
        <!-- No word suggestions for an address field or a number pad (measured, iOS 26.3). -->
        <div v-if="!isNumeric && !isEmail" class="ios-predict">
          <button
            v-for="(p, i) in predictions"
            :key="i"
            type="button"
            class="ios-predict-slot"
            @click="acceptPrediction(p.insert)"
          >
            {{ p.label }}
          </button>
        </div>

        <!-- iOS .numberPad / .decimalPad (3x4 grid, no return key per Apple HIG) -->
        <div v-if="isNumeric" class="ios-numpad">
          <button
            v-for="cell in iosNumPad"
            :key="cell.digit"
            type="button"
            class="ios-num-key"
            @click="emit('key-char', cell.digit)"
          >
            <strong>{{ cell.digit }}</strong>
            <small>{{ cell.sub || "\u00A0" }}</small>
          </button>

          <button
            v-if="kb.type === 'decimal'"
            type="button"
            class="ios-num-key ios-num-key--flat"
            @click="emit('key-char', '.')"
          >
            <strong>.</strong>
          </button>
          <button
            v-else-if="isPhone"
            type="button"
            class="ios-num-key ios-num-key--flat ios-num-key--sym"
            aria-label="Plus"
            @click="emit('key-char', '+')"
          >
            <strong>+*#</strong>
          </button>
          <span v-else class="ios-num-blank" aria-hidden="true" />

          <button
            type="button"
            class="ios-num-key"
            @click="emit('key-char', '0')"
          >
            <strong>0</strong>
          </button>

          <button
            type="button"
            class="ios-num-key ios-num-key--flat"
            aria-label="Backspace"
            @click="emit('key-backspace')"
          >
            <OsIcon name="ios-backspace" :size="22" />
          </button>
        </div>

        <!-- QWERTY / Email / Symbols: one key colour, blank space bar, symbol return key -->
        <div v-else class="ios-qwerty">
          <div class="ios-krow">
            <button
              v-for="k in row1"
              :key="k"
              type="button"
              class="ios-key"
              :data-key="displayKey(k)"
              @click="pressLetter(k)"
            >
              {{ displayKey(k) }}
            </button>
          </div>

          <div class="ios-krow ios-krow--inset">
            <button
              v-for="k in row2"
              :key="k"
              type="button"
              class="ios-key"
              :data-key="displayKey(k)"
              @click="pressLetter(k)"
            >
              {{ displayKey(k) }}
            </button>
          </div>

          <div class="ios-krow">
            <button
              type="button"
              class="ios-key ios-key--fn ios-key--shift"
              aria-label="Shift"
              @click="shifted = !shifted"
            >
              <span v-if="symbolMode">#+=</span>
              <OsIcon
                v-else
                :name="shifted ? 'ios-shift-fill' : 'ios-shift'"
                :size="20"
              />
            </button>
            <button
              v-for="k in row3"
              :key="k"
              type="button"
              class="ios-key"
              :data-key="displayKey(k)"
              @click="pressLetter(k)"
            >
              {{ displayKey(k) }}
            </button>
            <button
              type="button"
              class="ios-key ios-key--fn ios-key--delete"
              aria-label="Backspace"
              @click="emit('key-backspace')"
            >
              <OsIcon name="ios-backspace" :size="22" />
            </button>
          </div>

          <div class="ios-krow">
            <button
              type="button"
              class="ios-key ios-key--fn ios-key--wide"
              @click="symbolMode = !symbolMode"
            >
              {{ symbolMode ? "ABC" : "123" }}
            </button>
            <button
              type="button"
              class="ios-key ios-key--space"
              aria-label="Space"
              @click="emit('key-char', ' ')"
            />
            <!-- Email: @ and . sit right of the space bar (measured, iOS 26.3). -->
            <button
              v-if="isEmail"
              type="button"
              class="ios-key"
              :data-key="'@'"
              @click="emit('key-char', '@')"
            >
              @
            </button>
            <button
              v-if="isEmail"
              type="button"
              class="ios-key"
              :data-key="'.'"
              @click="emit('key-char', '.')"
            >
              .
            </button>
            <button
              type="button"
              class="ios-key ios-key--fn ios-key--wide"
              :class="{ 'ios-key--blue': iosReturnBlue }"
              :aria-label="iosReturnLabel"
              @click="pressIosReturn"
            >
              <OsIcon :name="IOS_RETURN_GLYPH[kb.enterKeyHint]" :size="21" />
            </button>
          </div>
        </div>

        <!-- Under the keys on Face ID iPhones: emoji (left) and dictation (right); a number pad
             has neither, only the home strip (measured, iOS 26.3). -->
        <div class="ios-kb-foot" :class="{ 'ios-kb-foot--bare': isNumeric }" aria-hidden="true">
          <template v-if="!isNumeric">
            <OsIcon name="ios-emoji" :size="25" />
            <OsIcon name="ios-mic" :size="22" />
          </template>
        </div>
      </template>

      <!-- ==================== ANDROID 15 GBOARD ==================== -->
      <template v-else>
        <!-- Gboard toolbar as on Android 16: grid, stickers, GIF, clipboard, settings, theme, mic. -->
        <div class="gb-toolbar" aria-hidden="true">
          <span class="gb-tool-ico"><OsIcon name="md-grid" :size="17" /></span>
          <span class="gb-tool-ico gb-tool-ico--faint"><OsIcon name="md-sticker" :size="17" /></span>
          <span class="gb-tool-ico gb-tool-ico--faint gb-tool-gif">GIF</span>
          <span class="gb-tool-ico"><OsIcon name="md-clipboard" :size="17" /></span>
          <span class="gb-tool-ico"><OsIcon name="md-gear" :size="17" /></span>
          <span class="gb-tool-ico"><OsIcon name="md-palette" :size="17" /></span>
          <span class="gb-tool-ico"><OsIcon name="md-mic" :size="17" /></span>
        </div>

        <!-- Gboard phone pad: digits with their letters, * # and 0 +, then . (measured, Android 16) -->
        <div v-if="isPhone" class="gb-numpad">
          <template v-for="(cell, i) in gbPhonePad" :key="cell.digit">
            <button type="button" class="gb-nkey gb-nkey--phone" @click="emit('key-char', cell.digit)">
              {{ cell.digit }}<small>{{ cell.sub }}</small>
            </button>
            <button
              v-if="i === 2"
              type="button"
              class="gb-nkey gb-nkey--tonal"
              @click="emit('key-char', '-')"
            >
              −
            </button>
            <button
              v-else-if="i === 5"
              type="button"
              class="gb-nkey gb-nkey--tonal"
              aria-label="Space"
              @click="emit('key-char', ' ')"
            >
              <OsIcon name="md-space" :size="17" />
            </button>
            <button
              v-else-if="i === 8"
              type="button"
              class="gb-nkey gb-nkey--tonal"
              aria-label="Backspace"
              @click="emit('key-backspace')"
            >
              <OsIcon name="md-backspace" :size="19" />
            </button>
          </template>
          <button type="button" class="gb-nkey" @click="emit('key-char', '*')">* #</button>
          <button type="button" class="gb-nkey gb-nkey--phone" @click="emit('key-char', '0')">0<small>+</small></button>
          <button type="button" class="gb-nkey" @click="emit('key-char', '.')">.</button>
          <button
            type="button"
            class="gb-nkey gb-nkey--action"
            :aria-label="kb.enterKeyHint"
            @click="emit('key-action')"
          >
            <OsIcon :name="androidActionIcon" :size="19" />
          </button>
        </div>

        <!-- 4-column Gboard Numeric Keypad with circular Material IME action key -->
        <div v-else-if="isNumeric" class="gb-numpad">
          <button type="button" class="gb-nkey" @click="emit('key-char', '1')">
            1
          </button>
          <button type="button" class="gb-nkey" @click="emit('key-char', '2')">
            2
          </button>
          <button type="button" class="gb-nkey" @click="emit('key-char', '3')">
            3
          </button>
          <button
            type="button"
            class="gb-nkey gb-nkey--tonal"
            @click="emit('key-char', '-')"
          >
            −
          </button>

          <button type="button" class="gb-nkey" @click="emit('key-char', '4')">
            4
          </button>
          <button type="button" class="gb-nkey" @click="emit('key-char', '5')">
            5
          </button>
          <button type="button" class="gb-nkey" @click="emit('key-char', '6')">
            6
          </button>
          <button
            type="button"
            class="gb-nkey gb-nkey--tonal"
            aria-label="Space"
            @click="emit('key-char', ' ')"
          >
            <OsIcon name="md-space" :size="17" />
          </button>

          <button type="button" class="gb-nkey" @click="emit('key-char', '7')">
            7
          </button>
          <button type="button" class="gb-nkey" @click="emit('key-char', '8')">
            8
          </button>
          <button type="button" class="gb-nkey" @click="emit('key-char', '9')">
            9
          </button>
          <button
            type="button"
            class="gb-nkey gb-nkey--tonal"
            aria-label="Backspace"
            @click="emit('key-backspace')"
          >
            <OsIcon name="md-backspace" :size="19" />
          </button>

          <button
            type="button"
            class="gb-nkey gb-nkey--tonal"
            @click="emit('key-char', ',')"
          >
            ,
          </button>
          <button type="button" class="gb-nkey" @click="emit('key-char', '0')">
            0
          </button>
          <button
            type="button"
            class="gb-nkey gb-nkey--tonal"
            @click="emit('key-char', '.')"
          >
            .
          </button>
          <button
            type="button"
            class="gb-nkey gb-nkey--action"
            :aria-label="kb.enterKeyHint"
            @click="emit('key-action')"
          >
            <OsIcon :name="androidActionIcon" :size="19" />
          </button>
        </div>

        <!-- Gboard Material You QWERTY / Email / Symbols -->
        <div v-else class="gb-qwerty">
          <div class="gb-krow">
            <button
              v-for="k in row1"
              :key="k"
              type="button"
              class="gb-key"
              :data-key="displayKey(k)"
              @click="pressLetter(k)"
            >
              {{ displayKey(k) }}
              <sup v-if="!symbolMode" class="gb-hint" aria-hidden="true">{{ GB_HINTS[k] }}</sup>
            </button>
          </div>

          <div class="gb-krow gb-krow--inset">
            <button
              v-for="k in row2"
              :key="k"
              type="button"
              class="gb-key"
              :data-key="displayKey(k)"
              @click="pressLetter(k)"
            >
              {{ displayKey(k) }}
            </button>
          </div>

          <div class="gb-krow">
            <button
              type="button"
              class="gb-key gb-key--tonal"
              aria-label="Shift"
              @click="shifted = !shifted"
            >
              <OsIcon
                :name="shifted ? 'md-shift-fill' : 'md-shift'"
                :size="17"
              />
            </button>
            <button
              v-for="k in row3"
              :key="k"
              type="button"
              class="gb-key"
              :data-key="displayKey(k)"
              @click="pressLetter(k)"
            >
              {{ displayKey(k) }}
            </button>
            <button
              type="button"
              class="gb-key gb-key--tonal"
              aria-label="Backspace"
              @click="emit('key-backspace')"
            >
              <OsIcon name="md-backspace" :size="18" />
            </button>
          </div>

          <div class="gb-krow gb-krow--bottom">
            <button
              type="button"
              class="gb-key gb-key--pill"
              @click="symbolMode = !symbolMode"
            >
              {{ symbolMode ? "ABC" : "?123" }}
            </button>
            <button
              type="button"
              class="gb-key gb-key--small"
              @click="emit('key-char', isEmail ? '@' : ',')"
            >
              {{ isEmail ? "@" : "," }}
            </button>
            <button
              type="button"
              class="gb-key gb-key--emoji"
              aria-label="Emoji"
            >
              <OsIcon name="md-emoji" :size="19" />
            </button>
            <button
              type="button"
              class="gb-key gb-key--space"
              aria-label="Space"
              @click="emit('key-char', ' ')"
            />
            <button
              type="button"
              class="gb-key gb-key--small"
              @click="emit('key-char', '.')"
            >
              .
            </button>
            <button
              type="button"
              class="gb-key gb-key--action"
              :aria-label="kb.enterKeyHint"
              @click="emit('key-action')"
            >
              <OsIcon :name="androidActionIcon" :size="18" />
            </button>
          </div>
        </div>

        <!-- Authentic Android 15 Gboard bottom collapse strip extending flush to bottom bezel -->
        <div class="gb-foot">
          <button
            type="button"
            class="gb-dismiss"
            aria-label="Hide keyboard"
            @click="emit('dismiss')"
          >
            <OsIcon name="md-keyboard-hide" :size="19" />
          </button>
        </div>
      </template>
    </div>
  </Transition>
</template>

<style scoped>
.os-kb {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 50;
  margin: 0;
  user-select: none;
}
/* Both platforms: the keyboard slides fully in from below on the system curve. */
.os-kb-enter-active,
.os-kb-leave-active {
  transition: transform 280ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.os-kb-enter-from,
.os-kb-leave-to {
  transform: translateY(100%);
}

/* ==================== iOS 26/27 KEYBOARD ==================== */
/* Docked Liquid Glass platter, rounded top corners; the bottom follows the screen corners. */
/* Glass you can see through (iOS 26.3: the page's colours show under the keys): a darker tint at
   60% gives the measured grey (226 228 233) over a white page. */
.os-kb--ios {
  padding-top: 4px;
  border-radius: 26px 26px 0 0;
  background: rgb(207 210 218 / 60%);
  -webkit-backdrop-filter: blur(14px) saturate(1.8);
  backdrop-filter: blur(14px) saturate(1.8);
  box-shadow:
    inset 0 0.5px 0 rgb(255 255 255 / 80%),
    0 -0.5px 0 rgb(0 0 0 / 10%);
  font-family:
    "SF Compact Text",
    "SF Compact",
    -apple-system,
    BlinkMacSystemFont,
    system-ui,
    sans-serif;
  color: #000000;
}
/* Sizes measured on the iOS 26.3 simulator (2026-12-11): suggestions 51 pt to the first key row,
   keys 43 pt every 54 pt, the emoji / mic foot 78 pt with the home strip; 335 pt in all. */
.ios-predict {
  display: flex;
  align-items: center;
  height: 41px;
  padding: 0 8px;
}
.ios-predict-slot {
  flex: 1;
  min-width: 0;
  height: 26px;
  padding: 0 6px;
  border: 0;
  background: transparent;
  color: #1c1c1e;
  font-family: inherit;
  font-size: 17px;
  line-height: 26px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
}
.ios-predict-slot + .ios-predict-slot {
  border-left: 1px solid rgb(60 60 67 / 18%);
}
.ios-numpad {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 7px;
  padding: 8px 6px 4px;
}
.ios-num-key {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 47px;
  border: 0;
  border-radius: 9px;
  background: rgb(255 255 255 / 92%);
  color: #000000;
  box-shadow: 0 1px 0 rgb(0 0 0 / 14%);
  cursor: pointer;
}
.ios-num-key:active,
.ios-num-key[data-pressed] {
  background: rgb(255 255 255 / 55%);
}
.ios-num-key strong {
  font-size: 25px;
  font-weight: 400;
  line-height: 1;
}
.ios-num-key small {
  margin-top: 2px;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.12em;
}
.ios-num-key--flat {
  background: transparent;
  box-shadow: none;
}
.ios-qwerty {
  display: grid;
  gap: 11px;
  padding: 6px 6px 4px;
}
.ios-krow {
  display: flex;
  gap: 6px;
}
/* Row 2 sits half a key in. */
.ios-krow--inset {
  padding: 0 5%;
}
.ios-key {
  position: relative;
  flex: 1;
  min-width: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 43px;
  padding: 0;
  border: 0;
  border-radius: 9px;
  background: rgb(255 255 255 / 92%);
  color: #000000;
  font-family: inherit;
  font-size: 23px;
  font-weight: 400;
  box-shadow: 0 1px 0 rgb(0 0 0 / 14%);
  cursor: pointer;
}
/* Press callout: a plain rounded rectangle above the key (iOS 27). */
.ios-key[data-key]:not(.ios-key--fn):not(.ios-key--space)[data-pressed]::after {
  content: attr(data-key);
  position: absolute;
  bottom: calc(100% + 6px);
  left: 50%;
  z-index: 2;
  min-width: 46px;
  height: 52px;
  padding: 0 6px;
  border-radius: 12px;
  background: #ffffff;
  box-shadow: 0 4px 14px rgb(0 0 0 / 18%);
  font-size: 32px;
  line-height: 52px;
  text-align: center;
  transform: translateX(-50%);
  pointer-events: none;
}
.ios-key--fn {
  font-size: 17px;
}
.ios-key--fn:active,
.ios-key--fn[data-pressed],
.ios-key--space[data-pressed] {
  background: rgb(255 255 255 / 55%);
}
.ios-key--shift,
.ios-key--delete {
  flex: 1.32;
}
.ios-key--shift {
  margin-right: 8px;
}
.ios-key--delete {
  margin-left: 8px;
}
.ios-key--wide {
  flex: 2.4;
}
.ios-key--space {
  flex: 5;
}
.ios-key--blue {
  background: #0088ff;
  color: #ffffff;
}
.ios-key--blue:active,
.ios-key--blue[data-pressed] {
  background: #0070d6;
}
.ios-kb-foot--bare {
  height: 34px;
  padding: 0;
}
.ios-kb-foot {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  height: 75px;
  padding: 21px 26px 0;
  color: #5f6168;
}

/* ==================== ANDROID 15 GBOARD ==================== */
/* Sizes measured on the Android 16 emulator (Pixel 9, Gboard, 2026-12-11): toolbar 53 dp to the
   first key row, keys 47 dp every 59 dp, the hide-arrow foot 60 dp with the gesture strip;
   337 dp in all. */
.os-kb--android {
  /* The keyboard is as wide as the phone, so its letters can grow with it (owner, 2026-12-11:
     on a big phone like the S24 Ultra they looked small). 360 wide, the Galaxy S24, is the size
     the letters were set at: 17px there, about 19.5px on the 412-wide S24 Ultra. */
  container-type: inline-size;
  background: #e6efe2;
  font-family: "Roboto", "Google Sans", system-ui, sans-serif;
}
.gb-toolbar {
  display: flex;
  align-items: center;
  gap: 14px;
  height: 49px;
  padding: 0 14px;
  color: #43483f;
  border-top: 1px solid rgb(56 106 32 / 10%);
}
.gb-toolbar {
  justify-content: space-between;
}
.gb-tool-ico--faint {
  opacity: 0.45;
}
.gb-tool-gif {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
}
.gb-tool-ico {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  opacity: 0.82;
}
.gb-numpad {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
  padding: 4px 8px 4px;
}
.gb-nkey {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 44px;
  border: 0;
  border-radius: 22px;
  background: #ffffff;
  color: #1a1c19;
  font-size: 20px;
  font-weight: 400;
  cursor: pointer;
}
.gb-nkey:active,
.gb-nkey[data-pressed] {
  filter: brightness(0.94);
}
.gb-nkey--tonal {
  background: #d5e5ce;
  color: #153c0c;
  font-size: 17px;
}
/* The action key is tonal like Shift, not filled (measured, Gboard on Android 16). */
.gb-nkey--action {
  background: #d5e5ce;
  color: #153c0c;
}
.gb-nkey--phone small {
  margin-left: 8px;
  font-size: 11px;
  letter-spacing: 0.02em;
  color: #43483f;
}
.gb-qwerty {
  display: grid;
  gap: 12px;
  padding: 4px 6px 4px;
}
.gb-krow {
  display: flex;
  gap: 5px;
}
.gb-krow--inset {
  padding: 0 15px;
}
.gb-key {
  flex: 1;
  min-width: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 47px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: #ffffff;
  color: #1a1c19;
  font-size: 17px;
  cursor: pointer;
}
/* Letter press, measured on the Android 16 emulator (Gboard, 2026-12-11): the key empties to the
   keyboard's own fill with its letter faded, and a white 58dp circle carrying the letter floats one
   row up, 6dp above the key. */
.gb-key[data-key] {
  position: relative;
  font-size: max(17px, calc(100cqw * 17 / 360));
}
/* Shift and delete grow with the letters. */
.gb-key--tonal svg {
  width: max(17px, calc(100cqw * 17 / 360));
  height: max(17px, calc(100cqw * 17 / 360));
}
.gb-key[data-key][data-pressed] {
  background: transparent;
  color: rgb(26 28 25 / 32%);
  filter: none;
}
.gb-key[data-key][data-pressed]::after {
  content: attr(data-key);
  position: absolute;
  bottom: calc(100% + 6px);
  left: 50%;
  z-index: 2;
  width: 58px;
  height: 58px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 2px 8px rgb(0 0 0 / 22%);
  color: #1a1c19;
  font-size: max(21px, calc(100cqw * 21 / 360));
  line-height: 58px;
  text-align: center;
  transform: translateX(-50%);
  pointer-events: none;
}
.gb-key:active,
.gb-key[data-pressed] {
  filter: brightness(0.94);
}
.gb-key--tonal {
  flex: 1.35;
  background: #d5e5ce;
  color: #153c0c;
}
/* Small number hint at the top right of q–p. */
.gb-hint {
  position: absolute;
  top: 3px;
  right: 5px;
  font-size: 10px;
  line-height: 1;
  color: #43483f;
}
.gb-key--emoji {
  flex: 1;
  color: #1a1c19;
}.gb-key--pill {
  flex: 1.5;
  border-radius: 999px;
  background: #d5e5ce;
  color: #153c0c;
  font-size: 13px;
  font-weight: 600;
}
.gb-key--small {
  flex: 0.9;
  background: #d5e5ce;
  font-size: 15px;
}
/* Space is a plain key like the letters, no label; the action key is tonal (Android 16 Gboard). */
.gb-key--space {
  flex: 4.2;
}
.gb-key--action {
  flex: 1.6;
  border-radius: 999px;
  background: #d5e5ce;
  color: #153c0c;
}
/* Sits seamlessly above the 8px-from-bottom Gesture Pill with solid #e6efe2 down to 0px */
.gb-foot {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  height: 56px;
  padding: 20px 12px 0;
}
.gb-dismiss {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 26px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #43483f;
  cursor: pointer;
}
.gb-dismiss:active {
  background: rgb(56 106 32 / 10%);
}
</style>
