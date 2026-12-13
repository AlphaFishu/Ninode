<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import "./start-page.css";
import "./start-bento.css";
import type { ProductPack } from "../../platform/app/types";
import { useStudioContext } from "../../platform/app/context";
import { studioIcons } from "../iconRegistry";
import { IMPORT_APP_PROMPT, copyPromptForAgent } from "../projects/copyPrompt";
import StartPhone from "./StartPhone.vue";
import { beginTourAfterView, restartTour } from "../tour/tour";
import { landingOf } from "./sampleLandings";
import future from "./bento/future.webp";
import storage from "./bento/storage.webp";
import stepIn from "./bento/step-in.webp";
import stepCopy from "./bento/step-copy.webp";
import stepMerge from "./bento/step-merge.webp";

defineOptions({ name: "StudioStartPage" });

/**
 * Where "+ Create new product profile" leads: a showroom presented like a product page, one window
 * with nothing to scroll (owner, 2026-12-12: J1.33 of the curated designs, finalized). A light
 * bento: the welcome and three steps, the import prompt to copy, the author's two finished apps
 * to open, and what the studio is (AI native, real taps and logic, local, your design system).
 * The studio does no work here: it copies the prompt for the agent and opens a sample.
 */
const props = defineProps<{ products: readonly ProductPack[] }>();
const emit = defineEmits<{
  "open-sample": [
    productId: string,
    projectSlug: string | null,
    flow: string | null,
    focus: string | null,
  ];
}>();

const studio = useStudioContext();
const samples = computed(() =>
  props.products.filter((pack) => pack.sample).slice(0, 2),
);
const promptLine = IMPORT_APP_PROMPT.split("\n")[0];

const copied = ref(false);
let copiedTimer: ReturnType<typeof setTimeout> | undefined;
async function copyPrompt() {
  if (!(await copyPromptForAgent(studio, IMPORT_APP_PROMPT))) return;
  copied.value = true;
  clearTimeout(copiedTimer);
  copiedTimer = setTimeout(() => (copied.value = false), 2400);
}
onBeforeUnmount(() => clearTimeout(copiedTimer));

/**
 * The bento keeps its layout down to 600 px wide (owner, 2026-12-12): under BENTO_WIDTH it is laid
 * out at that width and scaled down as one picture, so no tile re-flows or squeezes. Under 600
 * (start-bento.css, max-width: 599px) the tiles stack instead.
 */
const BENTO_WIDTH = 1000;
const BENTO_HEIGHT = { min: 600, max: 800 };
const scrollEl = ref<HTMLElement | null>(null);
const stacked = ref(false);
const fit = ref<{ scale: number; height: number } | null>(null);
function measureBento() {
  const el = scrollEl.value;
  if (!el) return;
  stacked.value = window.matchMedia("(max-width: 599px)").matches;
  const width = el.clientWidth;
  if (stacked.value || width >= BENTO_WIDTH) {
    fit.value = null;
    return;
  }
  const scale = width / BENTO_WIDTH;
  const height = Math.min(Math.max(el.clientHeight / scale, BENTO_HEIGHT.min), BENTO_HEIGHT.max);
  fit.value = { scale, height };
}
let bentoObserver: ResizeObserver | undefined;
onMounted(() => {
  measureBento();
  bentoObserver = new ResizeObserver(measureBento);
  if (scrollEl.value) bentoObserver.observe(scrollEl.value);
});
onBeforeUnmount(() => bentoObserver?.disconnect());

function openSample(id: string) {
  // Someone new opening either of the author's samples gets the tour (`tour/tour.ts`).
  beginTourAfterView();
  const landing = landingOf(id);
  emit(
    "open-sample",
    id,
    landing?.project ?? null,
    landing?.flow ?? null,
    landing?.focus ?? null,
  );
}

const stepPics = [stepIn, stepCopy, stepMerge] as const;

/** Simple line icons (24 grid, stroke) for the steps, drawn for the start page. */
const stepIcons = {
  bringIn:
    "M12 3v11M7.5 9.5L12 14l4.5-4.5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3",
  copies:
    "M6 3v12M6 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM18 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM18 9c0 5-6 4-12 6",
  tap: "M8 2.5h8A1.5 1.5 0 0 1 17.5 4v16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V4A1.5 1.5 0 0 1 8 2.5zM11 18.5h2",
} as const;

