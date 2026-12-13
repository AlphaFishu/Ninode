<script setup lang="ts">
import { computed } from "vue";
import { useStudioContext } from "../../../../src/platform/app/context";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { NestwayData } from "../data/types";
import { nestwaySession } from "../data/session";
import { NestwayButton, NestwayIcon } from "../../design-system/components";

defineOptions({ name: "NestwayNotificationsPage" });

const props = defineProps<{ data: NestwayData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();
const studio = useStudioContext<NestwayData>();

interface NotificationItem {
  id: string;
  icon: string;
  title: string;
  body: string;
  time: string;
  unread: boolean;
  action?: ScreenAction;
}

const items = computed<NotificationItem[]>(() => {
  const readSet = new Set(nestwaySession.readNotificationIds);
  const list: NotificationItem[] = [];

  for (const thread of props.data.threads) {
    const latest = thread.messages[thread.messages.length - 1];
    if (!latest) continue;
    const id = `notif-thread-${thread.id}`;
    list.push({
      id,
      icon: "tab-messages",
      title: `${thread.hostName} sent a message`,
      body: latest.text,
      time: latest.time,
      unread: thread.unread && !readSet.has(id),
      action: { id: "open-thread", payload: { threadId: thread.id } },
    });
  }

  for (const trip of props.data.trips) {
    if (trip.status === "confirmed" || trip.status === "pending") {
      const id = `notif-trip-${trip.id}`;
      list.push({
        id,
        icon: "tab-trips",
        title:
          trip.status === "confirmed"
            ? `Check-in ready for ${trip.location}`
            : `Waiting for ${trip.hostName} to confirm`,
        body:
          trip.status === "confirmed"
            ? `${trip.dates} · Confirmation code ${trip.confirmationCode}`
            : `${trip.title} · ${trip.dates}`,
        time: trip.status === "confirmed" ? "2h ago" : "Just now",
        unread: !readSet.has(id),
        action: { id: "open-trips" },
      });
    }
  }

  if (props.data.savedIds.length >= 2) {
    const savedSpot = props.data.listings.find((l) => props.data.savedIds.includes(l.id));
    if (savedSpot) {
      const id = "notif-saved-availability";
      list.push({
        id,
        icon: "heart",
        title: `New summer dates opened in ${savedSpot.location}`,
        body: `${savedSpot.title} now has open 3-night slots starting at $${savedSpot.priceNight}/night.`,
        time: "1d ago",
        unread: !readSet.has(id),
        action: { id: "open-listing", payload: { listingId: savedSpot.id } },
      });
    }
  }

  const latestPast = props.data.trips.find((t) => t.status === "past");
  if (latestPast) {
    const id = `notif-review-${latestPast.id}`;
    list.push({
      id,
      icon: "star",
      title: `How was your stay in ${latestPast.location}?`,
      body: `Share a quick note for ${latestPast.hostName} to help fellow travelers choose with confidence.`,
      time: "5d ago",
      unread: false,
      action: { id: "open-trips" },
    });
  }

  if (props.data.guest.travelCredit > 0) {
    const id = "notif-credit";
    list.push({
      id,
      icon: "sparkles",
      title: `You have $${props.data.guest.travelCredit} in travel credit`,
      body: "Applied automatically on your next eligible stay at checkout.",
      time: "3d ago",
      unread: !readSet.has(id),
      action: { id: "open-explore" },
    });
  }

  if (props.data.guest.identityVerified) {
    const id = "notif-verified";
    list.push({
      id,
      icon: "shield-check",
      title: "Identity verification confirmed",
      body: "Your profile is verified for Instant Book stays.",
      time: "1w ago",
      unread: false,
    });
  }

  return list;
});

const unreadCount = computed(() => items.value.filter((i) => i.unread).length);

function openNotification(item: NotificationItem) {
  if (!nestwaySession.readNotificationIds.includes(item.id)) {
    nestwaySession.readNotificationIds.push(item.id);
  }
  if (item.action) {
    emit("action", item.action);
  }
}

function markAllRead() {
  for (const item of items.value) {
    if (!nestwaySession.readNotificationIds.includes(item.id)) {
      nestwaySession.readNotificationIds.push(item.id);
    }
  }
  studio.showToast("All notifications marked as read");
}
</script>

<template>
  <div class="nw-notifs">
    <div v-if="items.length" class="nw-notifs-bar">
      <span class="nw-notifs-count">
        {{ unreadCount > 0 ? `${unreadCount} unread` : "All caught up" }}
      </span>
      <button
        v-if="unreadCount > 0"
        type="button"
        class="nw-notifs-mark"
        @click="markAllRead"
      >
        Mark all read
      </button>
    </div>

    <div v-if="items.length" class="nw-notifs-list">
      <button
        v-for="item in items"
        :key="item.id"
        type="button"
        class="nw-notif-row"
        :class="{ 'nw-notif-row--unread': item.unread }"
        @click="openNotification(item)"
      >
        <span class="nw-notif-icon">
          <NestwayIcon :role="item.icon" :size="20" />
        </span>
        <div class="nw-notif-copy">
          <div class="nw-notif-top">
            <strong>{{ item.title }}</strong>
            <span class="nw-notif-time">{{ item.time }}</span>
          </div>
          <p>{{ item.body }}</p>
        </div>
        <span v-if="item.unread" class="nw-notif-dot" aria-label="Unread" />
      </button>
    </div>

    <div v-else class="nw-notifs-empty">
      <span class="nw-notifs-empty-icon">
        <NestwayIcon role="bell" :size="24" />
      </span>
      <strong>No notifications yet</strong>
      <p>Booking updates, host replies, and trip reminders will appear here.</p>
      <NestwayButton variant="outline" size="sm" @click="emit('action', { id: 'open-explore' })">
        Explore stays
      </NestwayButton>
    </div>
  </div>
</template>

<style scoped>
.nw-notifs {
  display: flex;
  flex-direction: column;
  padding: var(--app-space-12) var(--app-screen-margin) var(--app-space-24);
  gap: var(--app-space-12);
}
.nw-notifs-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: var(--app-space-32);
}
.nw-notifs-count {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-notifs-mark {
  padding: var(--app-space-4) var(--app-space-8);
  border: 0;
  border-radius: var(--app-radius-xs);
  background: transparent;
  color: var(--app-color-text);
  font: var(--app-font-caption);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: var(--app-space-2);
}
.nw-notifs-mark:active {
  background: var(--app-color-surface-sunken);
}
.nw-notifs-list {
  display: grid;
}
.nw-notif-row {
  display: flex;
  align-items: flex-start;
  gap: var(--app-space-12);
  width: 100%;
  min-height: var(--app-size-touch);
  padding: var(--app-space-16) 0;
  border: 0;
  border-bottom: 1px solid var(--app-color-border-subtle);
  background: transparent;
  color: var(--app-color-text);
  text-align: left;
}
.nw-notif-row:last-child {
  border-bottom: 0;
}
.nw-notif-row:active {
  background: var(--app-color-surface-sunken);
}
.nw-notif-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-touch);
  height: var(--app-size-touch);
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface-sunken);
  color: var(--app-color-text);
}
.nw-notif-row--unread .nw-notif-icon {
  background: var(--app-color-background-brand-subtle);
  color: var(--app-color-text-brand);
}
.nw-notif-copy {
  flex: 1;
  min-width: 0;
  display: grid;
  gap: var(--app-space-4);
}
.nw-notif-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--app-space-8);
}
.nw-notif-top strong {
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
}
.nw-notif-time {
  flex: none;
  font: var(--app-font-caption-small);
  color: var(--app-color-text-tertiary);
}
.nw-notif-copy p {
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.nw-notif-dot {
  flex: none;
  width: var(--app-space-8);
  height: var(--app-space-8);
  margin-top: var(--app-space-8);
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-brand);
}
.nw-notifs-empty {
  flex: 1;
  display: grid;
  align-content: center;
  justify-items: center;
  gap: var(--app-space-8);
  padding: var(--app-space-32) var(--app-space-16);
  text-align: center;
}
.nw-notifs-empty-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-control-lg);
  height: var(--app-size-control-lg);
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface-sunken);
  color: var(--app-color-text-tertiary);
}
.nw-notifs-empty strong {
  font: var(--app-font-title-3);
  color: var(--app-color-text);
}
.nw-notifs-empty p {
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
}
</style>
