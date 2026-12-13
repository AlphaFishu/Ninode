<script setup lang="ts">
import { computed } from "vue";
import "./booking.css";
import { AppBottomBar } from "../../../../../src/platform/app/AppBottomBar";
import type { MeridianData } from "../../data/types";
import { meridianSession } from "../../data/session";
import { tripPrice } from "../../data/trip";
import { MeridianButton } from "../../../design-system/components";
import { useText, type Words } from "../../i18n";

/**
 * The bottom of every booking step: what the trip comes to on the left, the price first with
 * "total" said after it, and one button on the right that names what happens next. Nothing else
 * lives in the bar: the price line by line is on Review (owner, 2026-12-09: "why we need a detail
 * button on sticky?"). A page may put one line of its own above the bar (the seat page says which
 * seat is chosen).
 */
defineOptions({ name: "MeridianBookingBar" });

const props = withDefaults(
  defineProps<{
    data: MeridianData;
    /** The words on the button: the next step by name. */
    next: string;
    disabled?: boolean;
    loading?: boolean;
    /** Said in place of the total when something on the page is still missing. */
    hint?: string;
    /** Leave the total out (changing the seat of a flight already booked). */
    plain?: boolean;
  }>(),
  { disabled: false, loading: false, hint: "", plain: false },
);
const emit = defineEmits<{ next: [] }>();

const { t, money } = useText();
const words = {
  total: { en: "total", fr: "total", de: "Total" },
} satisfies Words;

const price = computed(() => tripPrice(meridianSession.trip, props.data.traveler));
</script>

<template>
  <AppBottomBar fill="surface">
    <div class="mvb-bar-wrap">
      <slot name="above" />
      <div class="mvb-bar">
        <span v-if="props.plain" class="mvb-bar-total mvb-hint"><slot name="plain" /></span>
        <span v-else-if="props.hint" class="mvb-bar-total mvb-hint"><small>{{ props.hint }}</small></span>
        <span v-else class="mvb-bar-total mvb-bar-sum"><strong>{{ money(price.total) }}</strong><small>{{ t(words.total) }}</small></span>
        <MeridianButton variant="primary" size="lg" :disabled="props.disabled" :loading="props.loading" @click="emit('next')">
          {{ props.next }}
        </MeridianButton>
      </div>
    </div>
  </AppBottomBar>
</template>
