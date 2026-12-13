<script lang="ts">
import type { StudioIconName } from "../iconRegistry";

/** One thing the designer can ask their AI agent to do, led by what it does. */
export interface AgentRequest {
  /** The function first, in a word or two: Rename, Duplicate, Archive. */
  fn: string;
  icon: StudioIconName;
  /** What it means or what to tell the agent, in one short line. */
  detail: string;
  /** The prompt copied for the agent's chat. */
  request: string;
}
</script>

<script setup lang="ts">
import { useStudioContext } from "../../platform/app/context";
import { studioIcons } from "../iconRegistry";
import { copyPromptForAgent } from "../projects/copyPrompt";

defineOptions({ name: "StudioAgentRequests" });

/**
 * The designer works with their AI agent's chat beside the studio and acts through it
 * (owner, 2026-12-11), so the studio never does the work itself: a click copies a prompt
 * for the agent, and a toast says to paste it in the chat.
 */
defineProps<{ title: string; items: AgentRequest[]; note?: string }>();
const emit = defineEmits<{ copied: [] }>();

const studio = useStudioContext();

async function copyRequest(prompt: string) {
  await copyPromptForAgent(studio, prompt);
  emit("copied");
}
</script>

<template>
  <div class="ui-select-group">
    <div class="ui-select-group-label">{{ title }}</div>
    <button
      v-for="item in items"
      :key="item.fn"
      type="button"
      role="menuitem"
      class="ui-select-opt studio-request"
      @click="copyRequest(item.request)"
    >
      <span class="studio-request-fn">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path :d="studioIcons[item.icon]" />
        </svg>
        {{ item.fn }}
      </span>
      <svg class="studio-request-copy" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path :d="studioIcons.copy" />
      </svg>
      <span class="studio-request-detail">{{ item.detail }}</span>
    </button>
    <p class="studio-request-note">{{ note ?? "Each one copies a prompt for your AI agent." }}</p>
  </div>
</template>
