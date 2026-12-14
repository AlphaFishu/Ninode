import { computed, reactive } from "vue";

/** Heights a sheet snaps to: its content, half the screen, or full height. */
export type SheetDetent = "content" | "medium" | "large";

interface OpenSheet {
  dismissible: boolean;
  /** True when the top sheet floats inset above the home indicator (iOS partial/half-sheet). */
  floating?: boolean;
  close: () => void;
}

// Sheets open in the phone, newest last. shortcut: one module-level stack, one phone per window.
const stack = reactive<OpenSheet[]>([]);

export function registerSheet(entry: OpenSheet) {
  const item = reactive({ ...entry });
  stack.push(item);
  return {
    update: (patch: Partial<OpenSheet>) => Object.assign(item, patch),
    remove: () => {
      const i = stack.indexOf(item);
      if (i >= 0) stack.splice(i, 1);
    },
  };
}

/** Any sheet is open: the screen behind takes no input. */
export const sheetOpen = computed(() => stack.length > 0);

/** Top open sheet is floating above the home indicator over the dimmed scrim (iOS half-sheet). */
export const floatingSheetOpen = computed(() => Boolean(stack[stack.length - 1]?.floating));

/** System back (Android gesture, Escape): closes the top sheet first. True when a sheet took it. */
export function closeTopSheet(): boolean {
  const top = stack[stack.length - 1];
  if (!top) return false;
  if (top.dismissible) top.close();
  return true;
}

/** Dismiss every open sheet on the phone (branch switch, cache clear, force-close). */
export function closeAllSheets(): void {
  for (const entry of [...stack].reverse()) {
    try {
      entry.close();
    } catch {
      // ignore teardown errors from already-unmounting sheets
    }
  }
  stack.splice(0, stack.length);
}
