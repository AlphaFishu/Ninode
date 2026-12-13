<script setup lang="ts">
import { computed, ref } from "vue";
import { useStudioContext } from "../../../../src/platform/app/context";
import type { ScreenAction } from "../../../../src/platform/app/types";
import type { NestwayData } from "../data/types";
import { nestwaySession } from "../data/session";
import {
  NestwayBadge,
  NestwayButton,
  NestwayIcon,
  NestwaySheet,
} from "../../design-system/components";

defineOptions({ name: "NestwayProfilePage" });

const props = defineProps<{ data: NestwayData }>();
const emit = defineEmits<{ action: [action: ScreenAction] }>();
const studio = useStudioContext<NestwayData>();

type ProfileSheet =
  | "none"
  | "guest-profile"
  | "host-promo"
  | "personal-info"
  | "payments"
  | "notification-prefs"
  | "security"
  | "privacy"
  | "translation"
  | "help"
  | "safety"
  | "logout";

const activeSheet = ref<ProfileSheet>("none");

const notifPerm = computed(() => studio.os.getPermissionState("notifications"));

const unreadNotifCount = computed(() => {
  const readSet = new Set(nestwaySession.readNotificationIds);
  let count = 0;
  for (const thread of props.data.threads) {
    if (thread.unread && !readSet.has(`notif-thread-${thread.id}`)) count += 1;
  }
  for (const trip of props.data.trips) {
    if (
      (trip.status === "confirmed" || trip.status === "pending") &&
      !readSet.has(`notif-trip-${trip.id}`)
    ) {
      count += 1;
    }
  }
  if (props.data.guest.travelCredit > 0 && !readSet.has("notif-credit")) count += 1;
  return count;
});

function closeSheet() {
  activeSheet.value = "none";
}

function toggleTripAlerts() {
  studio.editPreviewData((cur) => {
    cur.guest.tripAlerts = !cur.guest.tripAlerts;
  });
}

function toggleWorkTravel() {
  studio.editPreviewData((cur) => {
    cur.guest.workTravel = !cur.guest.workTravel;
  });
}

function selectPaymentMethod(method: "apple-pay" | "card-4242") {
  studio.editPreviewData((cur) => {
    cur.interactions.paymentMethod = method;
  });
  studio.showToast(method === "apple-pay" ? "Default set to Apple Pay" : "Default set to Visa •••• 4242");
}

async function manageDevicePush() {
  if (notifPerm.value.status === "permanently-denied" || notifPerm.value.isAllowed) {
    studio.os.openOsSettings("app-notifications");
    return;
  }
  const result = await studio.os.requestPermission("notifications", {
    reason: "Farnest sends check-in instructions, host replies, and booking updates.",
  });
  if (result === "granted" || result === "while-using" || result === "once") {
    studio.showToast("Push notifications enabled");
  }
}

function confirmLogout() {
  closeSheet();
  studio.clearCache("interactions");
  studio.showToast("Signed out of demo session");
  emit("action", { id: "open-explore" });
}
</script>

