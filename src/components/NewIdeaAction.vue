<template>
  <div class="new-idea-action" :inert="inert" :style="{ '--pin-top': pinTop }">
    <ActionButton
      v-if="state !== 'pin'"
      ref="mainButton"
      class="new-idea-fab"
      presentation="circle-label"
      :class="{ 'is-morphing': morphing, 'is-morph-circle': morphPhase === 'reverse-expand' }"
      :style="reverseTravelOffset ? { translate: reverseTravelOffset } : undefined"
      :theme="theme"
      :variant="state === 'new' ? variant : 'neutral'"
      :icon="state === 'new' ? 'plus' : 'xmark'"
      :label="state === 'new' ? 'New' : 'Close'"
      @click="state === 'new' ? emit('new') : emit('close')"
    />
    <ActionButton
      v-else
      ref="mainButton"
      class="new-idea-fab is-primary is-pin-continue"
      presentation="text"
      :class="{ 'is-morphing': morphing, 'is-morph-prep': morphPhase === 'travel' && morphing, 'is-morph-circle': morphPhase === 'reverse-expand' }"
      :theme="theme"
      :variant="variant"
      layout="floating"
      label="Set pin and continue"
      :disabled="!pinReady"
      data-testid="pin-and-continue"
      @click="emit('set-pin')"
    />
    <ActionButton
      v-if="state === 'pin'"
      class="cancel-pin-button"
      presentation="text"
      :theme="theme"
      variant="neutral"
      layout="floating"
      label="Cancel pin"
      @click="emit('cancel-pin')"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue';
import ActionButton from './ActionButton.vue';

/** New idea map action, including the temporary pin-confirmation and cancel actions. */
defineProps({
  state: { type: String, default: 'new', validator: value => ['new', 'pin', 'close'].includes(value) },
  theme: { type: String, default: 'light', validator: value => ['light', 'dark'].includes(value) },
  variant: { type: String, default: 'primary', validator: value => ['neutral', 'primary', 'secondary'].includes(value) },
  pinTop: { type: String, default: '50%' },
  pinReady: { type: Boolean, default: true },
  inert: Boolean,
  morphing: Boolean,
  morphPhase: { type: String, default: 'idle' },
  reverseTravelOffset: { type: String, default: '' },
});

const mainButton = ref(null);
function getMainButtonElement() { return mainButton.value?.$el || null; }
defineExpose({ getMainButtonElement });
const emit = defineEmits(['new', 'set-pin', 'cancel-pin', 'close']);
</script>

<style scoped>
.new-idea-action {
  /* The primary button is centered on its top coordinate. Cancel starts
     below it and needs its full 48px height plus the 4px button margin. */
  --pin-cancel-offset: 60px;
  --pin-clearance: max(12px, var(--app-safe-area-bottom, 0px));
  --pin-confirm-top: min(calc(var(--pin-top) + 100px), calc(100% - var(--pin-clearance) - var(--pin-cancel-offset) - 52px));
}
.is-pin-continue { top: var(--pin-confirm-top); }
.cancel-pin-button { top: calc(var(--pin-confirm-top) + var(--pin-cancel-offset)); }
@media (max-height: 480px), (max-width: 440px) {
  .new-idea-action { --pin-cancel-offset: 36px; }
}
@media (max-width: 440px) and (min-height: 480px) {
  /* Keep clear of List (72px + its 2rem inset) while leaving space for
     the crosshair above the actions on shorter phones. */
  .new-idea-action { --pin-clearance: min(calc(2rem + 80px), calc(50% - 140px)); }
}
@media (prefers-reduced-motion: reduce) {
  .new-idea-fab.is-pin-continue { transition: none; }
  .cancel-pin-button { animation: none; }
}
</style>
