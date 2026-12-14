import type { Component } from "vue";
import type { JourneyDomain, JourneyScenario } from "./flowTypes";
import type { StudioContext } from "./context";
import type { IconRole } from "./iconRoles";

export type { IconRole } from "./iconRoles";

export type RouteId = string; // ^[a-z0-9][a-z0-9-]{0,79}$ ; project pages use p.<slug>.<page>

/** Plain text, or one text per locale id. */
export type Localized = string | Record<string, string>;

/** What a page emits. The kernel handles a few ids; the pack maps the rest. */
export interface ScreenAction {
  id: string;
  title?: string;
  payload?: Record<string, unknown>;
}

export interface DeviceDef {
  id: string;
  w: number;
  h: number;
  name: string;
  platform?: "ios" | "android";
  /** Corner radius of the display, in points. The phone's body follows it. */
  radius?: number;
  /** A phone with a home button and no Dynamic Island (iPhone SE): the time sits in the middle. */
  homeButton?: boolean;
  /**
   * The phone's own top safe area, in points, as the real phone reports it (iPhone 15: 59). It
   * wins over the design system's `device.safeTop`, which stays the value for phones without one.
   */
  safeTop?: number;
  /**
   * The phone's own bottom safe area, in points: the home-indicator strip a real phone keeps clear
   * (Face ID iPhones 34, iPhone SE 0, Android gesture navigation 24). It wins over the design
   * system's `device.safeBottom`.
   */
  safeBottom?: number;
  /**
   * How far the phone's body reaches past its display, in points, when it is not the default 12:
   * from the real body and display sizes (Pixel 10: 72.0 x 152.8 mm around a 65.0 x 145.9 mm
   * display = 22 on each side).
   */
  body?: { x: number; y: number };
  /**
   * The side buttons where this phone really has them: the body's height in mm, then each button's
   * side (seen from the front), distance from the top and length, in mm. Phones without it get a
   * generic layout for their platform.
   */
  buttons?: { mm: number; keys: readonly (readonly ["left" | "right", number, number])[] };
}

/** One lazily mounted family of the Design System catalog. */
export interface CatalogShard {
  id: string;
  label: string;
  /** In-app patterns and platform (OS) patterns are different design languages. */
  family?: "app" | "os";
  familyStart?: boolean;
  /** Element ids the sidebar and search can jump to. */
  anchors: string[];
  /** Space reserved until the shard is approached, then replaced by real layout. */
  estimatedHeight: number;
  load: () => Promise<{ default: Component }>;
}

/** Search entry: how a person would describe a component, not only its code name. */
/** Sidebar groups, in reading order. The last two belong to the OS record. */
export type CatalogGroupTitle =
  | "Foundations"
  | "Controls"
  | "Components"
  | "App patterns"
  | "OS patterns"
  | "OS parts"
  | "OS behaviours";

export interface CatalogConcept {
  anchor: string;
  name: string;
  looksLike: string;
  usedFor: string;
  aliases: string[];
  related?: string[];
  group?: CatalogGroupTitle;
}

export interface CatalogGroup {
  title: CatalogGroupTitle;
  links: readonly (readonly [anchor: string, label: string])[];
}

/** A public asset path (preferred: an SVG kept as SVG) or an inline SVG component. */
export type IconSource = string | Component;

export interface TextSizeStep {
  id: string;
  label: string;
  add: number;
  addSmall: number;
  line: number;
}

export interface DesignSystemAdapter {
  id: string; // ^[a-z0-9][a-z0-9-]{0,39}$, permanent
  name: string;
  /** Kept on this machine only, like ProductPack.localOnly: never part of a release. */
  localOnly?: boolean;
  version: string;
  device: {
    safeTop: number;
    safeBottom: number;
    navHeight: number;
    devices: readonly DeviceDef[];
    defaultDevice: string;
  };
  /** In-app navigation chrome drawn by the DS. OS status bar, home bar, keyboard and sheet mechanics belong to the platform. */
  chrome: {
    NavHeader: Component;
    TabBar?: Component;
  };
  /** Presentation primitives the kernel mounts for page states and operations. */
  presentation: {
    Sheet: Component;
    SheetActions: Component;
    ErrorPresentation: Component;
    FullscreenLoading: Component;
    Skeleton?: Component;
    Toast: Component;
  };
  /** Icons by role. The platform names roles; the DS supplies the artwork. */
  icons: Partial<Record<IconRole, IconSource>> & Record<string, IconSource | undefined>;
  /** The design contract: this DS's own foundations.json (see src/platform/app/foundations.ts). */
  foundations: Record<string, unknown>;
  /** Optional text-size steps when declared via text-size.json. */
  textSizeSteps?: readonly TextSizeStep[];
  /** text-size.json `smallBelow`: sizes under it grow by `addSmall`. */
  textSizeSmallBelow?: number;
  /** Where each catalog anchor sits in the Design System view's sidebar. */
  catalogNavigation: readonly CatalogGroup[];
  catalog: readonly CatalogShard[];
  catalogSearch: readonly CatalogConcept[];
  /** Root-relative folder of this DS's knowledge shards. */
  knowledge: string;
}

