<template>
  <Teleport to="body" :disabled="inline">
    <div
      class="toast-notice"
      :class="[`toast-notice--${placement}`, `toast-notice--${presentation}`, { 'toast-notice--inline': inline }, $attrs.class]"
      :style="[{ touchAction: 'auto' }, $attrs.style]"
      v-bind="forwardedAttrs"
      :role="announce ? 'status' : undefined"
      :aria-live="announce ? 'polite' : undefined"
      @pointerdown="$emit('pointerdown', $event)"
      @pointerup="$emit('pointerup', $event)"
      @pointercancel="$emit('pointercancel', $event)"
    >
      <div class="toast-notice__panel">
        <div class="toast-notice__content"><slot /></div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, useAttrs } from 'vue';

defineOptions({ inheritAttrs: false });
defineProps({
  placement: { type: String, default: 'top', validator: value => ['top', 'bottom'].includes(value) },
  /** Inline notification surfaces can be arranged by a parent stack. */
  inline: Boolean,
  presentation: { type: String, default: 'material', validator: value => ['material', 'notification'].includes(value) },
  /** A parent live region can own the announcement. */
  announce: { type: Boolean, default: true },
});
defineEmits(['pointerdown', 'pointerup', 'pointercancel']);
const attrs = useAttrs();
const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, role: _role, 'aria-live': _ariaLive, ...forwarded } = attrs;
  return forwarded;
});
</script>
