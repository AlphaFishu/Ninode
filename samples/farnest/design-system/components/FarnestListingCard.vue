<script setup lang="ts">
import { computed, ref } from "vue";
import FarnestIcon from "./FarnestIcon.vue";

defineOptions({ name: "FarnestListingCard" });

export interface FarnestCardPhoto {
  src: string;
  caption?: string;
}

const props = withDefaults(
  defineProps<{
    image: string;
    images?: readonly FarnestCardPhoto[];
    location: string;
    subtitle: string;
    dates: string;
    priceNight: number;
    nights?: number;
    rating: number;
    guestFavorite?: boolean;
    saved?: boolean;
    showTotal?: boolean;
  }>(),
  {
    images: undefined,
    nights: 3,
    guestFavorite: false,
    saved: false,
    showTotal: false,
  },
);

const emit = defineEmits<{
  open: [];
  "toggle-save": [];
}>();

const photos = computed<readonly FarnestCardPhoto[]>(() =>
  props.images && props.images.length > 0 ? props.images : [{ src: props.image }],
);

const activeIndex = ref(0);

function onTrackScroll(ev: Event) {
  const el = ev.currentTarget as HTMLElement | null;
  if (!el || el.clientWidth <= 0) return;
  const idx = Math.round(el.scrollLeft / el.clientWidth);
  activeIndex.value = Math.max(0, Math.min(photos.value.length - 1, idx));
}
</script>

<template>
  <article class="nw-card">
    <div class="nw-card-media" @click="emit('open')">
      <div
        v-if="photos.length > 1"
        class="nw-card-track"
        @scroll.passive="onTrackScroll"
      >
        <img
          v-for="(photo, idx) in photos"
          :key="photo.src + idx"
          :src="photo.src"
          :alt="photo.caption || location"
          class="nw-card-img nw-card-slide"
          loading="lazy"
        />
      </div>
      <img
        v-else
        :src="photos[0]?.src ?? image"
        :alt="photos[0]?.caption || location"
        class="nw-card-img"
        loading="lazy"
      />
      <span v-if="guestFavorite" class="nw-card-tag">
        <span class="nw-card-tag-dot" aria-hidden="true" />
        Guest pick
      </span>
      <button
        type="button"
        class="nw-card-heart"
        :class="{ 'nw-card-heart--saved': saved }"
        :aria-label="saved ? `Remove ${location} from wishlists` : `Save ${location} to wishlists`"
        :aria-pressed="saved"
        @click.stop="emit('toggle-save')"
      >
        <FarnestIcon role="heart" :size="18" :stroke-width="2" :filled="saved" />
      </button>
      <div v-if="photos.length > 1" class="nw-card-dots" aria-hidden="true">
        <span
          v-for="(photo, idx) in photos"
          :key="photo.src + idx"
          class="nw-dot"
          :class="{ 'nw-dot--on': idx === activeIndex }"
        />
      </div>
    </div>

    <button type="button" class="nw-card-body" @click="emit('open')">
      <div class="nw-card-top">
        <strong class="nw-card-loc">{{ location }}</strong>
        <span class="nw-card-rating nw-num">
          <FarnestIcon role="star" :size="12" :filled="true" />
          {{ rating.toFixed(2) }}
        </span>
      </div>
      <span class="nw-card-sub">{{ subtitle }}</span>
      <div class="nw-card-foot">
        <span class="nw-card-dates">{{ dates }}</span>
        <span class="nw-card-price nw-num">
          <template v-if="showTotal">
            <strong>${{ (priceNight * nights).toLocaleString() }}</strong>
            <span>total</span>
          </template>
          <template v-else>
            <strong>${{ priceNight.toLocaleString() }}</strong>
            <span>/ night</span>
          </template>
        </span>
      </div>
    </button>
  </article>
</template>

<style scoped>
.nw-card {
  display: grid;
  gap: var(--app-group-gap);
}
.nw-card-media {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: var(--app-radius-card);
  overflow: hidden;
  background: var(--app-color-surface-sunken);
  cursor: pointer;
}
.nw-card-track {
  display: flex;
  width: 100%;
  height: 100%;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
}
.nw-card-track::-webkit-scrollbar {
  display: none;
}
.nw-card-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.nw-card-slide {
  flex: 0 0 100%;
  scroll-snap-align: start;
}
.nw-card-tag {
  position: absolute;
  top: var(--app-space-12);
  left: var(--app-space-12);
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-4);
  padding: var(--app-space-4) var(--app-space-12);
  border-radius: var(--app-radius-xs);
  background: var(--app-color-surface-frosted);
  color: var(--app-color-text);
  font: var(--app-font-caption);
  font-weight: 600;
  white-space: nowrap;
  box-shadow: var(--app-shadow-floating);
  backdrop-filter: blur(8px);
}
.nw-card-tag-dot {
  width: var(--app-space-8);
  height: var(--app-space-8);
  border-radius: var(--app-radius-full);
  background: var(--app-color-background-brand);
}
.nw-card-heart {
  position: absolute;
  top: var(--app-space-12);
  right: var(--app-space-12);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-size-control-sm);
  height: var(--app-size-control-sm);
  border: 0;
  border-radius: var(--app-radius-xs);
  background: var(--app-color-surface-frosted);
  color: var(--app-color-text);
  box-shadow: var(--app-shadow-floating);
  backdrop-filter: blur(8px);
  transition:
    transform var(--app-duration-fast) var(--app-ease-standard),
    color var(--app-duration-fast) var(--app-ease-standard);
}
.nw-card-heart:active {
  transform: scale(0.88);
}
.nw-card-heart--saved {
  color: var(--app-color-text-brand);
}
.nw-card-dots {
  position: absolute;
  bottom: var(--app-space-12);
  left: 50%;
  transform: translateX(-50%);
  display: inline-flex;
  gap: var(--app-space-4);
  pointer-events: none;
}
.nw-dot {
  width: var(--app-space-4);
  height: var(--app-space-4);
  border-radius: var(--app-radius-full);
  background: var(--app-color-overlay-light);
  transition: width var(--app-duration-fast) var(--app-ease-standard);
}
.nw-dot--on {
  width: var(--app-space-12);
  background: var(--app-color-surface);
}
.nw-card-body {
  display: grid;
  gap: var(--app-space-4);
  padding: 0;
  border: 0;
  background: transparent;
  text-align: left;
}
.nw-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-inline-gap);
}
.nw-card-loc {
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nw-card-rating {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-4);
  font: var(--app-font-subhead);
  font-weight: 500;
  color: var(--app-color-text-on-brand-subtle);
}
.nw-card-sub {
  font: var(--app-font-subhead);
  color: var(--app-color-text-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nw-card-foot {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--app-inline-gap);
  margin-top: var(--app-space-2);
}
.nw-card-dates {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
.nw-card-price {
  display: inline-flex;
  align-items: baseline;
  gap: var(--app-space-4);
  font: var(--app-font-subhead);
  color: var(--app-color-text);
}
.nw-card-price strong {
  font: var(--app-font-body-strong);
  color: var(--app-color-text);
}
.nw-card-price span {
  font: var(--app-font-caption);
  color: var(--app-color-text-tertiary);
}
</style>