/**
 * What the Design System tab needs to show a record: a design system's catalog, or the OS's own
 * (src/platform/os/catalog). A design system adapter is one of these.
 */
export interface CatalogRecord {
  id: string;
  /** A design system's name is "{its product} Design System" ("Meridian Air Design System"),
   *  never "… UI"; shown whole everywhere (owner, 2026-12-11). */
  name: string;
  /** A design system has a version; the OS record says what it is instead. */
  version?: string;
  summary?: string;
  catalogNavigation: readonly CatalogGroup[];
  catalog: readonly CatalogShard[];
  catalogSearch: readonly CatalogConcept[];
}

export const defineDesignSystem = (adapter: DesignSystemAdapter) => adapter;

export interface LocaleDef {
  id: string;
  /** The language's own name, as its speakers write it ("Français"). */
  label: string;
  lang: string;
  /**
   * The country whose flag stands for this language in the studio's language switch, as a
   * two-letter code ("GB", "FR"). Left out: the region in `lang` ("fr-CA" gives CA), else the
   * country most tied to the language.
   */
  flag?: string;
}

export interface AppChrome {
  background?: string;
  headerBackground?: string;
  scrollUnderStatus?: boolean;
  /** Root screen has a locked sticky top header, so the status-bar area uses the sticky header's solid fill. */
  stickyHeader?: boolean;
  /** Root screen uses a large title that collapses into a solid sticky header on scroll, reserving the status-bar cap and driving --app-header-collapse (0..1). */
  collapsingHeader?: boolean;
  headerCollapseAt?: number;
  light?: boolean;
  lightIndicator?: boolean;
  headerSurface?: "filled" | "floating";
  /**
   * Pages that share one top bar and are steps of one task (a booking's Travellers, Seats, Extras,
   * Review) carry the same name here. Moving between them, forward or back, is a continuation, not
   * a new page: the bar stays still and only the content changes in place, with no slide.
   */
  continues?: string;
  /** Navigation presentation for non-root routes: horizontal "push", vertical "modal", or search-bar "expand" morph over blurred backdrop. */
  presentation?: "push" | "modal" | "expand";
}

export interface AppFlowRoute {
  id: RouteId;
  title: Localized;
  component: Component;
  chrome?: AppChrome | (() => AppChrome);
  /**
   * What the user sees when the app arrives on this page: an OS push, an app toast, or both
   * (Boarded, after the gate scan). Declared once, here. The real flow arrives with
   * `arrive(studio, route)` (`app/arrival.ts`), and the Journey tab's "Play Animation Again" plays the
   * same thing. Nothing, or null, when the arrival fires nothing.
   */
  arrival?(studio: StudioContext): ArrivalEffects | null | undefined;
  /**
   * What this page cannot show without, when the test data lacks it right now, as the thing it
   * needs in the designer's words ("a flight in Trips"); nothing when it can show. It reads only
   * the test data (never what the app has picked), so the studio can ask it of other starting data
   * without changing anything. A page whose template can draw nothing must declare it:
   * `npm run check:packs` refuses one that does not, so a jump never lands on a blank screen with
   * no way on (owner, 2026-12-13).
   */
  needs?(studio: StudioContext): string | null | undefined;
  /**
   * What the steps before this page hand it on the way here, done from the data at hand: Trips and
   * Flight details pick the flight Check-in works on. When a jump had to open the page the way a
   * flow that leads here opens, it runs this on the new data. It only picks from the data; it never
   * adds to it.
   */
  arrive?(studio: StudioContext): void;
}

