import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import { conditionReads } from "../../platform/app/conditionReads";
import type { ProjectListEntry, StudioContext } from "../../platform/app/context";
import { readStored, writeStored } from "../../platform/engine/storage";
import type { SavedProject } from "../../platform/app/types";
import {
  fetchProject,
  fetchProjects,
  ProjectApiError,
  renameProject,
  saveProjectSetup,
  type ProjectDocument,
} from "./api";
import { announceArrival, takeArrival, takeLanding } from "./arrival";
import { chartOf, flowForProject, type ProjectFlowDoc } from "./flows";
import { chooseStep, firstRouteNode } from "../flows/currentStep";
import { projectOverride, projectPageSource, projectPagesIndex } from "./pages";
import { isNoSaveBrowser, saveSetupQuietly } from "./setup";

export function useProjects(studio: StudioContext) {
  const activeDoc = ref<ProjectDocument | null>(null);
  // Archived projects of this source, for the project menu's Archived list.
  const archivedProjects = ref<ProjectListEntry[]>([]);
  const setupRev = ref<string | null>(null);
  const projectRev = ref<string | null>(null);
  const saveStatus = ref<string>("");
  /** The save failed even after a quiet retry: the workbench shows one line with Refresh. */
  const saveFailed = ref(false);
  const noSave = isNoSaveBrowser();

  const canSave = computed(() => import.meta.env.DEV && Boolean(studio.projectId.value));
  const gitRevision = computed(() => activeDoc.value?.gitRevision ?? null);
  const projectFlowDoc = computed<ProjectFlowDoc>(() =>
    activeDoc.value ? flowForProject(activeDoc.value) : { schema: 1, flows: [] },
  );

  const sandboxScope = `${studio.pack.id}:sandbox`;
  // The project last worked in for this product ("none": Master, chosen on purpose).
  const lastProjectScope = `${studio.pack.id}:lastProject`;
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  let applyingRemote = false;

  // Register project new pages of every project once at setup.
  const registerRoute = (
    studio as unknown as {
      __registerProjectRoute?: (entry: {
        id: string;
        title: string;
        component: unknown;
        tab?: string;
      }) => boolean;
    }
  ).__registerProjectRoute;

  for (const page of projectPagesIndex.newPages.values()) {
    registerRoute?.({
      id: page.id,
      title: page.name
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" "),
      component: page.component,
    });
  }
  for (const collision of projectPagesIndex.collisions) {
    studio.showStudioToast(collision);
  }

  function applySetupToRuntime(setup: SavedProject | null) {
    if (!setup) return;
    applyingRemote = true;
    try {
      studio.applyStartingData(setup.startingData);
      studio.setStartRoute(setup.startRoute);
      studio.importData(JSON.stringify(setup.data));
      studio.restoreScenePlan(setup.conditions);
    } finally {
      applyingRemote = false;
    }
  }

  /** Master's own test, kept for the app: with no project open, and on Master's side inside one. */
  function saveSandbox() {
    if (noSave || applyingRemote || onProjectSide()) return;
    writeStored(sandboxScope, studio.snapshot(), {
      onFailure: (failure) => {
        studio.storageNotice.value = failure;
      },
    });
  }

  async function saveCurrentProjectSetup(): Promise<boolean> {
    const slug = studio.projectId.value;
    if (!slug || noSave || !import.meta.env.DEV) return false;
    const localSetup = studio.snapshot();
    saveStatus.value = "Saving…";
    const result = await saveSetupQuietly(
      (baseRev) => saveProjectSetup(slug, localSetup, baseRev),
      async () => (await fetchProject(slug)).revs.setup,
      setupRev.value,
    );
    if (studio.projectId.value !== slug) return false; // switched project meanwhile: stale
    if (result.ok) {
      setupRev.value = result.rev;
      saveStatus.value = "Saved";
      return true;
    }
    saveStatus.value = "Save failed";
    saveFailed.value = true;
    return false;
  }

  function scheduleAutosave() {
    if (noSave || applyingRemote) return;
    if (!onProjectSide()) {
      saveSandbox();
      return;
    }
    if (!import.meta.env.DEV) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      void saveCurrentProjectSetup();
    }, 500);
  }

  // --- Each branch keeps its own test (owner, 2026-12-13) ---------------------------------------
  // Master and each project are branches. Each keeps its own test: the test data and its starting
  // data, the start page, the conditions and the app's own picks (the flight opened). Leaving a
  // branch keeps its test as it was left; coming back restores it; nothing of one ever shows in
  // another. Inside a project, Master's side (its row, its arrow, its flows' list) is the Master
  // branch: the same test Master has with no project open, never the project's. "Show original" is
  // not a way across: it compares one moment of the project on both sides, so it keeps the test.
  // Kept on disk as before (Master's in this browser, a project's in its setup.json); the app's
  // picks, and the whole test in a ?nosave browser, are kept for the session.
  interface BranchTest {
    setup: SavedProject | null;
    picks?: unknown;
  }
  // Bounded LRU cache (always keeps "master" + most recent projects) so switching branches over a
  // long session never grows RAM unboundedly (owner, 2026-12-14).
  const MAX_KEPT_BRANCHES = 6;
  const kept = new Map<string, BranchTest>();
  let crossing = false;

  /** The project's own side is showing (not Master's side of it, not Master). */
  function onProjectSide() {
    return Boolean(studio.projectId.value) && !studio.originalOnly.value;
  }
  function branchOf(slug: string | null, masterSide: boolean) {
    return slug && !masterSide ? `project:${slug}` : "master";
  }

  /** Keeps the test of the branch being left, as it is now, bounded by LRU cap. */
  function keepBranch(key: string) {
    if (kept.has(key)) kept.delete(key);
    kept.set(key, { setup: studio.snapshot(), picks: studio.pack.sessionState?.save?.() });
    while (kept.size > MAX_KEPT_BRANCHES) {
      const oldest = [...kept.keys()].find((k) => k !== "master" && k !== key);
      if (!oldest) break;
      kept.delete(oldest);
    }
  }

  /** Drop cached session snapshots for projects that were archived or removed. */
  function pruneKeptBranches(validSlugs: Set<string>) {
    for (const key of [...kept.keys()]) {
      if (key === "master") continue;
      const slug = key.slice("project:".length);
      if (!validSlugs.has(slug)) kept.delete(key);
    }
  }

  /**
   * The test a branch comes back with. On disk is the truth when saving is on (an agent may have
   * changed it meanwhile); the session's copy otherwise. The app's picks always come from the
   * session.
   */
  function testOf(key: string, onDisk: SavedProject | null): BranchTest {
    const session = kept.get(key);
    return { setup: noSave ? (session?.setup ?? onDisk) : (onDisk ?? session?.setup ?? null), picks: session?.picks };
  }

  /** Puts a branch's test in place. A branch never opened starts as the app does: its defaults. */
  function restoreBranch(test: BranchTest) {
    if (test.setup) {
      applySetupToRuntime(test.setup);
    } else {
      applyingRemote = true;
      try {
        // The app's default profile first: fresh data is made with the profile in place.
        const profiles = studio.pack.profile;
        const profile = profiles?.presets.find((item) => item.id === profiles.defaultPreset) ?? profiles?.presets[0];
        if (profile) studio.applyProfile(profile);
        const first = studio.pack.data.presets[0]?.id;
        if (first) studio.applyStartingData(first);
        studio.setStartRoute(studio.pack.homeRoute);
        studio.restoreScenePlan({ journeys: {}, pages: {}, sections: {} });
      } finally {
        applyingRemote = false;
      }
    }
    if (test.picks !== undefined && studio.pack.sessionState?.restore) {
      studio.pack.sessionState.restore(test.picks);
    } else {
      studio.pack.sessionState?.clear();
    }
  }

  /** Crossing between a project and Master's side of it: keep the one left, restore the other. */
  watch(
    () => studio.originalOnly.value,
    (toMaster, fromMaster) => {
      const slug = studio.projectId.value;
      if (crossing || !slug || toMaster === fromMaster) return;
      clearTimeout(saveTimer);
      const leaving = branchOf(slug, fromMaster);
      keepBranch(leaving);
      studio.clearTransientState();
      if (leaving !== "master" && !noSave && import.meta.env.DEV) {
        // The project's test as it was left goes to its setup.json now, not half a second later.
        const left = kept.get(leaving)!.setup!;
        void saveSetupQuietly(
          (baseRev) => saveProjectSetup(slug, left, baseRev),
          async () => (await fetchProject(slug)).revs.setup,
          setupRev.value,
        ).then((result) => {
          if (result.ok) setupRev.value = result.rev;
        });
        if (activeDoc.value) activeDoc.value = { ...activeDoc.value, setup: left };
      }
      const arriving = branchOf(slug, toMaster);
      restoreBranch(
        testOf(
          arriving,
          arriving === "master" ? readStored<SavedProject>(sandboxScope) : (activeDoc.value?.setup ?? null),
        ),
      );
    },
    { flush: "sync" },
  );

  /** Reads the list again; false when the server could not be asked. */
  async function refreshProjectList(): Promise<boolean> {
    if (!import.meta.env.DEV) {
      studio.projectList.value = [];
      archivedProjects.value = [];
      return false;
    }
    try {
      const response = await fetchProjects();
      studio.projectList.value = response.projects.filter(
        (item) => item.product === studio.pack.id,
      );
      pruneKeptBranches(new Set(studio.projectList.value.map((item) => item.slug)));
      archivedProjects.value = (response.archived ?? []).filter(
        (item) => item.product === studio.pack.id,
      );
      return true;
    } catch {
      studio.projectList.value = [];
      archivedProjects.value = [];
      return false;
    }
  }

  /** The address names the open project, so a refresh comes back to it. */
  function writeProjectToAddress(slug: string | null) {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (slug) url.searchParams.set("project", slug);
    else url.searchParams.delete("project");
    window.history.replaceState(window.history.state, "", url);
  }

  /**
   * Arriving (see `arrival.ts`): the phone opens the app at the place's start, from the top, and
   * the pane starts fresh there. A place with no start of its own starts on the app's Home.
   */
  function arrive(slug: string | null, start: SavedProject["startRoute"] | undefined) {
    if (!start) studio.setStartRoute(studio.pack.homeRoute);
    studio.os.openApp();
    studio.runFromStart();
    // The start page's View starts the flow its picture shows, as picking it in the pane does, on
    // its first screen with nothing behind it.
    const asked = takeLanding();
    studio.arrivalFocus.value = null;
    const flow = slug ? projectFlowDoc.value.flows.find((item) => item.id === asked?.flowId) : undefined;
    if (flow) {
      const line = chartOf(flow, "project:");
      line.start?.(studio);
      const entry = firstRouteNode(line);
      if (entry?.route) {
        chooseStep(line.id, entry.id, entry.route);
        studio.navigate(entry.route, false);
        studio.arrivalFocus.value = asked?.focus ?? null;
      }
    }
    announceArrival(slug, flow?.id ?? null);
  }

  /**
   * Opening a place is an arrival. `keepPage`: coming back after a refresh instead; the place
   * opens around the page the phone is on.
   */
  async function switchProject(slug: string | null, { keepPage = false } = {}) {
    const page = studio.route.value;
    // The branch being left keeps its test (Master included, so its in-session picks and ?nosave
    // state survive crossing to a project and back); pending project saves flush before leaving.
    const leaving = branchOf(studio.projectId.value, studio.originalOnly.value);
    if (!keepPage) {
      keepBranch(leaving);
      if (onProjectSide() && saveTimer !== undefined) {
        clearTimeout(saveTimer);
        await saveCurrentProjectSetup();
      }
      studio.clearTransientState();
    }
    writeProjectToAddress(slug);
    clearTimeout(saveTimer);
    saveStatus.value = "";
    crossing = true;
    studio.originalOnly.value = false;
    crossing = false;

    if (!slug) {
      writeStored(lastProjectScope, "none");
      studio.projectId.value = null;
      studio.projectName.value = `${studio.pack.name} Master`;
      activeDoc.value = null;
      setupRev.value = null;
      projectRev.value = null;
      const master = testOf("master", readStored<SavedProject>(sandboxScope));
      restoreBranch(master);
      if (!keepPage) arrive(null, master.setup?.startRoute);
      return;
    }

    if (!import.meta.env.DEV) return;
    try {
      const doc = await fetchProject(slug);
      activeDoc.value = doc;
      studio.projectId.value = doc.slug;
      studio.projectName.value = doc.project.name;
      setupRev.value = doc.revs.setup;
      projectRev.value = doc.revs.project;
      writeStored(lastProjectScope, doc.slug);

      // Give registered project pages their title from project.json, and the tab a page stands in for.
      for (const page of doc.project.pages) {
        if (page.kind === "new" && (page.title || page.tab)) {
          const discovered = projectPagesIndex.newPages.get(page.id);
          if (discovered) {
            registerRoute?.({
              id: page.id,
              title: page.title ?? studio.studioText(studio.allRoutes.value.find((r) => r.id === page.id)?.title ?? page.id),
              component: discovered.component,
              tab: page.tab,
            });
          }
        }
      }

      const own = testOf(`project:${doc.slug}`, doc.setup);
      restoreBranch(own);
      if (keepPage) {
        if (studio.route.value !== page) studio.navigate(page, true);
      } else {
        arrive(doc.slug, own.setup?.startRoute);
      }
    } catch (error) {
      writeProjectToAddress(null);
      studio.showStudioToast(
        error instanceof Error ? error.message : `Could not open project "${slug}".`,
      );
    }
  }

  async function renameCurrentProject(nextName: string) {
    const slug = studio.projectId.value;
    if (!slug || !import.meta.env.DEV) return;
    try {
      const res = await renameProject(slug, nextName, projectRev.value);
      projectRev.value = res.rev;
      studio.projectName.value = nextName;
      if (activeDoc.value) {
        activeDoc.value = {
          ...activeDoc.value,
          project: { ...activeDoc.value.project, name: nextName },
        };
      }
      await refreshProjectList();
      studio.showStudioToast(`Renamed to "${nextName}"`);
    } catch (error) {
      studio.showStudioToast(
        error instanceof Error ? error.message : "Could not rename project.",
      );
    }
  }

  // A page the project adds is unknown to the product, so the Test panel lists the condition sets
  // its own code acts on, read from it the first time it shows; one that reads the page's own set
  // (sceneJourney) gets the set of the tab it stands in for (owner, 2026-12-12).
  const MAX_PAGE_READS = 64;
  const addedPageReads = reactive(new Map<string, { sets: string[]; ownSet: boolean }>());
  watch(
    () => studio.route.value,
    async (route) => {
      const page = projectPagesIndex.newPages.get(route);
      if (!page || addedPageReads.has(route)) return;
      if (addedPageReads.size >= MAX_PAGE_READS) {
        const oldest = addedPageReads.keys().next().value;
        if (oldest) addedPageReads.delete(oldest);
      }
      addedPageReads.set(route, conditionReads(await projectPageSource(page)));
    },
    { immediate: true },
  );
  function pageConditions(route: string): readonly string[] | null {
    if (!projectPagesIndex.newPages.has(route)) return null;
    const reads = addedPageReads.get(route);
    if (!reads) return [];
    const tab = activeDoc.value?.project.pages.find((p) => p.id === route)?.tab;
    const own = reads.ownSet && tab ? studio.pack.scenarios.journeyScope(tab) : "";
    return own && !reads.sets.includes(own) ? [own, ...reads.sets] : reads.sets;
  }

  studio.setProjectHooks({
    switchProject,
    saveProject: saveCurrentProjectSetup,
    resolveOverride: (route) => projectOverride(studio.projectId.value, route),
    onDataChanged: scheduleAutosave,
    pageConditions,
  });

  async function onExternalProjectChange(payload?: { slug?: string }) {
    const listed = await refreshProjectList();
    const open = studio.projectId.value;
    if (!open) return;
    // The agent archived the open project: the studio goes back to Master, as a fresh open would.
    if (listed && !studio.projectList.value.some((p) => p.slug === open)) {
      await switchProject(null);
      return;
    }
    if (!payload?.slug || payload.slug === open) {
      void fetchProject(open)
        .then((doc) => {
          activeDoc.value = doc;
          projectRev.value = doc.revs.project;
          studio.projectName.value = doc.project.name;
        })
        .catch(() => {});
    }
  }

  onMounted(() => {
    void refreshProjectList().then(() => {
      if (typeof window !== "undefined") {
        const opens = (slug: string) =>
          studio.projectList.value.some((p) => p.slug === slug && !p.broken);
        // Another app was just picked: arrive where it was asked (its Master, or a project).
        const arrival = takeArrival(studio.pack.id);
        if (arrival && (!arrival.projectSlug || opens(arrival.projectSlug))) {
          void switchProject(arrival.projectSlug);
          return;
        }
        const requested = new URL(window.location.href).searchParams.get("project");
        if (requested && opens(requested)) {
          void switchProject(requested, { keepPage: true });
          return;
        }
        // No project in the address: come back to the one last worked in for this product.
        if (!requested) {
          const remembered = readStored<string>(lastProjectScope);
          if (remembered && remembered !== "none") {
            if (opens(remembered)) {
              void switchProject(remembered, { keepPage: true });
              return;
            }
            // Gone from the product's projects: forget it. A broken one is kept for when it is fixed.
            const listed = studio.projectList.value.some((p) => p.slug === remembered);
            if (import.meta.env.DEV && !listed) writeStored(lastProjectScope, "none");
          }
        }
      }
      // Restore Master sandbox on initial mount.
      if (!studio.projectId.value) {
        const sandbox = readStored<SavedProject>(sandboxScope);
        applySetupToRuntime(sandbox);
      }
    });
    if (import.meta.hot) {
      import.meta.hot.on("studio:project-changed", onExternalProjectChange);
    }
  });

  onBeforeUnmount(() => {
    clearTimeout(saveTimer);
    if (import.meta.hot) {
      import.meta.hot.off("studio:project-changed", onExternalProjectChange);
    }
  });

  return {
    activeDoc,
    archivedProjects,
    projectFlowDoc,
    canSave,
    saveStatus,
    gitRevision,
    saveFailed,
    refreshProjectList,
    switchProject,
    saveCurrentProjectSetup,
    renameCurrentProject,
  };
}
