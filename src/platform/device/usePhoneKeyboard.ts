import { nextTick, ref, type Ref } from "vue";
import type { StudioContext } from "../app/context";
import type { OsEnterKeyHint, OsKeyboardType } from "../os/os";

type TextInputEl = HTMLInputElement | HTMLTextAreaElement;

const TEXT_INPUT_TYPES = new Set([
  "text",
  "search",
  "email",
  "number",
  "tel",
  "url",
  "password",
]);

function isTextInput(el: EventTarget | null): el is TextInputEl {
  if (!el || !(el instanceof HTMLElement)) return false;
  if (el instanceof HTMLTextAreaElement) return !el.readOnly && !el.disabled;
  if (el instanceof HTMLInputElement) {
    const type = (el.type || "text").toLowerCase();
    return TEXT_INPUT_TYPES.has(type) && !el.readOnly && !el.disabled;
  }
  return false;
}

function inferKeyboardType(el: TextInputEl): OsKeyboardType {
  const explicit = el.dataset.osKeyboard;
  if (
    explicit === "number" ||
    explicit === "decimal" ||
    explicit === "email" ||
    explicit === "phone" ||
    explicit === "default"
  ) {
    return explicit;
  }
  const mode = (el.getAttribute("inputmode") || "").toLowerCase();
  if (mode === "decimal") return "decimal";
  if (mode === "tel") return "phone";
  if (mode === "numeric") return "number";
  if (mode === "email") return "email";
  if (el instanceof HTMLInputElement) {
    const type = (el.type || "").toLowerCase();
    if (type === "tel") return "phone";
    if (type === "number") return "number";
    if (type === "email") return "email";
  }
  return "default";
}

function inferEnterKeyHint(el: TextInputEl): OsEnterKeyHint {
  const hint = (el.getAttribute("enterkeyhint") || "").toLowerCase();
  if (
    hint === "next" ||
    hint === "search" ||
    hint === "send" ||
    hint === "go" ||
    hint === "done"
  ) {
    return hint;
  }
  if (el instanceof HTMLInputElement && el.type === "search") return "search";
  return "return";
}

/** Whether the field starts sentences with a capital (Shift on while empty). The field's own
 * autocapitalize wins; otherwise as measured on the phones (2026-12-11): addresses, links and
 * passwords never; a search field on iPhone yes, on Android no; any other text yes. */
function inferAutoCapitalize(el: TextInputEl, platform: "ios" | "android"): boolean {
  const own = (el.getAttribute("autocapitalize") || "").toLowerCase();
  if (own === "none" || own === "off") return false;
  if (own) return true;
  if (el instanceof HTMLTextAreaElement) return true;
  const type = (el.type || "text").toLowerCase();
  const mode = (el.getAttribute("inputmode") || "").toLowerCase();
  if (["email", "url", "password"].includes(type) || ["email", "url"].includes(mode)) return false;
  if (type === "search" || mode === "search") return platform === "ios";
  return true;
}