/** What fires when a page arrives. Text is the product's, read from its data when it fires. */
export interface ArrivalEffects {
  /** An OS push (shown only when notifications are allowed and Do Not Disturb is off). */
  notification?: { title: string; body: string };
  /** The app's own toast. */
  toast?: { title: string; tone?: "success" };
}

/** A root screen is a tab. A product may have none (blank), one, or several. */
export interface RootScreen {
  id: RouteId;
  label: Localized;
  component: Component;
  chrome?: AppChrome | (() => AppChrome);
}

/** Routes are owned by a domain. The same list feeds runtime registration and the Flow Library. */
export interface FlowDomain {
  id: string;
  label: string;
  description: string;
  entry: RouteId;
  sourceFeature: string;
  routes: readonly AppFlowRoute[];
}

export interface FeatureEntry {
  id: string;
  screen: RouteId;
  label: Localized;
  route: RouteId;
}

/* ----- Data ----- */
export interface BaseData {
  updatedAt: string;
  profile?: ProfileState;
}

export interface DataField {
  key: string;
  label: string;
  kind: "integer" | "decimal" | "text" | "flag" | "choice";
  choices?: readonly { id: string; label: string }[];
  min?: number;
  max?: number;
  group?: string;
}

export interface DataModel<TData extends BaseData> {
  presets: readonly { id: string; name: string; description: string }[];
  create(presetId: string): TData;
  validate(input: unknown): { data?: TData; error?: string };
  clearInteractions(data: TData): TData;
  fields: readonly DataField[];
}

export interface CapabilityDef {
  key: string;
  label: string;
  kind: "flag" | "choice";
  choices?: readonly { id: string; label: string }[];
  group?: string;
}

export interface ProfileState {
  id: string;
  name: string;
  capabilities: Record<string, string | boolean>;
  values?: Record<string, number | string>;
}

export interface ProfileModel<TData extends BaseData> {
  capabilities: readonly CapabilityDef[];
  valueFields: readonly string[];
  presets: readonly ProfileState[];
  defaultPreset: string;
  apply(data: TData, profile: ProfileState): void;
}

/* ----- Conditions ----- */
export interface SceneChoice {
  id: string;
  label: string;
  detail?: string;
  group?: string;
  disabled?: boolean;
  /**
   * Event conditions only: what this condition cannot act without, when the test data lacks it
   * right now ("Boarding: a flight today" with no flight booked); nothing when it can act. As with
   * a trigger, the Test panel then shows `reason` on the row, greys it, and lists `ways` under one
   * "Fix" menu; taking a way also picks the condition. While it cannot act it is never in effect:
   * the first condition of its set that can act is, and carries the check (owner, 2026-12-12).
   */
  needs?(studio: StudioContext): TriggerNeed | null | undefined;
}

export type TriggerKind =
  | "update"
  | "next-page"
  | "system-sheet"
  | "timer"
  | "external-return"
  | "app-wide";

export type ConditionMode = "outcome" | "context";

export interface ScenarioBranch {
  id: string;
  label: string;
  /** Display text only. It does not navigate. */
  target: string;
  icon?: "input" | "warning" | "popup";
  /**
   * Triggers only: true when it takes the journey to another page (listed under "Next page trigger").
   * Left out, the trigger updates the page you are on ("Page update trigger").
   */
  opensPage?: boolean;
  /**
   * Explicit trigger category for the Journey panel:
   * - "update": live update on the current page
   * - "next-page": moves the journey to another page
   * - "system-sheet": system-triggered half-sheet, promo, notice or alarm (not user-opened filter pickers)
   * - "timer": countdown expiry, hold timeout or lifecycle step progression
   * - "external-return": return from a third-party/OS flow (3DS bank check, OAuth, in-app browser)
   * - "app-wide": event that can fire from any screen (push tap, deep link, session expiry)
   */
  triggerKind?: TriggerKind;
  /** Condition groups only: true when this option is the one in effect (shows a check). */
  active?(studio: StudioContext): boolean;
  /**
   * Triggers only: what this trigger cannot run without, when it is missing right now; nothing
   * when it can run. The workbench then shows `reason` on the card, does not run it, and lists
   * `ways` to get what is missing under one "Fix" menu.
   * A trigger must never stop quietly or explain itself with an app message: declare it here.
   * (The workbench also watches every run and reports one after which the phone did nothing.)
   */
  needs?(studio: StudioContext): TriggerNeed | null | undefined;
  run(studio: StudioContext): void | Promise<void>;
}