const words = {
  welcome: "Welcome,",
  welcomeTo: "to Ninode Studio",
  titleLead: "Get started in",
  titleMark: "three steps.",
  lead: "Start with your own app. Paste one line and your AI agent sets it up.",
  promptHint: "Paste this into your AI agent's chat",
  samplesLabel: "Try the author's finished apps",
  samplesNote: "Both were built natively in Ninode Studio, screen by screen.",
  openHint: "View",
  aiTitle: "AI Native Design",
  aiCap: "Prototype where your agent already works.",
  struck: ["screenshots", "mockups"],
  struckCap: "Your real app, tapped through.",
  realTitle: "Taps like a real phone.",
  realCap: "And runs on your app's real logic.",
  localTitle: "100% Local",
  localSub: "Your data never leaves your computer.",
  dsTitle: "Your design system, working for real",
  dsCap: "Your real components, on a copy.",
  steps: [
    {
      icon: stepIcons.bringIn,
      title: "Bring your app in",
      body: "From your code or Figma.",
    },
    {
      icon: stepIcons.copies,
      title: "Try ideas on copies",
      body: "The master stays locked.",
    },
    {
      icon: stepIcons.tap,
      title: "Tap, decide & merge",
      body: "Keep what works, drop the rest.",
    },
  ],
} as const;
</script>

