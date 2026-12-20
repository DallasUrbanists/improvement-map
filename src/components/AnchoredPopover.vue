<template>
  <Teleport to="body">
    <div
      v-if="rendered"
      class="anchored-popover-backdrop"
      :class="{ 'is-open': opened }"
      :style="{ zIndex: layer }"
      aria-hidden="true"
      @click.self="dismiss('backdrop')"
    ></div>
    <div
      v-if="rendered"
      ref="panel"
      class="anchored-popover-panel"
      :class="panelClass"
      :style="[panelStyle, attrs.style]"
      :inert="!opened"
      :aria-hidden="!opened || undefined"
      v-bind="forwardedAttrs"
    >
      <slot />
    </div>
  </Teleport>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, useAttrs, watch } from 'vue';

defineOptions({ inheritAttrs: false });

const props = defineProps({
  opened: { type: Boolean, default: false },
  /** The element the panel is positioned against. */
  anchor: { type: [Object, null], default: null },
  /** Stacking layer for the backdrop; the panel sits one level above it. */
  layer: { type: Number, default: 40 },
});
const emit = defineEmits(['update:opened', 'dismiss']);
const attrs = useAttrs();

const panel = ref(null);
const rendered = ref(false);
const transitionOpen = ref(false);
const position = ref({ top: '0px', left: '0px', transformOrigin: 'top center' });
const panelStyle = computed(() => ({ ...position.value, zIndex: props.layer + 1 }));
const panelClass = computed(() => [attrs.class, { 'is-open': transitionOpen.value }]);
const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, ...forwarded } = attrs;
  return forwarded;
});
let transitionTimer;
let openSequence = 0;
let focusReturn = null;

function getAnchor() {
  const anchor = props.anchor?.$el || props.anchor?.value || props.anchor;
  return typeof Element !== 'undefined' && anchor instanceof Element ? anchor : null;
}

function updatePosition() {
  const target = getAnchor();
  const element = panel.value;
  if (!target || !element || !props.opened) return;

  const bodyWidth = document.body.offsetWidth || window.innerWidth;
  const bodyHeight = document.body.offsetHeight || window.innerHeight;
  const bounds = target.getBoundingClientRect();
  const targetWidth = target.offsetWidth;
  const targetHeight = target.offsetHeight;
  const width = element.offsetWidth;
  const height = element.offsetHeight;
  const style = window.getComputedStyle(target);
  const safeTop = Number.parseFloat(style.getPropertyValue('--app-safe-area-top')) || 0;
  const safeLeft = Number.parseFloat(style.getPropertyValue('--app-safe-area-left')) || 0;
  const safeRight = Number.parseFloat(style.getPropertyValue('--app-safe-area-right')) || 0;

  let top;
  let left;
  let vertical;
  if (height < bounds.top - safeTop) {
    vertical = 'top';
    top = bounds.top - height;
    left = bounds.left + targetWidth / 2 - width / 2;
    left = Math.max(5, Math.min(left, bodyWidth - width - 5));
    if (safeLeft) left = Math.max(left, safeLeft);
    if (safeRight && left + width > bodyWidth - 5 - safeRight) left = bodyWidth - 5 - safeRight - width;
  } else if (height < bodyHeight - bounds.top - targetHeight) {
    vertical = 'bottom';
    top = bounds.top + targetHeight;
    left = bounds.left + targetWidth / 2 - width / 2;
    left = Math.max(5, Math.min(left, bodyWidth - width - 5));
    if (safeLeft) left = Math.max(left, safeLeft);
    if (safeRight && left + width > bodyWidth - 5 - safeRight) left = bodyWidth - 5 - safeRight - width;
  } else {
    vertical = 'middle';
    top = Math.max(5, Math.min(targetHeight / 2 + bounds.top - height / 2, bodyHeight - height - 5));
    left = bounds.left - width;
    if (left < 5 || left + width + safeRight > bodyWidth || left < safeLeft) {
      if (left < 5) left = bounds.left + targetWidth;
      if (left + width + safeRight > bodyWidth) left = bodyWidth - width - 5 - safeRight;
      if (left < safeLeft) left = safeLeft;
    }
  }

  const horizontal = left < bounds.left ? 'left' : 'right';
  const origins = {
    'top-left': 'bottom right',
    'top-right': 'bottom left',
    'middle-left': 'center right',
    'middle-right': 'center left',
    'bottom-left': 'top right',
    'bottom-right': 'top left',
  };
  position.value = { top: `${top}px`, left: `${left}px`, transformOrigin: origins[`${vertical}-${horizontal}`] };
}

function dismiss(reason) {
  emit('dismiss', reason);
  emit('update:opened', false);
}

function onKeydown(event) {
  if (event.key !== 'Escape' || !props.opened) return;
  event.preventDefault();
  event.stopPropagation();
  dismiss('escape');
}

function attachWindowEvents() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  window.addEventListener('resize', updatePosition);
  document.addEventListener('keydown', onKeydown, true);
}

function detachWindowEvents() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  window.removeEventListener('resize', updatePosition);
  document.removeEventListener('keydown', onKeydown, true);
}

watch(() => props.opened, async (isOpen) => {
  const sequence = ++openSequence;
  clearTimeout(transitionTimer);
  if (isOpen) {
    focusReturn = getAnchor() || (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    rendered.value = true;
    transitionOpen.value = false;
    attachWindowEvents();
    await nextTick();
    updatePosition();
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => {
      if (props.opened && sequence === openSequence) transitionOpen.value = true;
    });
    return;
  }

  detachWindowEvents();
  transitionOpen.value = false;
  await nextTick();
  if (focusReturn?.isConnected) focusReturn.focus({ preventScroll: true });
  focusReturn = null;
  transitionTimer = setTimeout(() => {
    if (!props.opened && sequence === openSequence) rendered.value = false;
  }, 400);
}, { immediate: true, flush: 'post' });

onBeforeUnmount(() => {
  clearTimeout(transitionTimer);
  detachWindowEvents();
  if (focusReturn?.isConnected) focusReturn.focus({ preventScroll: true });
});
</script>
