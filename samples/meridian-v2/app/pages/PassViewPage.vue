<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../../../../src/platform/app/context";
import type { MeridianData } from "../data/types";
import { meridianSession } from "../data/session";
import { meridianPhotos } from "../data/photos";
import { useText, type Words } from "../i18n";
import { MeridianBarcode, MeridianIcon, MeridianLogo } from "../../design-system/components";

defineOptions({ name: "MeridianPassViewPage" });

const props = defineProps<{ data: MeridianData }>();
const studio = useStudioContext<MeridianData>();
const { t, count, place } = useText();
const words = {
  back: { en: "Back", fr: "Retour", de: "Zurück" },
  memberCard: { en: "Membership card", fr: "Carte de membre", de: "Mitgliederkarte" },
  loungePass: { en: "Lounge pass", fr: "Carte du salon", de: "Lounge-Karte" },
  miles: { en: "Miles", fr: "Miles", de: "Meilen" },
  bags: { en: "Bags", fr: "Bagages", de: "Gepäck" },
  group: { en: "Group", fr: "Groupe", de: "Gruppe" },
  lounge: { en: "Lounge", fr: "Salon", de: "Lounge" },
  yes: { en: "Yes", fr: "Oui", de: "Ja" },
  frequentFlyer: { en: "Frequent flyer", fr: "Voyageur fréquent", de: "Vielflieger" },
  memberHint: {
    en: "Show this at any Meridian desk",
    fr: "À présenter à n’importe quel comptoir Meridian",
    de: "An jedem Meridian-Schalter vorzeigen",
  },
  loungeName: { en: "Alpine Lounge", fr: "Salon Alpine", de: "Alpine Lounge" },
  concourse: (c: string) => ({ en: `Concourse ${c}`, fr: `Zone ${c}`, de: `Concourse ${c}` }),
  level: { en: "Level", fr: "Niveau", de: "Ebene" },
  security: { en: "Security", fr: "Sûreté", de: "Sicherheit" },
  fast: { en: "Fast", fr: "Rapide", de: "Schnell" },
  guests: { en: "Guests", fr: "Invités", de: "Gäste" },
  open: { en: "Open", fr: "Ouverture", de: "Geöffnet" },
  loungeHint: {
    en: "Show this at the lounge desk",
    fr: "À présenter à l’accueil du salon",
    de: "Am Empfang der Lounge vorzeigen",
  },
} satisfies Words;

/**
 * A pass that is not a flight, opened from Passes as large as the boarding pass and drawn with the
 * same pieces (owner, 2026-12-10: a tapped pass should "expand to this nice version like boarding
 * pass, with maybe different bg", not a half sheet). Only the photograph behind it changes.
 */
const pass = computed(() => {
  const me = props.data.traveler;
  if (meridianSession.passKind === "member") {
    return {
      heading: t(words.memberCard),
      photo: meridianPhotos.tail,
      name: me.tier,
      left: me.memberId,
      right: "",
      facts: [
        [t(words.miles), count(me.miles)],
        [t(words.bags), "2 × 23"],
        [t(words.group), "1"],
        [t(words.lounge), t(words.yes)],
      ],
      seed: `MERIDIAN-MEMBER-${me.memberId}`,
      foot: t(words.frequentFlyer),
      hint: t(words.memberHint),
    };
  }
  return {
    heading: t(words.loungePass),
    photo: meridianPhotos.lounge,
    name: t(words.loungeName),
    left: `${place("Zurich")} · ${t(words.concourse("E"))}`,
    right: me.tier,
    facts: [
      [t(words.level), "2"],
      [t(words.security), t(words.fast)],
      [t(words.guests), "+1"],
      [t(words.open), "05:00"],
    ],
    seed: `ALPINE-LOUNGE-${me.memberId}`,
    foot: me.memberId,
    hint: t(words.loungeHint),
  };
});
</script>

<template>
  <div class="mv-stage">
    <!-- These photographs are brighter than the boarding pass's sky, so the top is shaded for the clock and title. -->
    <div
      class="mv-sky"
      :style="{ backgroundImage: `linear-gradient(180deg, color-mix(in srgb, var(--app-color-surface-immersive) 62%, transparent), color-mix(in srgb, var(--app-color-surface-immersive) 30%, transparent) 34%, var(--app-color-surface-immersive)), url(${pass.photo})` }"
      aria-hidden="true"
    />

    <header class="mv-stage-nav">
      <button type="button" class="mv-stage-back" :aria-label="t(words.back)" @click="studio.back()">
        <MeridianIcon role="nav-back" :size="22" :stroke-width="2" />
      </button>
      <span class="mv-stage-title">{{ pass.heading }}</span>
    </header>

    <article class="mv-pass" :aria-label="pass.heading">
      <div class="mv-pass-top">
        <div class="mv-pass-head">
          <MeridianLogo lockup :size="12.5" />
          <span class="mv-kind">{{ pass.heading }}</span>
        </div>
        <!-- Where the boarding pass sets its two airports, this pass sets its name -->
        <h1 class="mv-place">{{ pass.name }}</h1>
        <div class="mv-cities mv-num">
          <span>{{ pass.left }}</span>
          <span v-if="pass.right"><b>{{ pass.right }}</b></span>
        </div>
      </div>

      <div class="mv-pass-rest">
        <dl class="mv-pass-grid mv-num">
          <div v-for="[label, value] in pass.facts" :key="label"><dt>{{ label }}</dt><dd>{{ value }}</dd></div>
        </dl>

        <div class="mv-code-zone">
          <MeridianBarcode :seed="pass.seed" :size="176" />
          <div class="mv-pax mv-num">
            <strong>{{ data.traveler.name }}</strong>
            <span>{{ pass.foot }}</span>
          </div>
        </div>
      </div>
    </article>

    <p class="mv-stage-hint">{{ pass.hint }}</p>
  </div>
</template>

<style scoped src="./parts/pass-stage.css"></style>
<style scoped>
.mv-kind {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
/* The same light display type as the airport codes, sized for a name. */
.mv-place {
  margin-top: var(--app-space-12);
  font: var(--app-font-display);
  font-size: 38px;
  line-height: 52px;
  letter-spacing: var(--app-tracking-display);
  color: var(--app-color-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
