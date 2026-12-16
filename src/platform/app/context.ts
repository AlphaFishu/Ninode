import { inject, type Component, type ComputedRef, type InjectionKey, type Ref, type ShallowRef } from "vue";
import type {
  AppChrome,
  BaseData,
  DesignSystemAdapter,
  DeviceDef,
  LocaleDef,
  Localized,
  OperationOptions,
  OperationResult,
  PendingOperation,
  ProductPack,
  ProfileState,
  RouteId,
  SavedProject,
  ScenePlan,
  ScreenAction,
} from "./types";
import type { TransitionName } from "../engine/navigation/router";
import type { CacheResetScope } from "../engine/resets";
import type { SceneTab } from "../engine/scenarios/useScenePlanner";
import type { StorageFailure } from "../engine/storage";
import type { ResolvedRoute } from "../engine/packs";
import type { OsController } from "../os/os";

export type PreviewScaleMode = "fit" | "actual" | "height";

export interface ToastMessage {
  id: number;
  title: string;
  /** How long it stays before it fades away, in ms. A design system may draw this as a draining bar. */
  duration: number;
  /** A second line under the title, for what to do next (workbench toast only). */
  detail?: string;
  /**
   * "success" when the message confirms something went through; "error" when an action the person
   * just pressed failed (Pay, Check in): said where the eye is, the page left as it was (owner,
   * 2026-12-12). A design system colours each.
   */
  tone?: "success" | "error";
}

export interface ProjectListEntry {
  slug: string;
  name: string;
  product: string;
  base: string;
  pages: number;
  broken?: string;
  /** Ships inside a sample: an example, not the designer's own. */
  example?: boolean;
  /** Each page the project changed: a Master page it modified (fork) or a page it made (new). */
  changes?: { id: string; kind: "fork" | "new"; title: string }[];
  /** Its latest merge into Master, and every page any merge put there. */
  merged?: { at: string; pages: string[] } | null;
}

/** An app's own appearance setting. */
export type AppAppearance = "system" | "light" | "dark";

export interface StudioContext<TData extends BaseData = BaseData> {
  // Identity + Product extension helpers merged via prototype delegation
  pack: ProductPack<TData> & Record<string, unknown>;
  designSystem: DesignSystemAdapter;
  STUDIO_VERSION: string;

  // Navigation
  route: Ref<RouteId>;
  history: Ref<RouteId[]>;
  previousRoute: Ref<RouteId | null>;
  navigate: (route: RouteId, push?: boolean) => RouteId;
  back: () => boolean;
  returnToRoute: (route: RouteId) => RouteId;
  captureReturn: (name: string) => void;
  closeTo: (name: string) => RouteId;
  transitionName: Ref<TransitionName>;
  /** The page's name in the phone, in the app's language (the page may set its own). */
  routeTitle: ComputedRef<string>;
  /** The page's name in the studio around the phone: its registered title in the default language. */
  studioRouteTitle: ComputedRef<string>;
  routeChrome: ComputedRef<AppChrome>;
  /**
   * A screen whose look depends on its own state (a dark variant, say) can change its status bar
   * while it is showing. Pass null to drop it; it never outlives the screen that set it.
   */
  setPageChrome: (chrome: Partial<Pick<AppChrome, "light" | "lightIndicator" | "stickyHeader" | "scrollUnderStatus">> | null) => void;
  activeComponent: ComputedRef<Component | null>;
  isRoot: ComputedRef<boolean>;
  allRoutes: ComputedRef<ResolvedRoute[]>;
  dispatchAction: (action: ScreenAction) => void;
  markStepCompleted: (stepKey: string) => void;
  isStepCompleted: (stepKey: string) => boolean;

  // Data & Profile
  data: Ref<TData>;
  startingData: Ref<string>;
  startRoute: Ref<RouteId>;
  setStartRoute: (route: RouteId) => void;
  applyStartingData: (presetId: string) => void;
  editPreviewData: (mutate: (data: TData) => void) => void;
  importData: (jsonText: string) => { ok: boolean; error?: string };
  exportData: () => string;
  profile: Ref<ProfileState | null>;
  applyProfile: (profile: ProfileState) => void;
  profileLibrary: Ref<ProfileState[]>;
  saveProfile: (profile: ProfileState, asNew?: boolean) => ProfileState;

