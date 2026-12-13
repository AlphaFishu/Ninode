<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, type Ref } from "vue";
import { tour } from "../tour/tour";
import { useStudioContext } from "../../platform/app/context";
import type { ProductPack } from "../../platform/app/types";
import { studioIcons } from "../iconRegistry";
import type { ProjectListEntry } from "../../platform/app/context";
import { changeSummary } from "../projects/changes";
import AgentRequests, { type AgentRequest } from "./AgentRequests.vue";
import { UiBadge, UiTooltip } from "../ui";
import { getDesignSystem } from "../../design-systems";

defineOptions({ name: "StudioProjectSwitcher" });

const props = defineProps<{
  products: readonly ProductPack[];
  activeProductId: string;
  /** The start page is open: a new, empty product profile is being made, so nothing else in the
   *  menu is the current one (owner, 2026-12-11). */
  creating?: boolean;
}>();

const emit = defineEmits<{
  "select-product": [productId: string, projectSlug?: string | null];
  "open-start": [];
  /** Something was picked: the start page closes, whichever item it was. */
  picked: [];
}>();

const studio = useStudioContext();

const open = ref(false);
const flyoutOpen = ref(false);
const triggerRef = ref<HTMLButtonElement | null>(null);
const anchorRef = ref<HTMLDivElement | null>(null);
const anchorStyle = ref<Record<string, string>>({});
const opensUp = ref(false);
const flyoutLeft = ref(false);
let closeFlyoutTimer: ReturnType<typeof setTimeout> | undefined;

const activeProduct = computed(
  () => props.products.find((p) => p.id === props.activeProductId) ?? studio.pack,
);

const masterTitle = computed(() =>
  activeProduct.value.id === "blank" ? "Master" : `${activeProduct.value.name} Master`,
);

const activeLabel = computed(() =>
  props.creating ? "New product profile" : studio.projectId.value ? studio.projectName.value : masterTitle.value,
);
const isCurrent = (productId: string) => !props.creating && productId === props.activeProductId;

/** A Source says for itself whether it is a sample (ProductPack.sample); the tool names none. */
const isSample = (id: string) => Boolean(props.products.find((pack) => pack.id === id)?.sample);
const ownProducts = computed(() => props.products.filter((pack) => !pack.sample));
const sampleProducts = computed(() => props.products.filter((pack) => pack.sample));
/** What the samples' author says about them, from each sample's own data (owner, 2026-12-11). */
const sampleNote = computed(() =>
  [...new Set(sampleProducts.value.map((pack) => pack.sampleNote).filter(Boolean))].join(" "),
);

const masterDetail = computed(() =>
  isSample(activeProduct.value.id)
    ? "Sample master for demonstrating Ninode Studio only"
    : "Read-only product master",
);

const activeBadge = computed(() => (props.creating ? "Empty" : studio.projectId.value ? "Branch" : "Locked"));

/** Archived projects of this source: kept on disk, out of the list until brought back. */
const archivedProjects = inject<Ref<ProjectListEntry[]>>("studioArchivedProjects", ref([]));

/** The open project first, then the designer's own, then examples. */
const orderedProjects = computed(() => {
  const open = studio.projectList.value.filter((item) => item.slug === studio.projectId.value);
  const rest = studio.projectList.value.filter((item) => item.slug !== studio.projectId.value);
  return [...open, ...rest.filter((item) => !item.example), ...rest.filter((item) => item.example)];
});

/** Under a command that needs answers: tells the designer it is fine to send as is. */
const AGENT_ASKS = "(Send it as is: your AI agent will ask what it needs.)";

/**
 * What a project row's "…", New project or Archived opens: a panel beside the menu, level with
 * the row, of requests to copy for the AI agent. The designer acts through the agent's chat
 * (owner, 2026-12-11); the studio itself never creates, renames or archives.
 */
const moreFor = ref<string | null>(null);
const moreTop = ref(0);
const actionsRef = ref<HTMLElement | null>(null);
let moreTarget: HTMLElement | null = null;