export interface TriggerNeed {
  /** Shown on the card, in the designer's words: "Needs a flight in Trips". */
  reason: string;
  /**
   * Ways to get what is missing, best first. Give both kinds when both exist: one that supplies
   * it now without leaving the page, and the page of the app where a user would get it.
   */
  ways?: readonly TriggerWay[];
}

export type TriggerWay =
  /** Done now, on this page: "Add a flight now". */
  | { label: string; run(studio: StudioContext): void | Promise<void> }
  /** The page where the app itself gives it: "Book one", going to Home. */
  | { label: string; goTo: RouteId };

export interface ScenarioBranchGroup {
  label: string;
  when?(studio: StudioContext): boolean;
  defaultPage?(studio: StudioContext): void;
  /**
   * "trigger" (default): an outside event that moves or updates the journey; drawn with a connector arrow.
   * "condition": a choice that changes how this page behaves and never leaves it; no arrow.
   * "system-sheet" | "timer" | "external-return" | "app-wide": typed trigger group kinds.
   */
  kind?: "trigger" | "condition" | "system-sheet" | "timer" | "external-return" | "app-wide";
  branches: readonly ScenarioBranch[];
}

export interface ScenarioModel {
  /**
   * The event condition set this page acts on, or "" when it acts on none. Only the page whose
   * own code acts on the pick gets it: the page that runs the operation reading it (Pay on Review
   * and pay) or draws from it (Home's travel-day card). Never the pages leading there: the pick is
   * kept for the whole session, so it still holds when that page is reached (owner, 2026-12-12).
   * `npm run check:packs` refuses a page that lists a set its code never acts on.
   */
  journeyScope(route: RouteId): string;
  /**
   * Optional list of all independent condition sets a page acts on (e.g. a screen with two
   * separate actions such as Apply Promo and Pay). Falls back to `journeyScope(route)`.
   */
  journeyScopes?(route: RouteId): readonly string[];
  journeyChoices(scope: string): readonly SceneChoice[];
  /**
   * More condition sets on a page, beside its main one: each a scope of its own, answered by
   * journeyChoices, with its own single pick. "What the camera sees" and "how the read goes" on a
   * scanner are two sets; one pick in each. The same rule: only sets this page acts on.
   */
  conditionSets?(scope: string): readonly string[];
  /**
   * Separates passive post-tap action outcomes ("outcome", default: takes effect only when the
   * user taps an action) from live world/context switches ("context": changes the screen right
   * away, such as camera target or travel-day mode).
   */
  conditionMode?(scope: string): ConditionMode;
  pageStates(route: RouteId): readonly SceneChoice[];
  sectionSlots(route: RouteId): readonly { slot: string; label: string }[];
  pageData(route: RouteId): { fields: readonly string[]; capabilities: readonly string[] };
  /** One or more trigger/condition groups per route (a page may declare several). */
  branches: Record<RouteId, ScenarioBranchGroup | readonly ScenarioBranchGroup[]>;
  /**
   * Triggers that can fire from anywhere in the app (OS push tap, deep link, session expiry,
   * background live update), shown on the Journey tab independently of the active route.
   */
  appTriggers?: readonly ScenarioBranchGroup[];
  /**
   * User-tappable picker/filter sheet previews (shown in Test > 2 State so they never occupy
   * `branches[route]` or crowd out real Journey triggers). System-triggered half-sheets (promos,
   * notices, alarms) stay in `branches` / `appTriggers` with kind "system-sheet".
   */
  sheetPreviews?: Record<RouteId, ScenarioBranchGroup>;
}

/* ----- Page references ----- */
export interface PageRegistration {
  id: string;
  entryCode: number;
  route: RouteId;
  flow: string;
  file: string;
}

export interface PageReferenceModel {
  registry: { version: 1; pages: PageRegistration[] };
  presetCodes: Record<string, number>;
  stateCodes: Record<string, number>;
  journeyCodes: Record<string, number>;
  presentationCodes: Record<string, number>;
  flag?: { name: string; read(studio: StudioContext): boolean };
}

