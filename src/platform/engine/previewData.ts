import type { Ref } from "vue";
import type { BaseData } from "../app/types";
import { SCROLL_PINNED_END_ATTR } from "../app/AppBottomBar";

export interface ScrollSnapshot {
  element: Element;
  top: number;
  left: number;
  pinEnd?: boolean;
}

export interface PreviewDataEditor<TData extends BaseData> {
  editPreviewData: (mutate: (data: TData) => void) => void;
  getEditRevision: () => number;
}

function captureScrollPositions(viewport: Element | null): ScrollSnapshot[] {
  if (!viewport) return [];
  const snapshots: ScrollSnapshot[] = [];
  const collect = (el: Element) => {
    const pinEnd =
      typeof el.hasAttribute === "function" && el.hasAttribute(SCROLL_PINNED_END_ATTR);
    if (pinEnd || el.scrollTop !== 0 || el.scrollLeft !== 0) {
      snapshots.push({ element: el, top: el.scrollTop, left: el.scrollLeft, pinEnd });
    }
  };
  collect(viewport);
  if (typeof viewport.querySelectorAll === "function") {
    for (const child of viewport.querySelectorAll("*")) collect(child);
  }
  return snapshots;
}

function restoreScrollPositions(viewport: Element | null, snapshots: ScrollSnapshot[]) {
  if (!viewport) return;
  for (const snap of snapshots) {
    if (snap.element === viewport || viewport.contains(snap.element)) {
      snap.element.scrollTop = snap.pinEnd ? snap.element.scrollHeight : snap.top;
      snap.element.scrollLeft = snap.left;
    }
  }
}

function scheduleBeforePaint(callback: () => void) {
  if (typeof requestAnimationFrame === "function") {
    requestAnimationFrame(() => callback());
  } else {
    queueMicrotask(callback);
  }
}

/**
 * Edits the mounted product data in place while incrementing requestEpoch,
 * preserving surviving scroll offsets (scoped to viewport & edit revision),
 * and suppressing transition motion for the update frames.
 */
export function createPreviewDataEditor<TData extends BaseData>(deps: {
  data: Ref<TData>;
  bumpEpoch: () => number;
  getViewport?: () => Element | null;
  setSuspendMotion?: (suspended: boolean) => void;
  onMutated?: () => void;
}): PreviewDataEditor<TData> {
  let editRevision = 0;

  function editPreviewData(mutate: (data: TData) => void) {
    const revision = ++editRevision;
    const viewport = deps.getViewport?.() ?? null;
    const snapshots = captureScrollPositions(viewport);

    deps.bumpEpoch();
    deps.setSuspendMotion?.(true);

    mutate(deps.data.value);
    deps.data.value.updatedAt = new Date().toISOString();
    deps.onMutated?.();

    // Restore synchronously after mutation and again before next paint, guarded
    // by viewport identity and revision so late restores never affect a new page.
    restoreScrollPositions(viewport, snapshots);
    scheduleBeforePaint(() => {
      if (revision !== editRevision) return;
      const currentViewport = deps.getViewport?.() ?? null;
      if (viewport && currentViewport !== viewport) {
        deps.setSuspendMotion?.(false);
        return;
      }
      restoreScrollPositions(viewport, snapshots);
      deps.setSuspendMotion?.(false);
    });
  }

  return {
    editPreviewData,
    getEditRevision: () => editRevision,
  };
}
