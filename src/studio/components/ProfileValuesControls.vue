<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../../platform/app/context";
import { UiField } from "../ui";
import { setAtPath } from "./dataPath";

defineOptions({ name: "StudioProfileValuesControls" });

const studio = useStudioContext();

const fields = computed(() => {
  if (!studio.pack.profile) return [];
  const wanted = new Set(studio.pack.profile.valueFields);
  return studio.pack.data.fields.filter((f) => wanted.has(f.key));
});

function readPath(dotted: string): unknown {
  return dotted.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object" && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, studio.data.value as unknown as Record<string, unknown>);
}

function writePath(dotted: string, raw: string, kind: string) {
  const value =
    kind === "integer"
      ? Number.parseInt(raw || "0", 10) || 0
      : kind === "decimal"
        ? Number.parseFloat(raw || "0") || 0
        : raw;
  studio.editPreviewData((current) => {
    setAtPath(current as unknown as Record<string, unknown>, dotted, value);
  });
}
</script>

<template>
  <div v-if="fields.length" class="ui-stack ui-stack--sm">
    <UiField
      v-for="field in fields"
      :key="field.key"
      :label="field.label"
      :type="field.kind === 'integer' || field.kind === 'decimal' ? 'number' : 'text'"
      :min="field.min"
      :max="field.max"
      :step="field.kind === 'decimal' ? 0.01 : 1"
      :model-value="String(readPath(field.key) ?? '')"
      size="sm"
      @update:model-value="(val) => writePath(field.key, val, field.kind)"
    />
  </div>
  <p v-else class="ui-muted">This product defines no profile-linked values.</p>
</template>