<template>
  <div class="nw-profile">
    <!-- Top Header: Profile title + in-app Notifications bell -->
    <header class="nw-profile-head">
      <h1>Profile</h1>
      <button
        type="button"
        class="nw-bell-btn"
        aria-label="Notifications"
        @click="emit('action', { id: 'open-notifications' })"
      >
        <NestwayIcon role="bell" :size="22" />
        <span v-if="unreadNotifCount > 0" class="nw-bell-dot" aria-hidden="true" />
      </button>
    </header>

    <!-- Authentic Farnest Show Profile row -->
    <button
      type="button"
      class="nw-profile-row"
      @click="activeSheet = 'guest-profile'"
    >
      <span class="nw-avatar" aria-hidden="true">{{ data.guest.name.slice(0, 1) }}</span>
      <span class="nw-profile-row-copy">
        <strong>{{ data.guest.name }}</strong>
        <small>Show profile</small>
      </span>
      <NestwayIcon role="disclosure" :size="18" />
    </button>

    <!-- Host with Farnest promo card -->
    <button
      type="button"
      class="nw-host-card"
      @click="activeSheet = 'host-promo'"
    >
      <span class="nw-host-copy">
        <strong>Host with Farnest</strong>
        <span>Share your home with thoughtful travelers.</span>
      </span>
      <span class="nw-host-icon" aria-hidden="true">
        <NestwayIcon role="cat-all" :size="24" />
      </span>
    </button>

    <!-- Settings section (real Farnest account settings) -->
    <section class="nw-set-group">
      <h2>Settings</h2>

      <button type="button" class="nw-set-row" @click="activeSheet = 'personal-info'">
        <NestwayIcon role="tab-profile" :size="20" />
        <span class="nw-set-label">Personal information</span>
        <NestwayIcon role="disclosure" :size="16" />
      </button>

      <button type="button" class="nw-set-row" @click="activeSheet = 'payments'">
        <NestwayIcon role="card" :size="20" />
        <span class="nw-set-label">Payments and payouts</span>
        <NestwayIcon role="disclosure" :size="16" />
      </button>

      <button type="button" class="nw-set-row" @click="activeSheet = 'notification-prefs'">
        <NestwayIcon role="bell" :size="20" />
        <span class="nw-set-label">Notifications</span>
        <NestwayIcon role="disclosure" :size="16" />
      </button>

      <button type="button" class="nw-set-row" @click="activeSheet = 'security'">
        <NestwayIcon role="shield-check" :size="20" />
        <span class="nw-set-label">Login &amp; security</span>
        <NestwayIcon role="disclosure" :size="16" />
      </button>

      <button type="button" class="nw-set-row" @click="activeSheet = 'privacy'">
        <NestwayIcon role="locked" :size="20" />
        <span class="nw-set-label">Privacy and sharing</span>
        <NestwayIcon role="disclosure" :size="16" />
      </button>

      <button type="button" class="nw-set-row" @click="activeSheet = 'translation'">
        <NestwayIcon role="info" :size="20" />
        <span class="nw-set-label">Translation &amp; currency</span>
        <span class="nw-set-val">EN · USD</span>
        <NestwayIcon role="disclosure" :size="16" />
      </button>
    </section>

    <!-- Support section -->
    <section class="nw-set-group">
      <h2>Support</h2>

      <button type="button" class="nw-set-row" @click="activeSheet = 'help'">
        <NestwayIcon role="help" :size="20" />
        <span class="nw-set-label">Visit the Help Center</span>
        <NestwayIcon role="disclosure" :size="16" />
      </button>

      <button type="button" class="nw-set-row" @click="activeSheet = 'safety'">
        <NestwayIcon role="permission" :size="20" />
        <span class="nw-set-label">Get help with a safety issue</span>
        <NestwayIcon role="disclosure" :size="16" />
      </button>
    </section>

    <!-- Footer: Log out & version -->
    <footer class="nw-profile-foot">
      <button type="button" class="nw-logout-btn" @click="activeSheet = 'logout'">
        Log out
      </button>
      <span class="nw-version">Version 25.18</span>
    </footer>

    <!-- Guest Profile Sheet -->
    <NestwaySheet :open="activeSheet === 'guest-profile'" title="About you" @close="closeSheet">
      <div class="nw-sheet-stack">
        <div class="nw-guest-card">
          <div class="nw-guest-id">
            <span class="nw-avatar nw-avatar--lg" aria-hidden="true">{{ data.guest.name.slice(0, 1) }}</span>
            <strong>{{ data.guest.name }}</strong>
            <small>{{ data.guest.city }}</small>
          </div>
          <div class="nw-guest-stats nw-num">
            <div>
              <strong>{{ data.trips.length }}</strong>
              <span>Trips</span>
            </div>
            <div>
              <strong>{{ data.savedIds.length }}</strong>
              <span>Saved</span>
            </div>
            <div>
              <strong>{{ data.guest.joinedYear }}</strong>
              <span>Joined</span>
            </div>
          </div>
        </div>

        <div class="nw-info-rows">
          <div class="nw-info-row">
            <span>Identity</span>
            <NestwayBadge :tone="data.guest.identityVerified ? 'positive' : 'neutral'">
              {{ data.guest.identityVerified ? "Confirmed" : "Not verified" }}
            </NestwayBadge>
          </div>
          <div class="nw-info-row">
            <span>Travel credit</span>
            <strong class="nw-num">${{ data.guest.travelCredit }}</strong>
          </div>
        </div>
      </div>
    </NestwaySheet>

    <!-- Host with Farnest Sheet -->
    <NestwaySheet :open="activeSheet === 'host-promo'" title="Host with Farnest" @close="closeSheet">
      <div class="nw-sheet-stack">
        <p class="nw-sheet-p">
          List your architectural home or retreat with built-in stay protection for hosts and flexible calendar pricing.
        </p>
      </div>
      <template #footer>
        <NestwayButton
          variant="primary"
          block
          @click="closeSheet(); studio.showToast('Host onboarding preview opened')"
        >
          Start hosting
        </NestwayButton>
      </template>
    </NestwaySheet>

    <!-- Personal information Sheet -->
    <NestwaySheet :open="activeSheet === 'personal-info'" title="Personal information" @close="closeSheet">
      <div class="nw-sheet-stack">
        <div class="nw-info-rows">
          <div class="nw-info-row">
            <span>Legal name</span>
            <strong>{{ data.guest.name }}</strong>
          </div>
          <div class="nw-info-row">
            <span>Home city</span>
            <strong>{{ data.guest.city }}</strong>
          </div>
          <div class="nw-info-row">
            <span>Identity verification</span>
            <strong>{{ data.guest.identityVerified ? "Verified" : "Pending" }}</strong>
          </div>
        </div>

        <div class="nw-toggle-row">
          <div>
            <strong>Farnest for Work</strong>
            <small>Show business-ready stays and receipts</small>
          </div>
          <button
            type="button"
            class="nw-switch"
            :class="{ 'nw-switch--on': data.guest.workTravel }"
            role="switch"
            :aria-checked="data.guest.workTravel"
            aria-label="Farnest for Work"
            @click="toggleWorkTravel"
          >
            <span class="nw-switch-thumb" />
          </button>
        </div>
      </div>
    </NestwaySheet>

    <!-- Payments and payouts Sheet -->
    <NestwaySheet :open="activeSheet === 'payments'" title="Payments and payouts" @close="closeSheet">
      <div class="nw-sheet-stack">
        <div class="nw-info-rows">
          <div class="nw-info-row">
            <span>Farnest travel credit</span>
            <strong class="nw-num">${{ data.guest.travelCredit }}</strong>
          </div>
        </div>

        <div class="nw-pay-list">
          <button
            type="button"
            class="nw-pay-opt"
            :class="{ 'nw-pay-opt--on': data.interactions.paymentMethod === 'apple-pay' }"
            @click="selectPaymentMethod('apple-pay')"
          >
            <span>Apple Pay</span>
            <NestwayIcon v-if="data.interactions.paymentMethod === 'apple-pay'" role="check" :size="18" />
          </button>
          <button
            type="button"
            class="nw-pay-opt"
            :class="{ 'nw-pay-opt--on': data.interactions.paymentMethod === 'card-4242' }"
            @click="selectPaymentMethod('card-4242')"
          >
            <span>Visa •••• 4242</span>
            <NestwayIcon v-if="data.interactions.paymentMethod === 'card-4242'" role="check" :size="18" />
          </button>
        </div>
      </div>
    </NestwaySheet>

    <!-- Notification preferences Sheet -->
    <NestwaySheet :open="activeSheet === 'notification-prefs'" title="Notifications" @close="closeSheet">
      <div class="nw-sheet-stack">
        <div class="nw-toggle-row">
          <div>
            <strong>Trip &amp; check-in alerts</strong>
            <small>Check-in codes, host replies, and itinerary updates</small>
          </div>
          <button
            type="button"
            class="nw-switch"
            :class="{ 'nw-switch--on': data.guest.tripAlerts }"
            role="switch"
            :aria-checked="data.guest.tripAlerts"
            aria-label="Trip and check-in alerts"
            @click="toggleTripAlerts"
          >
            <span class="nw-switch-thumb" />
          </button>
        </div>

        <button type="button" class="nw-os-push-row" @click="void manageDevicePush()">
          <div>
            <strong>Device push notifications</strong>
            <small>
              {{
                notifPerm.isAllowed
                  ? "Allowed · Manage in OS Settings"
                  : notifPerm.status === "permanently-denied"
                    ? "Off in OS Settings"
                    : "Not set · Optional system alerts"
              }}
            </small>
          </div>
          <NestwayIcon role="disclosure" :size="16" />
        </button>
      </div>
    </NestwaySheet>

    <!-- Login & security Sheet -->
    <NestwaySheet :open="activeSheet === 'security'" title="Login & security" @close="closeSheet">
      <div class="nw-info-rows">
        <div class="nw-info-row">
          <span>Government ID</span>
          <strong>{{ data.guest.identityVerified ? "Confirmed" : "Not verified" }}</strong>
        </div>
        <div class="nw-info-row">
          <span>Instant Book</span>
          <strong>{{ data.guest.instantBookEligible ? "Eligible" : "Host approval required" }}</strong>
        </div>
        <div class="nw-info-row">
          <span>Two-factor sign-in</span>
          <strong>Passkey &amp; SMS</strong>
        </div>
      </div>
    </NestwaySheet>

    <!-- Privacy and sharing Sheet -->
    <NestwaySheet :open="activeSheet === 'privacy'" title="Privacy and sharing" @close="closeSheet">
      <div class="nw-info-rows">
        <div class="nw-info-row">
          <span>Read receipts</span>
          <strong>On</strong>
        </div>
        <div class="nw-info-row">
          <span>Search engine indexing</span>
          <strong>Off</strong>
        </div>
      </div>
    </NestwaySheet>

    <!-- Translation & currency Sheet -->
    <NestwaySheet :open="activeSheet === 'translation'" title="Translation & currency" @close="closeSheet">
      <div class="nw-info-rows">
        <div class="nw-info-row">
          <span>Language</span>
          <strong>English</strong>
        </div>
        <div class="nw-info-row">
          <span>Currency</span>
          <strong>USD ($)</strong>
        </div>
        <div class="nw-info-row">
          <span>Auto-translate reviews</span>
          <strong>Enabled</strong>
        </div>
      </div>
    </NestwaySheet>

    <!-- Help Center Sheet -->
    <NestwaySheet :open="activeSheet === 'help'" title="Help Center" @close="closeSheet">
      <div class="nw-sheet-stack">
        <p class="nw-sheet-p">
          Get help with cancelling a reservation, changing trip dates, contacting your host, or checking refund timelines.
        </p>
      </div>
      <template #footer>
        <NestwayButton variant="ink" block @click="closeSheet(); emit('action', { id: 'open-trips' })">
          Get help with a trip
        </NestwayButton>
      </template>
    </NestwaySheet>

    <!-- Safety Sheet -->
    <NestwaySheet :open="activeSheet === 'safety'" title="Safety support" @close="closeSheet">
      <div class="nw-sheet-stack">
        <p class="nw-sheet-p">
          Farnest's 24-hour Safety Line connects you directly with specially trained agents during an active stay.
        </p>
      </div>
      <template #footer>
        <NestwayButton variant="ink" block @click="closeSheet">Got it</NestwayButton>
      </template>
    </NestwaySheet>

    <!-- Log out confirmation Sheet -->
    <NestwaySheet :open="activeSheet === 'logout'" title="Log out?" @close="closeSheet">
      <p class="nw-sheet-p">
        This resets your interactive Farnest preview session back to the starting screen.
      </p>
      <template #footer>
        <div class="nw-logout-actions">
          <NestwayButton variant="outline" block @click="closeSheet">Cancel</NestwayButton>
          <NestwayButton variant="ink" block @click="confirmLogout">Log out</NestwayButton>
        </div>
      </template>
    </NestwaySheet>
  </div>