const moreActions = computed<{ title: string; items: AgentRequest[]; note?: string } | null>(() => {
  const source = activeProduct.value.name;
  if (moreFor.value === "new") {
    return {
      title: "New project",
      items: [
        {
          fn: "New project",
          icon: "plus",
          detail: `Starts as ${source} Master, with nothing changed. Your agent asks what it's for.`,
          request: `Start a new Ninode project from ${source} Master.\n${AGENT_ASKS}`,
        },
      ],
    };
  }
  if (moreFor.value === "archived") {
    return {
      title: "Archived",
      items: archivedProjects.value.map((item) => ({
        fn: `Bring back ${item.name}`,
        icon: "archive",
        detail: `${changeSummary(studio, item)}. Comes back just as it was.`,
        request: `Bring back the archived Ninode project "${item.name}" (${source}).`,
      })),
    };
  }
  const item = studio.projectList.value.find((entry) => entry.slug === moreFor.value);
  if (!item) return null;
  const named = `the Ninode project "${item.name}" (${source})`;
  const items: AgentRequest[] = [];
  if (!item.example) {
    items.push({
      fn: "Rename",
      icon: "rename",
      detail: "Your agent asks for the new name.",
      request: `Rename ${named}.\n${AGENT_ASKS}`,
    });
  }
  items.push({
    fn: "Duplicate",
    icon: "copy",
    detail: "A copy to try another direction from here.",
    request: `Duplicate ${named} into a new project.\n${AGENT_ASKS}`,
  });
  // The developer hand-off (owner, 2026-12-11): the line names the project and, when it is open,
  // the page on the phone as where the designer is. The agent then asks the scope: this page, a
  // flow or the whole project; the designer answers in chat.
  const onPhone = item.slug === studio.projectId.value && studio.pageReference.value
    ? `; I'm on the page "${studio.studioRouteTitle.value}" (page ID ${studio.pageReference.value})`
    : "";
  items.push({
    fn: "Developer hand-off",
    icon: "document",
    detail: "What a developer needs to build it: a page, a flow or the whole project.",
    request: `Prepare the developer hand-off for ${named}${onPhone}.\n${AGENT_ASKS}`,
  });
  if (!item.example) {
    items.push({
      fn: "Archive",
      icon: "archive",
      detail: "Takes it off the list. It's kept and can come back.",
      request: `Archive ${named}.`,
    });
  }
  return {
    title: item.name,
    items,
    note: item.example ? "Examples come with the sample: duplicate one to make it yours." : undefined,
  };
});

/**
 * The designer's own app comes in through the agent too. The row opens the start page (owner,
 * 2026-12-11), which says what to expect and copies the prompt that starts it.
 */
function importOwnApp() {
  closeMenu();
  emit("open-start");
}

function toggleMore(key: string, event: MouseEvent) {
  if (moreFor.value === key) {
    moreFor.value = null;
    return;
  }
  flyoutOpen.value = false;
  moreFor.value = key;
  moreTarget = (event.currentTarget as HTMLElement).closest<HTMLElement>("[data-more-anchor]");
  void nextTick(placeMore);
}

/** Level with the row that opened it, kept inside the window. */
function placeMore() {
  const anchor = anchorRef.value;
  if (!anchor || !moreTarget || !moreFor.value) return;
  const anchorTop = anchor.getBoundingClientRect().top;
  const top = moreTarget.getBoundingClientRect().top - anchorTop - 4;
  const height = actionsRef.value?.offsetHeight ?? 0;
  moreTop.value = Math.max(0, Math.min(top, window.innerHeight - 8 - anchorTop - height));
}

function screensLabel(pack: ProductPack): string {
  const count = screenCountOf(pack);
  return `${count} ${count === 1 ? "screen" : "screens"}`;
}

function screenCountOf(pack: ProductPack): number {
  return (
    pack.rootScreens.length +
    pack.domains.reduce((sum, d) => sum + d.routes.length, 0) +
    pack.featureRoutes.length
  );
}

function updateAnchorPosition() {
  const trigger = triggerRef.value;
  if (!trigger || typeof window === "undefined") return;
  const rect = trigger.getBoundingClientRect();
  const estHeight = 280;
  const mainW = Math.max(Math.round(rect.width), 268);
  const flyW = 272;
  const spaceBelow = window.innerHeight - rect.bottom - 12;
  const spaceAbove = rect.top - 12;
  opensUp.value = spaceBelow < estHeight && spaceAbove > spaceBelow;
  const left = Math.min(Math.max(8, rect.left), window.innerWidth - mainW - 8);
  flyoutLeft.value = left + mainW + 3 + flyW > window.innerWidth - 8;
  anchorStyle.value = {
    left: `${left}px`,
    top: opensUp.value ? `${Math.max(8, rect.top - 4)}px` : `${rect.bottom + 4}px`,
  };
}