/** A larger Test > Data module: a short report plus a Set up modal. */
export interface DataModule {
  id: string;
  label: string;
  routes: readonly RouteId[];
  Report: Component;
  Setup: Component;
}

export interface ProductPack<TData extends BaseData = BaseData> {
  id: string; // ^[a-z0-9][a-z0-9-]{0,39}$, permanent
  name: string;
  /** How the app appears on the phone's home screen: a square full-bleed image (the phone rounds
   *  it) and the short name under it. Without these the home screen shows a letter tile.
   *  `androidImage` is for art drawn to the iOS outline (a lit rim, say) that Android's round mask
   *  would cut; Android uses `image` when it is not set. */
  appIcon?: { image: string; androidImage?: string; label?: string };
  /** A sample that ships with the studio to show what it does, not a product being built. */
  sample?: boolean;
  /** A sample's author on why it exists and how it may be used, in their words; the studio shows
   *  it beside the samples (owner, 2026-12-11). */
  sampleNote?: string;
  /**
   * Kept on this machine for the owner's own reference or comparison: never part of a release.
   * The release inventory and a build leave out this product's folder, pictures, notes and projects.
   */
  localOnly?: boolean;
  version: string;
  designSystem: string;
  locales: readonly LocaleDef[];
  rootScreens: readonly RootScreen[];
  homeRoute: RouteId;
  domains: readonly FlowDomain[];
  featureRoutes: readonly AppFlowRoute[];
  featureEntries: readonly FeatureEntry[];
  entrySlots: readonly RouteId[];
  data: DataModel<TData>;
  profile?: ProfileModel<TData>;
  scenarios: ScenarioModel;
  journeys: readonly JourneyDomain[];
  overviewJourney?: JourneyScenario;
  pageReferences: PageReferenceModel;
  actions?(studio: StudioContext, action: ScreenAction): boolean;
  extend?(studio: StudioContext): Record<string, unknown>;
  dataModules?: readonly DataModule[];
  /**
   * The app's own picks that live outside the test data (the flight opened, the listing picked).
   * `clear` empties them; `save` and `restore` let the studio keep them per branch, so Master and
   * each project come back with their own (owner, 2026-12-13). `sessionStateOf` in
   * `platform/app/sessionState.ts` makes all three from the app's reactive session object.
   */
  sessionState?: { clear(): void; save?(): unknown; restore?(saved: unknown): void };
  knowledge: string;
}

export const definePack = <TData extends BaseData>(pack: ProductPack<TData>) => pack;

export interface ScenePlan {
  journeys: Record<string, string>;
  pages: Record<string, string>;
  sections: Record<string, Record<string, string>>;
}

export interface SavedProject {
  schema: 1;
  startRoute: RouteId;
  startingData: string;
  featureEnabled: boolean;
  data: BaseData;
  conditions: ScenePlan;
}

export interface PendingRecord {
  id: string;
  scope: string;
  label?: string;
  createdAt?: string;
  meta?: Record<string, unknown>;
}

export interface PendingOperation<TInput = unknown, TResult = unknown> {
  id: string;
  scope: string;
  record: PendingRecord;
  input: TInput;
  resolved: boolean;
  canApply: (data: BaseData, input: TInput) => true | string;
  apply: (data: BaseData, input: TInput) => TResult;
  onResult?: (outcome: OperationResult<TInput, TResult>) => void;
}

export interface OperationResult<TInput = unknown, TResult = unknown> {
  outcome: string;
  status: "applied" | "blocked" | "failed" | "pending" | "cancelled";
  input: TInput;
  result?: TResult;
  reason?: string;
  pendingId?: string;
}

export interface OperationOptions<TData extends BaseData, TInput, TResult> {
  scope: string;
  capture: () => TInput;
  canApply?: (data: TData, input: TInput) => true | string;
  apply: (data: TData, input: TInput) => TResult;
  pending?: (data: TData, input: TInput) => PendingRecord;
  onResult?: (outcome: OperationResult<TInput, TResult>) => void;
  latencyMs?: number;
  /** Set true only for purely local actions that work while the simulated phone is offline. */
  offlineOk?: boolean;
}

export type PageSurface = "none" | "section" | "list" | "sheet" | "page";

export interface PageSurfacePolicy {
  surface: PageSurface;
  blocksContent: boolean;
  hidesContent: boolean;
}