function dispatchInputValue(el: TextInputEl, nextValue: string) {
  const proto =
    el instanceof HTMLTextAreaElement
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
  if (setter) setter.call(el, nextValue);
  else el.value = nextValue;
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

export function usePhoneKeyboard(
  viewportRef: Ref<HTMLElement | null>,
  studio: StudioContext,
) {
  let activeInput: TextInputEl | null = null;
  let blurTimer: ReturnType<typeof setTimeout> | undefined;
  const canFocusPrev = ref(false);
  const canFocusNext = ref(false);

  function visibleInputs(): TextInputEl[] {
    if (!viewportRef.value) return [];
    return Array.from(
      viewportRef.value.querySelectorAll<TextInputEl>("input, textarea"),
    ).filter((node) => isTextInput(node) && node.offsetParent !== null);
  }

  function updateFieldNavFlags() {
    if (!activeInput) {
      canFocusPrev.value = false;
      canFocusNext.value = false;
      return;
    }
    const list = visibleInputs();
    const idx = list.indexOf(activeInput);
    canFocusPrev.value = idx > 0;
    canFocusNext.value = idx >= 0 && idx + 1 < list.length;
  }

  function scrollInputIntoView(el: TextInputEl) {
    if (el.closest("[data-page-bottom]")) return;
    void nextTick(() => {
      requestAnimationFrame(() => {
        el.scrollIntoView({ block: "center", behavior: "smooth" });
      });
    });
  }

  function onFocusIn(event: FocusEvent) {
    clearTimeout(blurTimer);
    if (!isTextInput(event.target)) return;
    activeInput = event.target;
    updateFieldNavFlags();

    studio.os.openKeyboard({
      type: inferKeyboardType(activeInput),
      enterKeyHint: inferEnterKeyHint(activeInput),
      autoCapitalize: inferAutoCapitalize(activeInput, studio.os.platform.value),
      multiline: activeInput instanceof HTMLTextAreaElement,
    });
    scrollInputIntoView(activeInput);
  }

  function onFocusOut() {
    clearTimeout(blurTimer);
    blurTimer = setTimeout(() => {
      const focused = document.activeElement;
      if (
        focused &&
        viewportRef.value?.contains(focused) &&
        isTextInput(focused)
      ) {
        return;
      }
      activeInput = null;
      canFocusPrev.value = false;
      canFocusNext.value = false;
      studio.os.closeKeyboard();
    }, 60);
  }

  function focusPrev() {
    if (!activeInput) return;
    const list = visibleInputs();
    const idx = list.indexOf(activeInput);
    if (idx > 0) list[idx - 1].focus();
  }

  function focusNext() {
    if (!activeInput) return;
    const list = visibleInputs();
    const idx = list.indexOf(activeInput);
    if (idx >= 0 && idx + 1 < list.length) list[idx + 1].focus();
  }

  function insertChar(char: string) {
    const el = activeInput;
    if (!el) return;
    const isNumberType = el instanceof HTMLInputElement && el.type === "number";
    if (isNumberType) {
      if (!/^[0-9.]$/.test(char)) return;
      if (char === "." && el.value.includes(".")) return;
      dispatchInputValue(el, el.value + char);
      return;
    }
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    const next = el.value.slice(0, start) + char + el.value.slice(end);
    dispatchInputValue(el, next);
    const caret = start + char.length;
    try {
      el.setSelectionRange(caret, caret);
    } catch {
      // ignore on input types without selection range support
    }
  }

  function backspace() {
    const el = activeInput;
    if (!el || !el.value.length) return;
    const isNumberType = el instanceof HTMLInputElement && el.type === "number";
    if (isNumberType) {
      dispatchInputValue(el, el.value.slice(0, -1));
      return;
    }
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    if (start !== end) {
      dispatchInputValue(el, el.value.slice(0, start) + el.value.slice(end));
      try {
        el.setSelectionRange(start, start);
      } catch {
        // ignore
      }
      return;
    }
    if (start <= 0) return;
    dispatchInputValue(el, el.value.slice(0, start - 1) + el.value.slice(end));
    try {
      el.setSelectionRange(start - 1, start - 1);
    } catch {
      // ignore
    }
  }

  function dismiss() {
    activeInput?.blur();
    activeInput = null;
    canFocusPrev.value = false;
    canFocusNext.value = false;
    studio.os.closeKeyboard();
  }

  // Return key, as on iOS and Android: Send submits and keeps the keyboard up (chat);
  // Search and Go submit and close it; Done closes it; Next moves on; Return in a
  // multi-line field adds a line. A synthetic Enter never submits a form, so submit directly.
  function triggerAction() {
    const el = activeInput;
    const hint = studio.os.keyboard.value.enterKeyHint;
    if (hint === "next" && canFocusNext.value) {
      focusNext();
      return;
    }
    if (el instanceof HTMLTextAreaElement && hint === "return") {
      insertChar("\n");
      return;
    }
    if (el)
      el.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
      );
    const form = el?.closest("form");
    if (form && (hint === "send" || hint === "search" || hint === "go"))
      form.requestSubmit();
    if (hint !== "send") dismiss();
  }

  // iOS and Android: tapping a control (send, a chip, a stepper) keeps the keyboard up and the
  // field focused; tapping empty space dismisses it, as most apps do.
  const CONTROLS = "button, a, [role='button'], select, summary";

  function dismissOnOutsideTap(event: PointerEvent) {
    if (!studio.os.keyboard.value.visible) return;
    const target = event.target as HTMLElement | null;
    if (!target) return;
    if (
      target.closest(
        `input, textarea, label, .os-kb, .os-gesture-bar, [data-keyboard-own], ${CONTROLS}`,
      )
    )
      return;
    dismiss();
  }

  /** Keeps focus in the field when a control is pressed (a browser would move it to the button). */
  function keepFocusOnControls(event: MouseEvent) {
    if (!studio.os.keyboard.value.visible) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest(CONTROLS) && !target.closest(".os-kb"))
      event.preventDefault();
  }

  return {
    canFocusPrev,
    canFocusNext,
    onFocusIn,
    onFocusOut,
    focusPrev,
    focusNext,
    insertChar,
    backspace,
    triggerAction,
    dismiss,
    dismissOnOutsideTap,
    keepFocusOnControls,
  };
}