</template>

<style scoped>
.nw-profile {
  display: flex;
  flex-direction: column;
  gap: var(--app-space-20);
  padding: 0 var(--app-screen-margin) var(--app-space-24);
  color: var(--app-color-text);
}
.nw-profile-head {
  position: sticky;
  top: 0;
  z-index: 15;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 calc(var(--app-screen-margin) * -1);
  padding: calc(var(--app-space-16) - var(--app-header-collapse, 0) * var(--app-space-12))
    var(--app-screen-margin)
    calc(var(--app-space-12) - var(--app-header-collapse, 0) * var(--app-space-4));
  background: var(--app-color-surface);
}
.nw-profile-head::after {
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
.nw-profile-head h1 {
  font: var(--app-font-title-1);
  letter-spacing: var(--app-tracking-title-1);
  transform-origin: left center;
  transform: scale(calc(1 - var(--app-header-collapse, 0) * 0.28));
  will-change: transform;
}
.nw-bell-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-touch);
  height: var(--app-size-touch);
  margin-right: calc(var(--app-space-8) * -1);
  border: 0;
  border-radius: var(--app-radius-full);
  background: transparent;
  color: var(--app-color-text);
}
.nw-bell-btn:active {
  background: var(--app-color-surface-sunken);
}
.nw-bell-dot {
  position: absolute;
  top: var(--app-space-8);
  right: var(--app-space-8);
  width: var(--app-space-8);
  height: var(--app-space-8);
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-brand);
  box-shadow: 0 0 0 2px var(--app-color-surface);
}
.nw-profile-row {
  display: flex;
  align-items: center;
  gap: var(--app-space-16);
  width: 100%;
  padding: 0 0 var(--app-space-20);
  border: 0;
  border-bottom: 1px solid var(--app-color-border-subtle);
  background: transparent;
  color: var(--app-color-text);
  text-align: left;
}
.nw-profile-row:active {
  opacity: 0.72;
}
.nw-avatar {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-control-lg);
  height: var(--app-size-control-lg);
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-neutral-bold);
  color: var(--app-color-text-inverse);
  font: var(--app-font-title-2);
}
.nw-avatar--lg {
  width: var(--app-space-64);
  height: var(--app-space-64);
  font: var(--app-font-title-1);
}
.nw-profile-row-copy {
  flex: 1;
  min-width: 0;
  display: grid;
  gap: var(--app-space-2);
}
.nw-profile-row-copy strong {
  font: var(--app-font-title-3);
  color: var(--app-color-text);
}
.nw-profile-row-copy small {
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
}
.nw-host-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-16);
  width: 100%;
  padding: var(--app-card-padding) var(--app-space-20);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-md);
  background: var(--app-color-surface);
  box-shadow: var(--app-shadow-raised);
  color: var(--app-color-text);
  text-align: left;
}
.nw-host-card:active {
  background: var(--app-color-surface-sunken);
}
.nw-host-copy {
  display: grid;
  gap: var(--app-space-4);
}
.nw-host-copy strong {
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
}
.nw-host-copy span {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-host-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-touch);
  height: var(--app-size-touch);
  border-radius: var(--app-radius-sm);
  background: var(--app-color-background-brand-subtle);
  color: var(--app-color-text-brand);
}
.nw-set-group {
  display: grid;
}
.nw-set-group h2 {
  font: var(--app-font-title-2);
  letter-spacing: var(--app-tracking-title-2);
  margin-bottom: var(--app-space-8);
}
.nw-set-row {
  display: flex;
  align-items: center;
  gap: var(--app-space-16);
  width: 100%;
  min-height: var(--app-size-control-md);
  padding: var(--app-space-12) 0;
  border: 0;
  border-bottom: 1px solid var(--app-color-border-subtle);
  background: transparent;
  color: var(--app-color-text);
  text-align: left;
}
.nw-set-row:active {
  background: var(--app-color-surface-sunken);
}
.nw-set-label {
  flex: 1;
  min-width: 0;
  font: var(--app-font-body);
  color: var(--app-color-text);
}
.nw-set-val {
  flex: none;
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-profile-foot {
  display: grid;
  justify-items: start;
  gap: var(--app-space-12);
  padding-top: var(--app-space-4);
}
.nw-logout-btn {
  min-height: var(--app-size-touch);
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--app-color-text);
  font: var(--app-font-body-strong);
  text-decoration: underline;
  text-underline-offset: var(--app-space-2);
}
.nw-logout-btn:active {
  opacity: 0.65;
}
.nw-version {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-sheet-stack {
  display: grid;
  gap: var(--app-space-16);
}
.nw-sheet-p {
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}
.nw-guest-card {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: var(--app-space-16);
  padding: var(--app-card-padding);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-md);
  background: var(--app-color-surface);
  box-shadow: var(--app-shadow-floating);
}
.nw-guest-id {
  display: grid;
  justify-items: center;
  gap: var(--app-space-4);
  text-align: center;
}
.nw-guest-id strong {
  font: var(--app-font-title-3);
}
.nw-guest-id small {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-guest-stats {
  display: grid;
  gap: var(--app-space-12);
  padding-left: var(--app-space-16);
  border-left: 1px solid var(--app-color-border-subtle);
}
.nw-guest-stats div {
  display: grid;
}
.nw-guest-stats strong {
  font: var(--app-font-body-strong);
}
.nw-guest-stats span {
  font: var(--app-font-caption-small);
  color: var(--app-color-text-tertiary);
}
.nw-info-rows {
  display: grid;
}
.nw-info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-12);
  min-height: var(--app-size-touch);
  padding: var(--app-space-8) 0;
  border-bottom: 1px solid var(--app-color-border-subtle);
  font: var(--app-font-subhead);
  color: var(--app-color-text-secondary);
}
.nw-info-row:last-child {
  border-bottom: 0;
}
.nw-info-row strong {
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
}
.nw-toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-12);
  padding-top: var(--app-space-8);
}
.nw-toggle-row strong {
  display: block;
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
}
.nw-toggle-row small {
  display: block;
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-os-push-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-12);
  width: 100%;
  min-height: var(--app-size-touch);
  padding: var(--app-space-12) 0 0;
  border: 0;
  border-top: 1px solid var(--app-color-border-subtle);
  background: transparent;
  color: var(--app-color-text);
  text-align: left;
}
.nw-os-push-row:active {
  opacity: 0.7;
}
.nw-os-push-row strong {
  display: block;
  font: var(--app-font-body-strong);
}
.nw-os-push-row small {
  display: block;
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-switch {
  flex: none;
  display: inline-flex;
  align-items: center;
  width: var(--app-size-touch);
  height: var(--app-space-24);
  padding: var(--app-space-2);
  border: 0;
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-neutral-strong);
  transition: background-color var(--app-duration-fast) var(--app-ease-standard);
}
.nw-switch--on {
  background: var(--app-color-background-neutral-bold);
}
.nw-switch-thumb {
  width: var(--app-space-20);
  height: var(--app-space-20);
  border-radius: var(--app-radius-full);
  background: var(--app-color-surface);
  transform: translateX(0);
  transition: transform var(--app-duration-fast) var(--app-ease-standard);
}
.nw-switch--on .nw-switch-thumb {
  transform: translateX(var(--app-space-20));
}
.nw-pay-list {
  display: grid;
  gap: var(--app-space-8);
}
.nw-pay-opt {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: var(--app-size-control-md);
  padding: 0 var(--app-space-16);
  border: 1px solid var(--app-color-border);
  border-radius: var(--app-radius-sm);
  background: var(--app-color-surface);
  color: var(--app-color-text);
  font: var(--app-font-body-strong);
}
.nw-pay-opt--on {
  border-color: var(--app-color-border-bold);
  background: var(--app-color-surface-sunken);
}
.nw-logout-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--app-space-12);
}
</style>