  // Operations
  runOperation: <TInput, TResult>(
    options: OperationOptions<TData, TInput, TResult>,
  ) => Promise<OperationResult<TInput, TResult>>;
  resolvePending: (id: string, succeeded: boolean) => OperationResult<unknown, unknown> | null;
  pendingOperations: ShallowRef<PendingOperation[]>;
  requestEpoch: Ref<number>;
  busy: ComputedRef<boolean>;
  latency: Ref<number>;
  fullscreenLoading: ComputedRef<boolean>;
  beginFullscreenLoading: () => () => void;
  /**
   * Epoch-bound wait for multi-step triggers or animations. Resolves true only if the user stayed
   * on the same state/route/branch; resolves false immediately if cancelled by navigation, reset,
   * branch switch or force-close. Use instead of raw setTimeout.
   */
  waitFor: (ms: number) => Promise<boolean>;

  // Conditions
  scenePlan: Ref<ScenePlan>;
  sceneScope: ComputedRef<string>;
  /**
   * The event condition sets the page in front lists in the Test panel: the ones its own code acts
   * on. For a product's page, what `scenarios.journeyScope` declares (held to that by check:packs);
   * for a page a project adds, what its code reads (owner, 2026-12-12).
   */
  pageConditionSets: ComputedRef<readonly string[]>;
  sceneJourney: ComputedRef<string>;
  pageScene: ComputedRef<string>;
  sectionScenes: ComputedRef<Record<string, string>>;
  chooseJourney: (outcomeId: string, scope?: string) => void;
  /** The pick in any condition set by its scope (a page's extra sets, see conditionSets). */
  conditionIn: (scope: string) => string;
  choosePage: (stateId: string, route?: RouteId) => void;
  setSectionScene: (slot: string, stateId: string, route?: RouteId) => void;
  resetSceneTab: (tab: SceneTab) => void;
  restoreScenePlan: (plan: unknown) => { ok: boolean; error?: string };
  designNotice: Ref<string | null>;

  // Presentation
  pagePresentation: Ref<string>;
  pageOwnsHomeIndicator: Ref<boolean>;
  publishPagePresentation: (presentation: string, ownsHomeIndicator: boolean) => void;
  /** Replaces the route title in the top bar until the next navigation (contact or listing name). */
  setPageTitle: (title: string | null) => void;
  pageReference: ComputedRef<string | null>;
  /**
   * Full page reference including the active view context (platform, device, locale, text size,
   * appearance, offline flag, secondary conditions and section states) for Copy page ID and
   * `npm run page-ref`.
   */
  pageReferenceFull: ComputedRef<string | null>;
  toast: Ref<ToastMessage | null>;
  showToast: (title: string, tone?: ToastMessage["tone"]) => void;
  /** Close the phone toast now (its close button). */
  dismissToast: () => void;
  studioToast: Ref<ToastMessage | null>;
  /** A workbench message, with an optional second line; `duration` (ms) is drawn as a draining bar. */
  showStudioToast: (title: string, options?: { detail?: string; duration?: number }) => void;
  /** Close the workbench toast now (its close button). */
  dismissStudioToast: () => void;

  // Sessions
  runFromStart: () => void;
  refreshPage: () => void;
  previousStep: () => boolean;
  canPreviousStep: ComputedRef<boolean>;
  clearCache: (scope?: CacheResetScope) => void;
  /**
   * Clears in-flight waits, pending operations, open sheets, toasts, OS banners/prompts and the
   * camera dot without resetting saved test data (used when crossing branches).
   */
  clearTransientState: () => void;
  runRevision: Ref<number>;
  suspendPreview: Ref<boolean>;
  setPreviewViewport: (el: Element | null) => void;

