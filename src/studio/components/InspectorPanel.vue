<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useStudioContext } from "../../platform/app/context";
import {
  UiButton,
  UiCheckbox,
  UiField,
  UiNotice,
  UiPanelToggleIcon,
  UiSectionLabel,
  UiSegmented,
  UiSelect,
  UiTabs,
} from "../ui";
import ProfileControls from "./ProfileControls.vue";
import OsDeviceControls from "../os/OsDeviceControls.vue";

defineOptions({ name: "StudioInspectorPanel" });

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: []; "open-cache-dialog": [] }>();

const studio = useStudioContext();
const tab = ref<"preset" | "account" | "data" | "os">("preset");
const jsonDraft = ref("");
const jsonError = ref<string | null>(null);

const groupedFields = computed(() => {
  const groups = new Map<string, typeof studio.pack.data.fields[number][]>();
  for (const field of studio.pack.data.fields) {
    const name = field.group || "General";
    groups.set(name, [...(groups.get(name) ?? []), field]);
  }
  return [...groups.entries()];
});

const startPageChoices = computed(() => {
  const activeSlug = studio.projectId.value;
  return studio.allRoutes.value.filter(
    (r) => r.source !== "project" || (activeSlug && r.id.startsWith(`p.${activeSlug}.`)),
  );
});

const presetOptions = computed(() =>
  studio.pack.data.presets.map((p) => ({
    value: p.id,
    label: p.name,
    detail: p.description,
  })),
);

const startPageOptions = computed(() =>
  startPageChoices.value.map((r) => ({
    value: r.id,
    label: studio.studioText(r.title),
    detail: `#${r.id}`,
    badge: r.source === "project" ? "Project" : undefined,
  })),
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

function exportJson() {
  jsonDraft.value = studio.exportData();
  jsonError.value = null;
}

function importJson() {
  const res = studio.importData(jsonDraft.value);
  if (!res.ok) {
    jsonError.value = res.error ?? "Invalid JSON data.";
  } else {
    jsonError.value = null;
    studio.showStudioToast("Imported data");
  }
}

function onKeyDown(event: KeyboardEvent) {
  if (props.open && event.key === "Escape") {
    event.preventDefault();
    emit("close");
  }
}

onMounted(() => window.addEventListener("keydown", onKeyDown));
onBeforeUnmount(() => window.removeEventListener("keydown", onKeyDown));
</script>

<template>
  <div
    v-if="open"
    class="studio-drawer-backdrop"
    role="dialog"
    aria-modal="true"
    aria-label="Settings"
    @click.self="emit('close')"
  >
    <div class="studio-drawer">
      <div class="studio-drawer-frozen">
        <div class="studio-drawer-head">
          <h2 class="studio-drawer-title">Settings</h2>
          <button
            type="button"
            class="ui-icon-button ui-icon-button--sm"
            aria-label="Collapse Settings"
            @click="emit('close')"
          >
            <UiPanelToggleIcon side="right" direction="collapse" />
          </button>
        </div>
        <UiTabs
          :items="[
            { id: 'preset', label: 'Preset' },
            { id: 'account', label: 'Account' },
            { id: 'data', label: 'Data' },
            { id: 'os', label: 'Device & OS' },
          ]"
          :model-value="tab"
          aria-label="Settings tabs"
          @update:model-value="(val) => (tab = val as 'preset' | 'account' | 'data' | 'os')"
        />
      </div>

      <div class="studio-drawer-body">
        <template v-if="tab === 'preset'">
          <div class="ui-field">
            <UiSectionLabel>Starting data</UiSectionLabel>
            <UiSelect
              :model-value="studio.startingData.value"
              :options="presetOptions"
              block
              aria-label="Starting data preset"
              @update:model-value="studio.applyStartingData"
            />
          </div>

          <div class="ui-field">
            <UiSectionLabel>Start page</UiSectionLabel>
            <UiSelect
              :model-value="studio.startRoute.value"
              :options="startPageOptions"
              block
              aria-label="Start page"
              @update:model-value="studio.setStartRoute"
            />
          </div>

          <div class="ui-row ui-row--wrap">
            <UiButton variant="primary" @click="studio.runFromStart()">Run from start</UiButton>
            <UiButton @click="emit('open-cache-dialog')">Clear cache…</UiButton>
          </div>
        </template>

        <ProfileControls v-else-if="tab === 'account'" />

        <OsDeviceControls v-else-if="tab === 'os'" />

        <template v-else>
          <div v-for="[groupName, fields] in groupedFields" :key="groupName" class="ui-stack ui-stack--sm">
            <UiSectionLabel icon="data">{{ groupName }}</UiSectionLabel>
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
          <p v-if="!groupedFields.length" class="ui-muted">
            This product defines no editable data fields yet.
          </p>

          <hr class="ui-divider" />
          <div class="ui-stack ui-stack--sm">
            <UiSectionLabel>Import / export JSON</UiSectionLabel>
            <div class="ui-row ui-row--wrap">
              <UiButton size="sm" @click="exportJson">Export current</UiButton>
              <UiButton size="sm" variant="primary" :disabled="!jsonDraft.trim()" @click="importJson">
                Import JSON
              </UiButton>
            </div>
            <textarea
              v-model="jsonDraft"
              rows="7"
              class="ui-textarea"
              placeholder="Click Export current or paste JSON to import…"
              aria-label="Data JSON"
            />
            <UiNotice v-if="jsonError" tone="warning">{{ jsonError }}</UiNotice>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
