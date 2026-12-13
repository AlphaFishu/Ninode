<script setup lang="ts">
import { computed, ref } from "vue";
import { useStudioContext } from "../../../../src/platform/app/context";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { NestwayData } from "../data/types";

defineOptions({ name: "NestwayMessagesPage" });

const props = defineProps<{ data: NestwayData }>();
const studio = useStudioContext<NestwayData>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();

const filter = ref<"all" | "unread" | "upcoming">("all");

const unreadCount = computed(() => props.data.threads.filter((t) => t.unread).length);

const visibleThreads = computed(() => {
  if (filter.value === "unread") {
    return props.data.threads.filter((t) => t.unread);
  }
  if (filter.value === "upcoming") {
    return props.data.threads.filter(
      (t) => t.statusLabel.startsWith("Confirmed") || t.statusLabel.startsWith("Inquiry"),
    );
  }
  return props.data.threads;
});

function openThread(id: string) {
  studio.editPreviewData((cur) => {
    const t = cur.threads.find((item) => item.id === id);
    if (t) t.unread = false;
  });
  emit("action", { id: "open-thread", payload: { threadId: id } });
}
</script>

<template>
  <div class="nw-msg-page">
    <header class="nw-page-head">
      <h1>Messages</h1>
      <span v-if="unreadCount" class="nw-unread-count nw-num">{{ unreadCount }} unread</span>
    </header>

    <div class="nw-msg-pills">
      <button
        type="button"
        class="nw-pill"
        :class="{ 'nw-pill--on': filter === 'all' }"
        @click="filter = 'all'"
      >
        All ({{ data.threads.length }})
      </button>
      <button
        type="button"
        class="nw-pill"
        :class="{ 'nw-pill--on': filter === 'unread' }"
        @click="filter = 'unread'"
      >
        Unread{{ unreadCount ? ` (${unreadCount})` : "" }}
      </button>
      <button
        type="button"
        class="nw-pill"
        :class="{ 'nw-pill--on': filter === 'upcoming' }"
        @click="filter = 'upcoming'"
      >
        Upcoming
      </button>
    </div>

    <div v-if="visibleThreads.length" class="nw-thread-list">
      <button
        v-for="thread in visibleThreads"
        :key="thread.id"
        type="button"
        class="nw-thread-row"
        @click="openThread(thread.id)"
      >
        <img
          :src="thread.image"
          :alt="thread.listingTitle"
          class="nw-thread-img"
          loading="lazy"
        />
        <div class="nw-thread-copy">
          <div class="nw-thread-top">
            <strong>{{ thread.hostName }}</strong>
            <small>{{
              thread.messages[thread.messages.length - 1]?.time
            }}</small>
          </div>
          <p
            class="nw-thread-preview"
            :class="{ 'nw-thread-preview--unread': thread.unread }"
          >
            {{ thread.messages[thread.messages.length - 1]?.text }}
          </p>
          <span class="nw-thread-sub"
            >{{ thread.statusLabel }} · {{ thread.listingTitle }}</span
          >
        </div>
        <span v-if="thread.unread" class="nw-unread-dot" aria-label="Unread" />
      </button>
    </div>

    <div v-else class="nw-msg-empty">
      <strong>All caught up</strong>
      <p>No conversations match this filter right now.</p>
    </div>
  </div>
</template>

<style scoped>
.nw-msg-page {
  display: flex;
  flex-direction: column;
  min-height: 100%;
  padding: 0 var(--app-screen-margin) var(--app-space-32);
  gap: var(--app-space-16);
}
.nw-page-head {
  position: sticky;
  top: 0;
  z-index: 15;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--app-inline-gap);
  margin: 0 calc(var(--app-screen-margin) * -1);
  padding: calc(var(--app-space-16) - var(--app-header-collapse, 0) * var(--app-space-8))
    var(--app-screen-margin)
    calc(var(--app-space-12) - var(--app-header-collapse, 0) * var(--app-space-4));
  background: var(--app-color-surface);
}
.nw-page-head::after {
  content: "";
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 1px;
  background: var(--app-color-border-subtle);
  opacity: var(--app-header-collapse, 0);
  pointer-events: none;
}
.nw-page-head h1 {
  font: var(--app-font-title-1);
  letter-spacing: var(--app-tracking-title-1);
  transform-origin: left center;
  transform: scale(calc(1 - var(--app-header-collapse, 0) * 0.28));
  will-change: transform;
}
.nw-unread-count {
  font: var(--app-font-caption);
  font-weight: 600;
  color: var(--app-color-text-on-brand-subtle);
}
.nw-msg-pills {
  display: flex;
  gap: var(--app-inline-gap);
}
.nw-pill {
  padding: var(--app-space-8) var(--app-space-12);
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-xs);
  background: var(--app-color-surface);
  color: var(--app-color-text-secondary);
  font: var(--app-font-caption);
  font-weight: 600;
}
.nw-pill--on {
  border-color: var(--app-color-border-bold);
  background: var(--app-color-background-neutral-bold);
  color: var(--app-color-text-inverse);
}
.nw-thread-list {
  display: grid;
}
.nw-thread-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--app-group-gap);
  padding: var(--app-space-12) 0;
  border: 0;
  border-bottom: 1px solid var(--app-color-border-subtle);
  background: transparent;
  text-align: left;
}
.nw-thread-row:last-child {
  border-bottom: 0;
}
.nw-thread-img {
  width: 56px;
  height: 56px;
  border-radius: var(--app-radius-xs);
  object-fit: cover;
  flex: none;
}
.nw-thread-copy {
  flex: 1;
  min-width: 0;
  display: grid;
  gap: var(--app-space-2);
}
.nw-thread-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--app-inline-gap);
}
.nw-thread-top strong {
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
}
.nw-thread-top small {
  font: var(--app-font-caption-small);
  color: var(--app-color-text-tertiary);
}
.nw-thread-preview {
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nw-thread-preview--unread {
  color: var(--app-color-text);
  font-weight: 600;
}
.nw-thread-sub {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nw-unread-dot {
  width: var(--app-space-8);
  height: var(--app-space-8);
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-brand);
  flex: none;
}
.nw-msg-empty {
  display: grid;
  gap: var(--app-space-4);
  padding: var(--app-space-24) 0;
}
.nw-msg-empty strong {
  font: var(--app-font-title-3);
}
.nw-msg-empty p {
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
}
</style>
