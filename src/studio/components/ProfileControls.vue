<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useStudioContext } from "../../platform/app/context";
import { UiButton, UiCheckbox, UiSegmented, UiSelect, UiTabs } from "../ui";
import ProfileValuesControls from "./ProfileValuesControls.vue";

defineOptions({ name: "StudioProfileControls" });

const studio = useStudioContext();
const subTab = ref<"settings" | "values">("settings");
const profileName = ref(studio.profile.value?.name ?? "");

const builtInIds = computed(() => new Set((studio.pack.profile?.presets ?? []).map((p) => p.id)));
const isBuiltIn = computed(() =>
  studio.profile.value ? builtInIds.value.has(studio.profile.value.id) : true,
);

const profileOptions = computed(() =>
  studio.profileLibrary.value.map((p) => ({
    value: p.id,
    label: p.name,
    badge: builtInIds.value.has(p.id) ? "Preset" : "Saved",
  })),
);

watch(
  () => studio.profile.value,
  (next) => {
    profileName.value = next?.name ?? "";
  },
);

function selectPreset(id: string) {
  const found = studio.profileLibrary.value.find((p) => p.id === id);
  if (found) studio.applyProfile(found);
}

function setCapability(key: string, value: boolean | string) {
  if (!studio.profile.value) return;
  studio.applyProfile({
    ...studio.profile.value,
    capabilities: { ...studio.profile.value.capabilities, [key]: value },
  });
}

function save(asNew: boolean) {
  if (!studio.profile.value) return;
  const saved = studio.saveProfile(
    { ...studio.profile.value, name: profileName.value || studio.profile.value.name },
    asNew,
  );
  studio.showStudioToast(`Saved profile "${saved.name}"`);
}
</script>

<template>
  <div v-if="studio.pack.profile && studio.profile.value" class="ui-stack ui-stack--md">
    <div class="ui-grid-2">
      <UiSelect
        :model-value="studio.profile.value.id"
        :options="profileOptions"
        size="sm"
        block
        aria-label="Profile preset"
        @update:model-value="selectPreset"
      />
      <input
        v-model="profileName"
        type="text"
        class="ui-input ui-input--sm"
        placeholder="Profile name"
        aria-label="Profile name"
      />
    </div>

    <UiTabs
      :items="[
        { id: 'settings', label: 'Settings' },
        { id: 'values', label: 'Values' },
      ]"
      :model-value="subTab"
      aria-label="Account profile section"
      @update:model-value="(val) => (subTab = val as 'settings' | 'values')"
    />

    <div v-if="subTab === 'settings'" class="ui-stack ui-stack--sm">
      <template v-for="cap in studio.pack.profile.capabilities" :key="cap.key">
        <UiCheckbox
          v-if="cap.kind === 'flag'"
          :model-value="Boolean(studio.profile.value.capabilities[cap.key])"
          :label="cap.label"
          @update:model-value="(val) => setCapability(cap.key, val)"
        />
        <div v-else-if="cap.choices?.length" class="ui-field">
          <span class="ui-field-label">{{ cap.label }}</span>
          <UiSegmented
            :items="cap.choices"
            :model-value="String(studio.profile.value.capabilities[cap.key] ?? cap.choices[0].id)"
            size="sm"
            :aria-label="cap.label"
            @update:model-value="(val) => setCapability(cap.key, val)"
          />
        </div>
      </template>
    </div>

    <ProfileValuesControls v-else />

    <div class="ui-row">
      <UiButton size="sm" :disabled="isBuiltIn" @click="save(false)">Save</UiButton>
      <UiButton size="sm" variant="primary" @click="save(true)">Save as new</UiButton>
    </div>
  </div>
  <p v-else class="ui-muted">This product defines no user profile capabilities.</p>
</template>
