<script setup lang="ts">
import { computed } from "vue";
import type { CapabilityDef, DataField } from "../../platform/app/types";
import { useStudioContext } from "../../platform/app/context";
import { UiCheckbox, UiField, UiSectionLabel, UiSegmented } from "../ui";
import DataModuleReport from "./DataModuleReport.vue";

defineOptions({ name: "StudioPageDataControls" });

const emit = defineEmits<{ "open-settings": [] }>();
const studio = useStudioContext();

const spec = computed(() => studio.pack.scenarios.pageData(studio.route.value));

const capabilities = computed<CapabilityDef[]>(() => {
  if (!studio.pack.profile) return [];
  const wanted = new Set(spec.value.capabilities);
  return studio.pack.profile.capabilities.filter((cap) => wanted.has(cap.key));
});

const fields = computed<DataField[]>(() => {
  const wanted = new Set(spec.value.fields);
  return studio.pack.data.fields.filter((f) => wanted.has(f.key));
});

const modules = computed(() =>
  (studio.pack.dataModules ?? []).filter((m) => m.routes.includes(studio.route.value)),
);

const hasAny = computed(
  () => capabilities.value.length > 0 || fields.value.length > 0 || modules.value.length > 0,
);

function readPath(dotted: string): unknown {
  return dotted.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object" && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, studio.data.value as unknown as Record<string, unknown>);
}

function writePath(dotted: string, value: unknown) {
  studio.editPreviewData((current) => {
    const parts = dotted.split(".");
    let target = current as unknown as Record<string, unknown>;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!target[part] || typeof target[part] !== "object") target[part] = {};
      target = target[part] as Record<string, unknown>;
    }
    target[parts[parts.length - 1]] = value;
  });
}

function updateCapability(key: string, value: boolean | string) {
  const current = studio.profile.value;
  if (!current) return;
  studio.applyProfile({
    ...current,
    capabilities: { ...current.capabilities, [key]: value },
  });
}
</script>

<template>
  <div v-if="hasAny" class="ui-stack ui-stack--md">
    <div v-if="capabilities.length" class="ui-stack ui-stack--sm">
      <UiSectionLabel icon="data">Account</UiSectionLabel>
      <template v-for="cap in capabilities" :key="cap.key">
        <UiCheckbox
          v-if="cap.kind === 'flag'"
          :model-value="Boolean(studio.profile.value?.capabilities[cap.key])"
          :label="cap.label"
          @update:model-value="(val) => updateCapability(cap.key, val)"
        />
        <div v-else-if="cap.choices?.length" class="ui-field">
          <span class="ui-field-label">{{ cap.label }}</span>
          <UiSegmented
            :items="cap.choices"
            :model-value="String(studio.profile.value?.capabilities[cap.key] ?? cap.choices[0].id)"
            size="sm"
            :aria-label="cap.label"
            @update:model-value="(val) => updateCapability(cap.key, val)"
          />
        </div>
      </template>
    </div>

    <div v-if="fields.length" class="ui-stack ui-stack--sm">
      <UiSectionLabel icon="data">Values</UiSectionLabel>
      <template v-for="field in fields" :key="field.key">
        <UiCheckbox
          v-if="field.kind === 'flag'"
          :model-value="Boolean(readPath(field.key))"
          :label="field.label"
          @update:model-value="(val) => writePath(field.key, val)"
        />
        <div v-else-if="field.kind === 'choice' && field.choices?.length" class="ui-field">
          <span class="ui-field-label">{{ field.label }}</span>
          <UiSegmented
            :items="field.choices"
            :model-value="String(readPath(field.key) ?? field.choices[0].id)"
            size="sm"
            :aria-label="field.label"
            @update:model-value="(val) => writePath(field.key, val)"
          />
        </div>
        <UiField
          v-else
          :label="field.label"
          :type="field.kind === 'integer' || field.kind === 'decimal' ? 'number' : 'text'"
          :min="field.min"
          :max="field.max"
          :step="field.kind === 'decimal' ? 0.01 : 1"
          :model-value="String(readPath(field.key) ?? '')"
          size="sm"
          @update:model-value="
            (raw) =>
              writePath(
                field.key,
                field.kind === 'integer'
                  ? Number.parseInt(raw || '0', 10) || 0
                  : field.kind === 'decimal'
                    ? Number.parseFloat(raw || '0') || 0
                    : raw,
              )
          "
        />
      </template>
    </div>

    <DataModuleReport v-for="mod in modules" :key="mod.id" :module="mod" />

    <div>
      <button type="button" class="ui-link" @click="emit('open-settings')">
        More in Settings
      </button>
    </div>
  </div>
</template>