function openFlyout() {
  if (props.products.length <= 1) return;
  clearTimeout(closeFlyoutTimer);
  moreFor.value = null;
  flyoutOpen.value = true;
}

function scheduleCloseFlyout() {
  clearTimeout(closeFlyoutTimer);
  // While the tour points into the menu, the profiles stay open under its bubble.
  if (tour.step >= 0) return;
  closeFlyoutTimer = setTimeout(() => {
    flyoutOpen.value = false;
  }, 150);
}

function cancelCloseFlyout() {
  clearTimeout(closeFlyoutTimer);
}

function toggleMenu() {
  if (open.value) {
    closeMenu();
    return;
  }
  open.value = true;
  flyoutOpen.value = false;
  void nextTick(updateAnchorPosition);
}

function closeMenu() {
  clearTimeout(closeFlyoutTimer);
  flyoutOpen.value = false;
  moreFor.value = null;
  open.value = false;
}

function pickMaster() {
  closeMenu();
  emit("picked");
  void studio.switchProject(null);
}

function pickProject(slug: string) {
  closeMenu();
  emit("picked");
  void studio.switchProject(slug);
}

async function pickSourceProfile(productId: string) {
  closeMenu();
  emit("picked");
  if (productId === props.activeProductId) {
    void studio.switchProject(null);
  } else {
    // Switching product remounts the shell: let it leave the start page first.
    await nextTick();
    emit("select-product", productId, null);
  }
}

function onDocPointerDown(event: PointerEvent) {
  if (!open.value) return;
  const target = event.target as Node | null;
  if (triggerRef.value?.contains(target) || anchorRef.value?.contains(target)) {
    return;
  }
  // The tour's own bubble and windows are not "outside": the menu it points at stays open.
  if ((target as Element | null)?.closest?.("[data-tour-ui]")) return;
  closeMenu();
}

function onKeyDown(event: KeyboardEvent) {
  if (!open.value) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeMenu();
    triggerRef.value?.focus();
  }
}

onMounted(() => {
  window.addEventListener("pointerdown", onDocPointerDown, true);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("resize", updateAnchorPosition);
  window.addEventListener("scroll", updateAnchorPosition, true);
});

onBeforeUnmount(() => {
  clearTimeout(closeFlyoutTimer);
  window.removeEventListener("pointerdown", onDocPointerDown, true);
  window.removeEventListener("keydown", onKeyDown);
  window.removeEventListener("resize", updateAnchorPosition);
  window.removeEventListener("scroll", updateAnchorPosition, true);
});
</script>

