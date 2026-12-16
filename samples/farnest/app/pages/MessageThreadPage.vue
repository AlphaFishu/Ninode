<script setup lang="ts">
import { computed, ref } from "vue";
import { useStudioContext } from "../../../../src/platform/app/context";
import { usePageTitle } from "../../../../src/platform/app/usePagePresentation";
import { AppBottomBar } from "../../../../src/platform/app/AppBottomBar";
import type { FarnestData } from "../data/types";
import { farnestSession } from "../data/session";
import { FarnestIcon } from "../../design-system/components";

defineOptions({ name: "FarnestMessageThreadPage" });

const props = defineProps<{ data: FarnestData }>();
const studio = useStudioContext<FarnestData>();

const draft = ref("");

// Direct entry (page ID, flow map) opens the first thread.
const thread = computed(
  () =>
    props.data.threads.find((t) => t.id === farnestSession.selectedThreadId) ??
    props.data.threads[0],
);

usePageTitle(() => thread.value?.hostName ?? "");

function send() {
  const text = draft.value.trim();
  const id = thread.value?.id;
  if (!text || !id) return;
  draft.value = "";
  studio.editPreviewData((cur) => {
    cur.threads
      .find((t) => t.id === id)
      ?.messages.push({
        id: `m-${Date.now()}`,
        from: "guest",
        text,
        time: "Just now",
      });
  });
}
</script>

<template>
  <div class="nw-thread" data-scroll-anchor="end">
    <template v-if="thread">
      <div class="nw-thread-banner">
        <img :src="thread.image" :alt="thread.listingTitle" class="nw-thread-thumb" />
        <div class="nw-thread-banner-copy">
          <strong>{{ thread.listingTitle }}</strong>
          <span>{{ thread.statusLabel }}</span>
        </div>
      </div>

      <template v-for="msg in thread.messages" :key="msg.id">
        <span v-if="msg.dayLabel" class="nw-day-pill">{{ msg.dayLabel }}</span>
        <div
          class="nw-bubble"
          :class="msg.from === 'guest' ? 'nw-bubble--me' : 'nw-bubble--host'"
        >
          <p>{{ msg.text }}</p>
          <small>{{ msg.time }}</small>
        </div>
      </template>
    </template>

    <AppBottomBar fill="surface">
      <form class="nw-composer" @submit.prevent="send">
        <input
          v-model="draft"
          type="text"
          class="nw-composer-input"
          :placeholder="`Message ${thread?.hostName ?? ''}`"
          enterkeyhint="send"
        />
        <button
          type="submit"
          class="nw-composer-send"
          :disabled="!draft.trim()"
          aria-label="Send message"
        >
          <FarnestIcon role="send" :size="16" :stroke-width="2" />
        </button>
      </form>
    </AppBottomBar>
  </div>
</template>

<style scoped>
/* Thread fills the screen and stacks from the bottom: newest message sits on the composer. */
.nw-thread {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: var(--app-space-8);
  padding: var(--app-group-gap) var(--app-screen-margin) var(--app-space-16);
}
.nw-thread-banner {
  display: flex;
  align-items: center;
  gap: var(--app-group-gap);
  margin-bottom: auto;
  padding: var(--app-space-8) var(--app-space-12);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-control);
  background: var(--app-color-surface-sunken);
}
.nw-thread-thumb {
  width: 44px;
  height: 44px;
  border-radius: var(--app-radius-xs);
  object-fit: cover;
  flex: none;
}
.nw-thread-banner-copy {
  display: grid;
  gap: var(--app-space-2);
  min-width: 0;
}
.nw-thread-banner-copy strong {
  font: var(--app-font-subhead);
  font-weight: 600;
  color: var(--app-color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nw-thread-banner-copy span {
  font: var(--app-font-caption);
  color: var(--app-color-text-on-brand-subtle);
}
.nw-day-pill {
  align-self: center;
  margin: var(--app-space-8) 0 var(--app-space-4);
  padding: var(--app-space-2) var(--app-space-12);
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface-sunken);
  color: var(--app-color-text-tertiary);
  font: var(--app-font-caption-small);
  font-weight: 600;
}
.nw-bubble {
  max-width: 82%;
  padding: var(--app-space-8) var(--app-space-12);
  border-radius: var(--app-radius-md);
  font: var(--app-font-body);
}
.nw-bubble small {
  display: block;
  margin-top: var(--app-space-4);
  font: var(--app-font-caption-small);
  opacity: 0.7;
}
.nw-bubble--host {
  align-self: flex-start;
  background: var(--app-color-surface-sunken);
  color: var(--app-color-text);
  border-bottom-left-radius: var(--app-space-4);
}
.nw-bubble--me {
  align-self: flex-end;
  background: var(--app-color-background-brand);
  color: var(--app-color-text-on-brand);
  border-bottom-right-radius: var(--app-space-4);
}
.nw-composer {
  display: flex;
  align-items: center;
  gap: var(--app-space-4);
  padding: var(--app-space-4) var(--app-space-8) var(--app-space-4)
    var(--app-screen-margin);
  border-top: 1px solid var(--app-color-border-subtle);
}
.nw-composer-input {
  flex: 1;
  min-width: 0;
  height: var(--app-size-control-sm);
  padding: 0 var(--app-space-16);
  border: 1px solid var(--app-color-border-strong);
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface);
  font: var(--app-font-body);
  color: var(--app-color-text);
  outline: none;
}
.nw-composer-input:focus {
  border-color: var(--app-color-border-brand);
}
/* 44 pt touch target, 36 pt visible circle. */
.nw-composer-send {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: var(--app-size-touch);
  height: var(--app-size-touch);
  padding: var(--app-space-4);
  border: 0;
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-brand);
  background-clip: content-box;
  color: var(--app-color-text-on-brand);
}
.nw-composer-send:disabled {
  background-color: var(--app-color-background-neutral-strong);
}
</style>
