<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../../platform/app/context";
import type { LocaleDef } from "../../platform/app/types";
import { UiSegmented, UiSelect } from "../ui";

defineOptions({ name: "StudioAppLanguageSwitch" });

// The app's language, in the phone tools: nothing for one language, a pill of flags for two or
// three, a menu with flag and name for more. Only the app changes language, never the studio (owner,
// 2026-12-12).
const studio = useStudioContext();

// The country most tied to a language, when the product names no flag and `lang` no region.
const usualCountry: Record<string, string> = {
  ar: "SA", cs: "CZ", da: "DK", de: "DE", el: "GR", en: "GB", es: "ES", fi: "FI", fr: "FR",
  he: "IL", hi: "IN", id: "ID", it: "IT", ja: "JP", ko: "KR", ms: "MY", nb: "NO", nl: "NL",
  no: "NO", pl: "PL", pt: "PT", ru: "RU", sv: "SE", th: "TH", tr: "TR", uk: "UA", vi: "VN",
  zh: "CN",
};

function flagOf(locale: LocaleDef): string {
  const [language, region] = locale.lang.split(/[-_]/);
  const country = (locale.flag ?? region ?? usualCountry[language.toLowerCase()] ?? "").toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) return locale.id.toUpperCase();
  return String.fromCodePoint(...[...country].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

// Each flag names its language on hover, the same way the text size names its step (owner, 2026-12-12).
const flags = computed(() =>
  studio.locales.map((locale) => ({
    id: locale.id,
    label: flagOf(locale),
    title: locale.label,
    tip: `App language: ${locale.label}`,
  })),
);
const options = computed(() =>
  studio.locales.map((locale) => ({ value: locale.id, label: `${flagOf(locale)}\u2002${locale.label}` })),
);
</script>

<template>
  <UiSegmented
    v-if="studio.locales.length === 2 || studio.locales.length === 3"
    class="studio-language-flags"
    :items="flags"
    :model-value="studio.locale.value.id"
    size="sm"
    aria-label="App language"
    @update:model-value="studio.setLanguage"
  />
  <UiSelect
    v-else-if="studio.locales.length > 3"
    :options="options"
    :model-value="studio.locale.value.id"
    size="sm"
    aria-label="App language"
    @update:model-value="studio.setLanguage"
  />
</template>
