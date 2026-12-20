<template>
  <div class="photo-slider" :class="{ 'photo-slider-fill': fillAvailable }">
    <div
      ref="photoViewer"
      data-testid="photo-swipe-viewer"
      class="hide-scrollbar photo-slider__viewer"
      :class="edgeToEdge ? 'photo-slider__viewer--edge-to-edge' : 'photo-slider__viewer--contained'"
      :style="{ ...(fillAvailable ? {} : viewerStyle), scrollPaddingInline: edgeToEdge ? '1.5rem' : '0' }"
      role="region"
      tabindex="0"
      aria-label="Photos; swipe horizontally to browse"
      @scroll.passive="updateActivePhotoIndex"
    >
      <div
        v-for="(photo, index) in photos"
        :key="photo.id || index"
        class="photo-slider__slide"
      >
        <div class="photo-slider__frame">
          <img
            :src="photo.dataUrl || photo.url"
            :alt="photo.caption || `Photo ${index + 1}`"
            class="photo-slider__image"
            :class="{ 'photo-slider__image--preview': !editable }"
            @click="!editable && $emit('preview', index)"
          />
          <button
            v-if="editable"
            type="button"
            @click="$emit('remove', index)"
            class="photo-remove-button map-ui-button"
            :aria-label="`Remove photo ${index + 1}`"
          >
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </div>
        <input
          v-if="editable"
          type="text"
          :value="photo.caption"
          @input="$emit('caption-change', index, $event.target.value)"
          placeholder="Add photo caption (optional)..."
          :aria-label="`Caption for photo ${index + 1}`"
          class="photo-slider__caption-input"
        />
        <p v-else-if="photo.caption" class="photo-slider__caption">
          {{ photo.caption }}
        </p>
      </div>
    </div>
    <div v-if="photos.length > 1" class="photo-slider__navigation" aria-label="Photo navigation">
      <button type="button" @click="scrollToPhoto(activeIndex - 1)" :disabled="activeIndex === 0" aria-label="Previous photo" class="photo-slider__navigation-button">
        <i class="fa-solid fa-chevron-left"></i>
      </button>
      <div class="photo-slider__pagination">
        <button
          v-for="(_, index) in photos"
          :key="index"
          type="button"
          @click="scrollToPhoto(index)"
          :aria-label="`Show photo ${index + 1}`"
          :aria-current="activeIndex === index ? 'true' : undefined"
          class="photo-slider__dot"
          :class="activeIndex === index ? 'is-active' : undefined"
        ></button>
        <span class="photo-slider__count">{{ activeIndex + 1 }} / {{ photos.length }}</span>
      </div>
      <button type="button" @click="scrollToPhoto(activeIndex + 1)" :disabled="activeIndex === photos.length - 1" aria-label="Next photo" class="photo-slider__navigation-button">
        <i class="fa-solid fa-chevron-right"></i>
      </button>
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';

const props = defineProps({
  photos: { type: Array, default: () => [] },
  editable: { type: Boolean, default: false },
  edgeToEdge: { type: Boolean, default: false },
  fillAvailable: { type: Boolean, default: false },
  activeIndex: { type: Number, default: 0 },
});
const emit = defineEmits(['update:activeIndex', 'remove', 'caption-change', 'preview']);
const photoViewer = ref(null);
let alignmentFrame;
const viewerStyle = {
  height: 'min(50vh, 28rem)',
  maxHeight: 'calc(100dvh - 17rem)',
};

function photoScrollAdvance(viewer) {
  const firstSlide = viewer.firstElementChild;
  if (!firstSlide) return viewer.clientWidth;
  const gap = Number.parseFloat(window.getComputedStyle(viewer).columnGap) || 0;
  return firstSlide.getBoundingClientRect().width + gap;
}

function updateActivePhotoIndex() {
  const viewer = photoViewer.value;
  if (!viewer || viewer.clientWidth === 0) return;
  emit('update:activeIndex', Math.max(0, Math.min(
    props.photos.length - 1,
    Math.round(viewer.scrollLeft / photoScrollAdvance(viewer)),
  )));
}

