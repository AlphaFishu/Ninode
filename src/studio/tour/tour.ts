import { reactive } from "vue";
import { readStored, writeStored } from "../../platform/engine/storage";

/**
 * The guided tour (owner, 2026-12-12): someone new lands on the start page with the tour's first
 * step, opens either of the author's samples from there and is walked through the studio, one lit spot at a time: a dark overlay with a hole cut
 * around the spot and a box beside it with Previous, Next and a close (Skip). A step that asks for a click can be
 * clicked, or Next clicks it for them. It ends back on the start page ("you can always start from
 * here"). Many people press Next instead of clicking (owner, 2026-12-13): then the Ninode Guide, a
 * green cursor with its name, flies in and clicks the step's own fixed spot for them, so every step
 * still shows what the click does. Never on the last step: copying the prompt is theirs to do. Typing "Start Ninode Tutorial" to the agent while the studio runs starts it again
 * (`npm run tour`, which tells the open studio tab). It is their first run until the tour is
 * finished or skipped once (owner, 2026-12-12): till then the studio opens on the start page with
 * the tour (`workspace.ts`). The tour always runs with the Console on and Show original off
 * (owner, 2026-12-12), so every step's spot is there.
 *
 * Steps point at the studio's own parts by stable selectors, never at a product's pages, so the
 * tour works on either sample the designer opens.
 */
export interface TourContext {
  /** Opens the Journey & Navigation panel. */
  openMap: () => void;
  /** Back to Build, where the phone and its panels are. */
  showBuild: () => void;
  /** The Console on and Show original off: how the tour shows the studio. */
  setUpStudio: () => void;
  /**
   * With no project open, opens the sample's project branch the start page's View opens (owner,
   * 2026-12-12: "i told you to select the project branch already"), however the designer got here.
   */
  openSampleProject: () => void;
  /** The page has something to try on the Console's Journey tab (`pageHasJourney`). */
  pageHasJourney: (route: string) => boolean;
}

export interface TourStep {
  id: string;
  /** What to light up: the hole spans every match that is found. */
  target: string[];
  title: string;
  body: string;
  /**
   * Whatever is lit is live (owner, 2026-12-12): a click on it does its real job and moves the tour
   * on. Next does that click for them with the tour's mouse: on `click`, else on what `pick` finds
   * (a spot that depends on the sample's screen). A step with neither only moves on.
   */
  click?: string;
  pick?: (ctx: TourContext) => HTMLElement | null;
  /** After the mouse's click, how long the tour stays so its result is seen (the phone). */
  linger?: number;
  /** A click on the spot only moves the tour on; the spot's own action does not run. */
  swallow?: boolean;
  /**
   * Any click on the spot moves the tour on, empty parts too (the phone: tapping it is trying it).
   * Otherwise only a click on something that does a job does (owner, 2026-12-12: a click on empty
   * space in the map or the Journey panel moved on).
   */
  anyClick?: boolean;
  /** Parts inside the spot that are not for this step: a click on one nudges, with this note. */
  block?: { selector: string; note: string };
  /** Brings the spot on screen (opens a panel or a menu). Called until the spot shows. */
  prepare?: (ctx: TourContext) => void;
  /** Runs once as the step opens, whether or not its spot is already there. */
  arrive?: (ctx: TourContext) => void;
  /** Previous from this step: puts back what this step's arrival opened. */
  undo?: () => void;
}

const MENU = ".studio-menu-panel:not(.studio-source-flyout):not(.studio-actions-flyout)";

/** The first match that shows on screen. */
function shown(selector: string, root: ParentNode = document): HTMLElement | null {
  for (const el of root.querySelectorAll<HTMLElement>(selector)) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight) return el;
  }
  return null;
}