<template>
  <div class="start-page">
    <div ref="scrollEl" class="start-scroll">
      <div
        class="sk3-fit"
        :class="{ 'sk3-fit--scaled': fit, 'sk3-fit--stacked': stacked }"
        :style="fit ? { width: `${BENTO_WIDTH * fit.scale}px`, height: `${fit.height * fit.scale}px` } : undefined"
      >
      <div
        class="sk3-stage"
        :style="fit ? { width: `${BENTO_WIDTH}px`, height: `${fit.height}px`, transform: `scale(${fit.scale})` } : undefined"
      >
      <section class="sk3 sk3--material sk3--j133">
        <div class="sk3-tile sk3-dark sk3-hero">
          <p class="sk3-welcome">
            <span class="sk3-welcome-hi">{{ words.welcome }}</span>
            <span class="sk3-cap">{{ words.welcomeTo }}</span>
          </p>
          <h1 class="sk3-title">
            {{ words.titleLead }}
            <span class="sk3-marked"
              >{{ words.titleMark
              }}<svg
                class="sk3-underline"
                viewBox="0 0 200 12"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path d="M3 8.5C48 3.5 120 2.2 197 5.5" /></svg
            ></span>
          </h1>
          <p class="sk3-lead">{{ words.lead }}</p>
        </div>

        <!-- The one thing to do: the whole tile copies. -->
        <button
          type="button"
          class="sk3-tile sk3-prompt"
          :class="{ 'sk3-prompt--copied': copied }"
          @click="copyPrompt"
        >
          <span class="sk3-cap">{{ words.promptHint }}</span>
          <span class="sk3-mono">{{ promptLine }}</span>
          <span class="sk3-prompt-foot">
            <svg class="sk3-arrow" viewBox="0 0 90 48" aria-hidden="true">
              <path d="M4 6C12 28 42 30 78 24" />
              <path d="M66 14L80 24L66 34" />
            </svg>
            <span class="sk3-prompt-btn">
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path :d="copied ? studioIcons.check : studioIcons.copy" />
              </svg>
              {{ copied ? "Copied" : "Copy prompt" }}
            </span>
          </span>
        </button>

        <div
          class="sk3-tile sk3-dark sk3-ai sk3-pic"
          :style="{ backgroundImage: `url(${future})` }"
        >
          <p class="sk3-ai-title">{{ words.aiTitle }}</p>
          <p class="sk3-cap">{{ words.aiCap }}</p>
        </div>

        <div class="sk3-tile sk3-struck">
          <span class="sk3-struck-words">
            <s v-for="w in words.struck" :key="w">{{ w }}</s>
          </span>
          <p class="sk3-cap">{{ words.struckCap }}</p>
        </div>

        <div class="sk3-tile sk3-samples">
          <div class="sk3-samples-head">
            <p class="sk3-samples-title">{{ words.samplesLabel }}</p>
            <!-- The walkthrough, any time (owner, 2026-12-12). -->
            <button type="button" class="sk3-tutorial" @click="restartTour">Tutorial</button>
            <p class="sk3-samples-note">{{ words.samplesNote }}</p>
          </div>
          <div class="sk3-apps">
            <button
              v-for="pack in samples"
              :key="pack.id"
              type="button"
              class="sk3-app"
              @click="openSample(pack.id)"
            >
              <span class="sk3-app-head">
                <span class="sk3-app-name">{{ pack.name }}</span>
                <span class="sk3-open"
                  >{{ words.openHint
                  }}<svg
                    width="11"
                    height="11"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.4"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M7 17L17 7M8 7h9v9" /></svg
                ></span>
              </span>
              <StartPhone
                class="sk3-phone"
                :src="landingOf(pack.id)?.src"
                :alt="`${pack.name} home screen`"
              />
            </button>
          </div>
        </div>

        <div
          class="sk3-tile sk3-dark sk3-local sk3-pic"
          :style="{ backgroundImage: `url(${storage})` }"
        >
          <p class="sk3-local-big">{{ words.localTitle }}</p>
          <p class="sk3-local-sub">{{ words.localSub }}</p>
        </div>

        <div class="sk3-tile sk3-real">
          <svg
            class="sk3-devices"
            viewBox="0 0 64 44"
            fill="none"
            stroke="currentColor"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <rect x="6" y="3" width="22" height="38" rx="6" />
            <path d="M14 8h6" />
            <rect x="36" y="3" width="22" height="38" rx="4" />
            <circle cx="47" cy="8.5" r="1" />
          </svg>
          <p class="sk3-say">{{ words.realTitle }}</p>
          <p class="sk3-cap">{{ words.realCap }}</p>
        </div>

        <!-- Real interface parts drawn by the page in a Liquid Glass style (owner 2026-12-12: "glass
               ui" means Apple's Liquid Glass, and the picture "looks cheap"; fill the lower half). -->
        <div class="sk3-tile sk3-ds sk3-lgtile">
          <p class="sk3-ds-title">{{ words.dsTitle }}</p>
          <p class="sk3-cap">{{ words.dsCap }}</p>
          <div class="lg-set" aria-hidden="true">
            <div class="lg-row">
              <span class="lg lg-tabs">
                <span class="lg-tab lg-tab--on"
                  ><svg viewBox="0 0 24 24">
                    <path
                      d="M3.5 10.5 12 3.5l8.5 7V20h-5.5v-6h-6v6H3.5z"
                    /></svg
                ></span>
                <span class="lg-tab"
                  ><svg viewBox="0 0 24 24">
                    <circle cx="11" cy="11" r="6.5" />
                    <path d="m16 16 4.5 4.5" /></svg
                ></span>
                <span class="lg-tab"
                  ><svg viewBox="0 0 24 24">
                    <path
                      d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"
                    /></svg
                ></span>
                <span class="lg-tab"
                  ><svg viewBox="0 0 24 24">
                    <circle cx="12" cy="8.5" r="3.8" />
                    <path d="M4.5 20.5c1.2-4 4.1-6 7.5-6s6.3 2 7.5 6" /></svg
                ></span>
              </span>
              <span class="lg-toggle"><span class="lg lg-knob" /></span>
            </div>
            <div class="lg-row">
              <span class="lg lg-seg"
                ><span class="lg-seg-on">Day</span><span>Week</span
                ><span>Month</span></span
              >
              <span class="lg-slider"
                ><span class="lg-fill" /><span class="lg lg-thumb"
              /></span>
            </div>
            <div class="lg-row">
              <span class="lg lg-search"
                ><svg viewBox="0 0 24 24">
                  <circle cx="11" cy="11" r="6.5" />
                  <path d="m16 16 4.5 4.5" /></svg
                >Search</span
              >
              <span class="lg lg-round"
                ><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg
              ></span>
              <span class="lg-btn">Done</span>
            </div>
          </div>
        </div>

        <div
          v-for="(step, i) in words.steps"
          :key="step.title"
          class="sk3-tile sk3-step sk3-object"
          :class="`sk3-step--${i}`"
          :style="{ '--pic': `url(${stepPics[i]})` }"
        >
          <svg
            class="sk3-step-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path :d="step.icon" />
          </svg>
          <span class="sk3-step-text">
            <span class="sk3-step-n">0{{ i + 1 }}</span>
            <strong>{{ step.title }}</strong>
            <small>{{ step.body }}</small>
          </span>
        </div>
      </section>
      </div>
      </div>
    </div>
  </div>
</template>
