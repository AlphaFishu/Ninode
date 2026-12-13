import { ref } from "vue";

export interface UpdateCheckState {
  status: "inactive" | "up-to-date" | "available" | "error";
  checkedAt?: string;
  installedVersion: string;
  latestVersion?: string;
  commit?: string;
  releaseUrl?: string;
  message?: string;
  dismissedForDay?: string | null;
}

const state = ref<UpdateCheckState | null>(null);

export function localCalendarDay(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function useReleaseUpdates() {
  async function refresh() {
    if (!import.meta.env.DEV) return;
    try {
      const response = await fetch("/__studio/updates", {
        headers: { "x-studio-request": "1" },
      });
      if (!response.ok) return;
      state.value = (await response.json()) as UpdateCheckState;
    } catch {
      // Quietly ignore when the local dev helper is unavailable.
    }
  }

  async function dismissForToday() {
    const today = localCalendarDay();
    if (state.value) {
      state.value = { ...state.value, dismissedForDay: today };
    }
    if (!import.meta.env.DEV) return;
    try {
      await fetch("/__studio/updates/dismiss", {
        method: "POST",
        headers: {
          "x-studio-request": "1",
          "content-type": "application/json",
        },
        body: JSON.stringify({ day: today }),
      });
    } catch {
      // Keep client-side dismissal for the active session.
    }
  }

  return { state, refresh, dismissForToday };
}