/** On the phone: a tab not picked yet, inside the screen (Meridian's One way, Farnest's Design). */
function phoneTab(): HTMLElement | null {
  const viewport = document.querySelector(".studio-phone-column .device-scroll-viewport");
  if (!viewport) return null;
  const v = viewport.getBoundingClientRect();
  for (const el of viewport.querySelectorAll<HTMLElement>('[role="tab"]:not([aria-selected="true"])')) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.left >= v.left && r.right <= v.right && r.top >= v.top && r.bottom <= v.bottom) return el;
  }
  return null;
}

/** In the Console: another event condition, else a sheet preview, else another page state. */
function consolePick(): HTMLElement | null {
  const col = document.querySelector(".studio-test-column");
  if (!col) return null;
  return (
    shown(".studio-outcome-row:not(:has(input:checked))", col) ??
    [...col.querySelectorAll<HTMLElement>(".studio-branch-btn")][1] ??
    shown(".ui-segment:not(.ui-segment--active)", col)
  );
}

function openProjectMenu() {
  if (!document.querySelector(MENU)) document.querySelector<HTMLElement>(".studio-project-select")?.click();
}

/** The first step only runs when the tour is started again on purpose; it opens the sample. */
export const tourSteps: TourStep[] = [
  {
    id: "open-sample",
    target: [".sk3-apps"],
    click: ".sk3-app",
    title: "Welcome, this is your quick tour",
    body: "Click any sample app to see how Ninode Studio works.",
  },
  {
    id: "phone",
    target: [".studio-phone-column .device-stage-box"],
    // "You're on a copy": the phone shows the sample's project branch, never Master.
    arrive: (ctx) => ctx.openSampleProject(),
    prepare: (ctx) => ctx.showBuild(),
    anyClick: true,
    pick: phoneTab,
    linger: 900,
    // The title is the owner's words (2026-12-13).
    title: "This is a working app: swipe to scroll, or click and drag like a phone.",
    body: "Tap anything to try it. You're on a copy, so nothing can break.",
  },
  {
    id: "variants",
    target: ['[data-tour="project-variants"]'],
    // The arrows open a flow's steps: that is the next step's lesson (owner, 2026-12-12).
    block: { selector: ".studio-flow-drill", note: "The arrows come next. Click a card first." },
    // Next picks the first card: in both samples it opens a page with events to try in the
    // Console; other cards open pages whose Journey is empty (owner, 2026-12-13).
    pick: () => shown('[data-tour="project-variants"] .studio-flow-main'),
    arrive: (ctx) => ctx.openSampleProject(),
    prepare: (ctx) => {
      ctx.showBuild();
      ctx.openMap();
      ctx.openSampleProject();
    },
    title: "These are versions of one idea",
    body: "Click a card to see that version on the phone.",
  },
  {
    id: "master-map",
    target: ['[data-tour="master-steps"]'],
    click: '[data-tour="master-steps"]',
    prepare: (ctx) => {
      ctx.showBuild();
      ctx.openMap();
    },
    title: "This opens the whole app",
    body: "Click the arrow to see every page of the original app.",
  },
  {
    id: "map",
    target: [".studio-map-metro-card"],
    prepare: (ctx) => {
      ctx.showBuild();
      ctx.openMap();
      if (!document.querySelector(".studio-map-metro-card"))
        document.querySelector<HTMLElement>('[data-tour="master-steps"]')?.click();
    },
    undo: () => document.querySelector<HTMLElement>('.studio-map-head button[aria-label="All flows"]')?.click(),
    // The map's own header (the part picker and Overview) is not this step's (owner, 2026-12-12).
    block: { selector: ".studio-map-metro-head", note: "Pick a page in the map below." },
    // The next step tests logic, so the mouse jumps to the first page with events to try (Farnest's
    // Confirm and pay); never the page they are on ("You are here").
    pick: (ctx) => {
      const pages = [
        ...document.querySelectorAll<HTMLElement>(".studio-map-metro-card button.mm-node.screen:not(.here)"),
      ];
      return pages.find((el) => el.dataset.route && ctx.pageHasJourney(el.dataset.route)) ?? pages[0] ?? null;
    },
    title: "This is a map of every page",
    body: "Click any page and the phone jumps straight there.",
  },
  {
    id: "logic",
    target: [".studio-test-column"],
    prepare: (ctx) => {
      ctx.showBuild();
      ctx.setUpStudio();
    },
    pick: consolePick,
    // The phone's reaction is the lesson: the tour waits for it.
    linger: 1100,
    title: "This is where you test logic",
    body: "Switch the situation, like a different day or guest, to see how the app reacts.",
  },
  {
    id: "clear-cache",
    target: ['button[aria-label="Clear cache"]'],
    prepare: (ctx) => ctx.showBuild(),
    // Clicking it here only moves on: no clearing window pops up (owner, 2026-12-12).
    swallow: true,
    click: 'button[aria-label="Clear cache"]',
    title: "Clear interactive data",
    body: "Click it to undo what you did, like a used ticket or a booking, and start fresh.",
  },
  {
    id: "views",
    target: ['.ui-segmented[aria-label="Workspace view"]'],
    pick: () =>
      [...document.querySelectorAll<HTMLElement>('.ui-segmented[aria-label="Workspace view"] [role="radio"]')].find(
        (el) => el.textContent?.trim() === "Flows",
      ) ?? null,
    title: "These switch the view",
    body: "Click Flows to see every path at once, or Design System to see the app's parts.",
  },
  {
    id: "project-menu",
    target: [".studio-project-select"],
    click: ".studio-project-select",
    title: "This is your app and its copies",
    body: "Your original stays locked. Click to see the projects, the copies where you try ideas.",
  },
  {
    id: "create",
    target: [".studio-source-flyout .studio-import-row"],
    click: ".studio-source-flyout .studio-import-row",
    prepare: () => {
      openProjectMenu();
      document
        .querySelector(`${MENU} button[aria-haspopup="menu"]`)
        ?.dispatchEvent(new MouseEvent("mouseenter"));
    },
    title: "This is where your app comes in",
    body: "Click to bring in your own app. It gets a locked original and copies, just like this one.",
  },
  {
    // Back on the start page: the one step that gets them going (owner, 2026-12-12).
    id: "prompt",
    target: [".sk3-prompt"],
    // No guide here: copying the prompt is theirs to do, never done for them (owner, 2026-12-13).
    title: "This is how you get started",
    body: "Click Copy prompt, then paste it into your agent's chat. Your agent brings your app in.",
  },
];