function scrollToPhoto(index, behavior = 'smooth') {
  const viewer = photoViewer.value;
  if (!viewer) return;
  const targetIndex = Math.max(0, Math.min(index, props.photos.length - 1));
  cancelAnimationFrame(alignmentFrame);
  const left = targetIndex * photoScrollAdvance(viewer);
  if (behavior !== 'smooth' || !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    viewer.scrollTo({ left, behavior });
    return;
  }
  viewer.scrollTo({ left, behavior: 'instant' });
  // Chromium can apply one last frame of an interrupted smooth scroll.
  // Restore the chosen slide if that frame moved it away from its snap point.
  alignmentFrame = requestAnimationFrame(() => {
    if (Math.abs(viewer.scrollLeft - left) > 1) viewer.scrollTo({ left, behavior: 'instant' });
  });
}

onMounted(() => scrollToPhoto(props.activeIndex, 'auto'));
onBeforeUnmount(() => cancelAnimationFrame(alignmentFrame));

defineExpose({ scrollToPhoto });
</script>

<style scoped>
.photo-slider { display: grid; gap: 8px; }
.photo-slider__viewer { display: flex; min-height: 0; gap: 12px; overflow-x: auto; overflow-y: hidden; overscroll-behavior-x: contain; scroll-snap-type: x mandatory; touch-action: pan-x; }
.photo-slider__viewer--edge-to-edge { width: calc(100% + 3rem); margin-inline: -1.5rem; padding-inline: 1.5rem; }
.photo-slider__viewer--contained { width: 100%; }
.photo-slider__viewer:focus-visible { outline: 2px solid currentColor; outline-offset: -2px; }
.photo-slider__slide { position: relative; display: flex; width: 100%; height: 100%; flex: none; flex-direction: column; scroll-snap-align: start; }
.photo-slider__frame { position: relative; width: 100%; min-height: 0; flex-grow: 1; overflow: hidden; border: 1px solid #e4e4e7; border-radius: .5rem .5rem 0 0; background: #18181b; }
.dark .photo-slider__frame { border-color: #3f3f46; }
.photo-slider__image { display: block; width: 100%; height: 100%; object-fit: contain; }
.photo-slider__image--preview { cursor: pointer; }
.photo-slider__caption-input, .photo-slider__caption { display: block; width: 100%; flex-shrink: 0; padding: 8px 12px; border: 1px solid #e4e4e7; border-top: 0; border-radius: 0 0 .5rem .5rem; background: #f4f4f5; color: #000; font-size: 12px; }
.photo-slider__caption-input { min-height: 0; }
.photo-slider__caption-input:focus { outline: none; }
.photo-slider__caption-input::placeholder { color: #a1a1aa; }
.dark .photo-slider__caption-input, .dark .photo-slider__caption { border-color: #3f3f46; background: #27272a; color: #fff; }
.photo-slider__navigation { display: flex; align-items: center; justify-content: center; gap: 12px; color: #71717a; font-size: 12px; }
.dark .photo-slider__navigation { color: #c1c9c3; }
.photo-slider__navigation-button { padding: 4px; border: 0; background: transparent; color: #3f3f46; cursor: pointer; }
.photo-slider__navigation-button:disabled { opacity: .4; cursor: default; }
.dark .photo-slider__navigation-button { color: #e4e4e7; }
.photo-slider__pagination { display: flex; align-items: center; justify-content: center; gap: 8px; }
.photo-slider__dot { width: 8px; height: 8px; padding: 0; border: 0; border-radius: 50%; background: #d4d4d8; transition: background-color 150ms ease; }
.dark .photo-slider__dot { background: #52525b; }
.photo-slider__dot.is-active { background: #2563eb; }
.photo-slider__pagination > span { margin-left: 4px; }
</style>