<template>
  <div class="studio-project-cluster">
    <span class="studio-project-tag">Project</span>

    <button
      ref="triggerRef"
      type="button"
      class="ui-select-trigger ui-select-trigger--sm studio-project-select studio-unified-trigger"
      :class="{ 'ui-select-trigger--open': open }"
      aria-haspopup="menu"
      :aria-expanded="open"
      aria-label="Project"
      @click="toggleMenu"
    >
      <span class="ui-select-value">
        <span class="ui-select-label">{{ activeLabel }}</span>
        <span class="ui-select-inline-badge">{{ activeBadge }}</span>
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
        <path d="M6 9l6 6 6-6" />
      </svg>
    </button>

    <UiBadge
      v-if="!creating && !studio.projectId.value && studio.projectList.value.length"
      tone="accent"
    >
      {{ studio.projectList.value.length }}
      {{ studio.projectList.value.length === 1 ? "project" : "projects" }}
    </UiBadge>

    <!-- Single flex-row anchor guarantees exact 0px top alignment between main dropdown and right flyout -->
    <Teleport to="body">
      <div
        v-if="open"
        ref="anchorRef"
        class="saas-ui studio-menu-anchor"
        :class="{
          'studio-menu-anchor--up': opensUp,
          'studio-menu-anchor--flip': flyoutLeft,
        }"
        :style="anchorStyle"
      >
        <div
          class="ui-select-menu studio-menu-panel"
          role="menu"
          aria-label="Project"
          @scroll="placeMore"
        >
          <!-- Source Profile: Master row with > hover flyout on the right to swap Profile -->
          <div class="ui-select-group">
            <div class="ui-select-group-label">Product Profile</div>
            <button
              type="button"
              role="menuitem"
              class="ui-select-opt"
              :class="{
                'ui-select-opt--selected': !creating && !studio.projectId.value,
                'ui-select-opt--active': flyoutOpen,
              }"
              :aria-haspopup="products.length > 1 ? 'menu' : undefined"
              :aria-expanded="products.length > 1 ? flyoutOpen : undefined"
              @mouseenter="openFlyout"
              @mouseleave="scheduleCloseFlyout"
              @focus="openFlyout"
              @click="pickMaster"
            >
              <span class="ui-select-opt-main">
                <span class="studio-master-title">
                  <span class="ui-select-opt-label">{{ masterTitle }}</span>
                  <span class="ui-select-inline-badge studio-lock-badge">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path :d="studioIcons.lock" />
                    </svg>
                    Locked
                  </span>
                </span>
                <span class="ui-select-opt-detail ui-select-opt-detail--wrap">{{ masterDetail }}</span>
              </span>
              <!-- Swapping the profile opens the flyout: "Change" and a chevron, no check mark. -->
              <span v-if="products.length > 1" class="ui-select-opt-end studio-change">
                Change
                <svg
                  class="studio-flyout-chev"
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
                  <path :d="studioIcons['chevron-right']" />
                </svg>
              </span>
            </button>
          </div>

          <!-- Projects of this source: the open one shows what it changed; each row has its
               housekeeping (rename, duplicate, archive). Design A of the housekeeping trial. -->
          <div class="ui-select-group">
            <div class="studio-projects-head" data-more-anchor>
              <span class="ui-select-group-label">Projects</span>
              <button
                type="button"
                class="studio-projects-new"
                :class="{ 'studio-projects-new--on': moreFor === 'new' }"
                aria-haspopup="menu"
                :aria-expanded="moreFor === 'new'"
                @click="toggleMore('new', $event)"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
                  <path :d="studioIcons.plus" />
                </svg>
                New project
              </button>
            </div>
            <div
              v-if="!studio.projectList.value.length"
              class="studio-project-empty"
              @mouseenter="scheduleCloseFlyout"
            >
              <span class="studio-project-empty-title">No projects yet</span>
              <span class="studio-project-empty-hint">
                A project is your own space to change {{ activeProduct.name }}. Master stays as it is.
                Ask your AI agent to start one.
              </span>
            </div>
            <template v-for="item in orderedProjects" :key="item.slug">
              <div
                class="studio-project-row"
                :class="{ 'studio-project-row--open': studio.projectId.value === item.slug }"
                data-more-anchor
              >
                <button
                  type="button"
                  role="menuitem"
                  class="ui-select-opt"
                  :class="{ 'ui-select-opt--selected': !creating && studio.projectId.value === item.slug }"
                  :disabled="Boolean(item.broken)"
                  @mouseenter="scheduleCloseFlyout"
                  @click="pickProject(item.slug)"
                >
                  <span class="ui-select-opt-main">
                    <span class="studio-master-title">
                      <span class="ui-select-opt-label">{{ item.name }}</span>
                      <span v-if="item.example" class="ui-select-inline-badge">Example</span>
                    </span>
                    <span class="ui-select-opt-detail">
                      {{
                        item.broken ? "Can't be read" : changeSummary(studio, item)
                      }}
                    </span>
                  </span>
                  <svg
                    v-if="!creating && studio.projectId.value === item.slug"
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
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                </button>
                <button
                  type="button"
                  class="studio-project-more"
                  :class="{ 'studio-project-more--on': moreFor === item.slug }"
                  :aria-label="`More for ${item.name}`"
                  aria-haspopup="menu"
                  :aria-expanded="moreFor === item.slug"
                  @click="toggleMore(item.slug, $event)"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path :d="studioIcons.more" />
                  </svg>
                </button>

              </div>
            </template>
            <button
              v-if="archivedProjects.length"
              type="button"
              class="ui-select-opt studio-archived-row"
              :class="{ 'ui-select-opt--active': moreFor === 'archived' }"
              data-more-anchor
              aria-haspopup="menu"
              :aria-expanded="moreFor === 'archived'"
              @mouseenter="scheduleCloseFlyout"
              @click="toggleMore('archived', $event)"
            >
              <span class="studio-action-label">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="studioIcons.archive" /></svg>
                Archived
              </span>
              <span class="ui-select-opt-end studio-change">
                {{ archivedProjects.length }}
                <svg class="studio-flyout-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="studioIcons['chevron-right']" /></svg>
              </span>
            </button>
          </div>
        </div>
        <!-- A project's requests for the AI agent: beside the menu, level with its row. -->
        <div
          v-if="moreActions"
          ref="actionsRef"
          class="ui-select-menu studio-menu-panel studio-actions-flyout"
          role="menu"
          :aria-label="moreActions.title"
          :style="{ marginTop: `${moreTop}px` }"
        >
          <AgentRequests
            :title="moreActions.title"
            :items="moreActions.items"
            :note="moreActions.note"
            @copied="closeMenu"
          />
        </div>
        <!-- Right Flyout Submenu: flush at the exact same top edge inside the shared flex anchor -->
        <div
          v-if="flyoutOpen && products.length > 1"
          class="ui-select-menu studio-menu-panel studio-source-flyout"
          role="menu"
          aria-label="Profile"
          @mouseenter="cancelCloseFlyout"
          @mouseleave="scheduleCloseFlyout"
        >
          <div class="ui-select-group">
            <div class="ui-select-group-label">Profile</div>
            <!-- Order only (owner, 2026-12-11): the designer's own sources first, the samples after
                 them. The rows keep their design. -->
            <button
              v-for="pack in ownProducts"
              :key="pack.id"
              type="button"
              role="menuitem"
              class="ui-select-opt"
              :class="{ 'ui-select-opt--selected': isCurrent(pack.id) }"
              @click="pickSourceProfile(pack.id)"
            >
              <span class="ui-select-opt-main">
                <span class="ui-select-opt-label">{{ pack.name }}</span>
                <span class="ui-select-opt-detail">
                  {{
                    isSample(pack.id)
                      ? `Sample App Design · ${screensLabel(pack)}`
                      : `${getDesignSystem(pack.designSystem)?.name ?? pack.designSystem} · ${screensLabel(pack)}`
                  }}
                </span>
              </span>
              <span
                class="ui-select-opt-end"
                :class="{ 'ui-select-opt-end--stack': isSample(pack.id) }"
              >
                <span
                  v-if="isSample(pack.id)"
                  class="ui-select-inline-badge ui-select-inline-badge--sample"
                  >Sample</span
                >
                <svg
                  v-if="isCurrent(pack.id)"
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
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
            </button>
            <!-- A new product profile: a dashed row sized exactly like the rows around it, so its
                 hover matches theirs (owner, 2026-12-11). It copies the request for the agent. -->
            <button
              type="button"
              role="menuitem"
              class="ui-select-opt studio-import-row"
              :class="{ 'ui-select-opt--selected': creating }"
              @click="importOwnApp"
            >
              <span class="studio-request-fn">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path :d="studioIcons.plus" /></svg>
                Create new product profile
              </span>
              <span class="studio-request-detail">Bring in your app and its design system.</span>
            </button>
          </div>
          <!-- The samples in their own group: a line divides them from the designer's own sources. -->
          <div v-if="sampleProducts.length" class="ui-select-group">
            <div class="ui-select-group-label studio-sample-label">
              Author Sample App
              <UiTooltip v-if="sampleNote" :text="sampleNote">
                <span class="studio-sample-info" tabindex="0" role="img" :aria-label="sampleNote">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="studioIcons.info" /></svg>
                </span>
              </UiTooltip>
            </div>
            <button
              v-for="pack in sampleProducts"
              :key="pack.id"
              type="button"
              role="menuitem"
              class="ui-select-opt"
              :class="{ 'ui-select-opt--selected': isCurrent(pack.id) }"
              @click="pickSourceProfile(pack.id)"
            >
              <span class="ui-select-opt-main">
                <span class="ui-select-opt-label">{{ pack.name }}</span>
                <span class="ui-select-opt-detail">
                  {{
                    isSample(pack.id)
                      ? `Sample App Design · ${screensLabel(pack)}`
                      : `${getDesignSystem(pack.designSystem)?.name ?? pack.designSystem} · ${screensLabel(pack)}`
                  }}
                </span>
              </span>
              <span
                class="ui-select-opt-end"
                :class="{ 'ui-select-opt-end--stack': isSample(pack.id) }"
              >
                <span
                  v-if="isSample(pack.id)"
                  class="ui-select-inline-badge ui-select-inline-badge--sample"
                  >Sample</span
                >
                <svg
                  v-if="isCurrent(pack.id)"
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
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