/** Steps counted for "3/9": all but the one that opens the sample. */
export const tourCount = tourSteps.length - 1;
/** Past the last step: the closing window on the start page. */
export const TOUR_END = tourSteps.length;

export const tour = reactive({
  /** -1: no tour. 0..steps-1: that step. TOUR_END: the closing window. */
  step: -1,
  /** The Skip confirmation is open. */
  confirmingSkip: false,
});

/** Finished or skipped once: it does not come back on its own. */
export function tourDone() {
  return readStored<string>("tour") === "done";
}

/** Someone new: their first View of a sample starts the tour. */
export function markTourPending() {
  writeStored("tour", "pending");
}

/** A sample's View from the start page: starts the tour for someone new. */
export function beginTourAfterView() {
  if (tour.step === -1 && readStored<string>("tour") === "pending") tour.step = 1;
}

/** "Start Ninode Tutorial": on the start page, from the step that opens the sample. */
export function restartTour() {
  writeStored("tour", "pending");
  tour.confirmingSkip = false;
  tour.step = 0;
}

/** Previous: not before the first studio step (going back there would leave the app). */
export function previousTourStep() {
  if (tour.step <= 1 || tour.step >= TOUR_END) return;
  tourSteps[tour.step].undo?.();
  tour.step -= 1;
}

export function nextTourStep() {
  if (tour.step < 0) return;
  tour.step = Math.min(tour.step + 1, TOUR_END);
}

/** Done or skipped: it does not come back on its own. */
export function endTour() {
  writeStored("tour", "done");
  tour.confirmingSkip = false;
  tour.step = -1;
}