  // Projects
  projectId: Ref<string | null>;
  projectName: Ref<string>;
  projectList: Ref<ProjectListEntry[]>;
  /**
   * One item the studio asks the screen it just opened to show first (an id the screen knows),
   * set when the start page's View lands somewhere. Read once: a screen that has such items may
   * open on it, then sets this back to null. Nothing else in the app reads or keeps it.
   */
  arrivalFocus: Ref<string | null>;
  originalOnly: Ref<boolean>;
  /**
   * Compare side by side (owner, 2026-12-11): Master's phone beside the project's, following it.
   * The switch; `compareShown` says whether it shows now (in a project, its own pages showing).
   */
  comparing: Ref<boolean>;
  compareShown: ComputedRef<boolean>;
  /**
   * Comparing, and anything kept beside the phones (the workbench's console) would make them
   * smaller than the stage's height allows. Set by the phone's fit; the workbench reads it to step
   * aside (owner, 2026-12-11).
   */
  compareCrowded: Ref<boolean>;
  /**
   * Master's version of the page on screen, for the phone that follows: its page, top-bar
   * settings and title. `component` is null on a page the project added (Master has none).
   */
  masterScreen: ComputedRef<{ component: Component | null; chrome: AppChrome; title: string }>;
  snapshot: () => SavedProject;
  switchProject: (slug: string | null) => Promise<void>;
  saveProject: () => Promise<boolean>;
  storageNotice: Ref<StorageFailure | null>;
  registerProjectRoute: (route: {
    id: RouteId;
    title: Localized;
    component: Component;
    tab?: RouteId;
  }) => boolean;
  setProjectHooks: (hooks: {
    switchProject?: (slug: string | null) => Promise<void>;
    saveProject?: () => Promise<boolean>;
    resolveOverride?: (route: RouteId) => Component | null;
    onDataChanged?: () => void;
    /** The condition sets a page a project adds acts on; null for every other page. */
    pageConditions?: (route: RouteId) => readonly string[] | null;
    /** Runs the studio's arrival flow (`openStep`) when navigation starts from `location.hash`. */
    onHashNavigate?: (route: RouteId) => void;
  }) => void;

  // Locale, OS simulator, and device
  os: OsController;
  locale: ComputedRef<LocaleDef>;
  locales: readonly LocaleDef[];
  setLanguage: (id: string) => void;
  t: (text: string | Record<string, string>) => string;
  /**
   * The same text in the product's default language, whatever the phone shows: for the studio
   * around the phone (page names in lists, the panel), which never changes language with the app
   * (owner, 2026-12-12).
   */
  studioText: (text: string | Record<string, string>) => string;
  device: Ref<DeviceDef>;
  devices: readonly DeviceDef[];
  setDevice: (id: string) => void;
  textSize: Ref<string>;
  setTextSize: (id: string) => void;
  /**
   * The app's own appearance setting, as an app's settings screen offers it: follow the phone
   * ("system"), or always light or dark. Kept per app, like any app setting.
   */
  appAppearance: Ref<AppAppearance>;
  setAppAppearance: (choice: AppAppearance) => void;
  /**
   * What the app shows now: its own setting, else the phone's. Always "light" when the design
   * system has no dark colours, as a real app without dark mode stays light.
   */
  appearance: ComputedRef<"light" | "dark">;
  /** Whether the design system has dark colours at all (a settings screen hides the choice if not). */
  hasDarkAppearance: boolean;
  previewScaleMode: Ref<PreviewScaleMode>;
  previewHeight: Ref<number>;
  phoneScale: Ref<number>;
  /** The page name sits level above the phone only while Auto-fit would still show the phone at
   *  100% under it; otherwise it stands upright at the stage's left edge (owner, 2026-12-13). */
  pageNameOnTop: Ref<boolean>;

  // Cleanup
  dispose: () => void;
}

export const StudioKey: InjectionKey<StudioContext> = Symbol("NinodeStudio");
export const SheetPortalKey: InjectionKey<Ref<HTMLElement | null>> = Symbol("NinodeSheetPortal");
/** True inside the phone that follows (Master's, when comparing): what is there only shows, never acts. */
export const FollowingPhoneKey: InjectionKey<boolean> = Symbol("NinodeFollowingPhone");

export function useStudioContext<TData extends BaseData = BaseData>(): StudioContext<TData> {
  const ctx = inject(StudioKey);
  if (!ctx) {
    throw new Error("useStudioContext() must be called inside a component under StudioProvider.");
  }
  return ctx as unknown as StudioContext<TData>;
}
