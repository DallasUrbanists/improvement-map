<template>
  <MapControlButton
    class="action-button"
    :class="'action-button--' + presentation"
    :style="colors"
    :data-theme="theme"
    :data-variant="variant"
    :data-presentation="presentation"
    :data-layout="effectiveLayout"
    :data-active="supportsActive && isActive"
    :disabled="disabled"
    :aria-label="label"
    :title="label"
  >
    <svg v-if="presentation === 'square-icon' && resolvedIcon === 'arrow-left-edge'" class="action-button__custom-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 4v16M22.5 12H6.5m0 0 6-6m-6 6 6 6" /></svg>
    <i v-else-if="resolvedIcon" :class="[presentation === 'square-icon' && resolvedIcon === 'bookmark' && !isActive ? 'fa-regular' : 'fa-solid', 'fa-' + resolvedIcon]" aria-hidden="true"></i>
    <span v-if="showsLabel" class="action-button__label">{{ label }}</span>
  </MapControlButton>
</template>

<script setup>
import { computed } from 'vue';
import MapControlButton from './MapControlButton.vue';
import { buttonColors } from '../design/buttonColors.js';
import { surfaceColors } from '../design/surfaceColors.js';
import { designTokens } from '../design/tokens.js';

/** Shared native action with text, square icon, circular label, and menu-row presentations. */
const props = defineProps({
  presentation: { type: String, default: 'text', validator: value => ['text', 'square-icon', 'circle-label', 'menu-row'].includes(value) },
  theme: { type: String, default: 'light', validator: value => ['light', 'dark'].includes(value) },
  variant: { type: String, default: 'neutral', validator: value => ['neutral', 'primary', 'secondary'].includes(value) },
  /** Text and square-icon allow floating/tight. circle-label is floating; menu-row is always tight. */
  layout: { type: String, default: null, validator: value => value === null || ['floating', 'tight'].includes(value) },
  /** Font Awesome solid icon name; optional for text and menu-row presentations. */
  icon: { type: String, default: '' },
  disabled: Boolean,
  /** Active surface state supported by text and square-icon presentations. */
  isActive: { type: Boolean, default: false },
  /** Inherited surface depth used by the active state; null means transparent. */
  surfaceLevel: { type: Number, default: 1, validator: value => value === null || (Number.isInteger(value) && value >= 0 && value <= 5) },
  /** Visible label where applicable, accessible name and native hover tooltip. */
  label: { type: String, required: true },
});

const effectiveLayout = computed(() => {
  if (props.presentation === 'menu-row') return 'tight';
  if (props.presentation === 'circle-label') return 'floating';
  return props.layout || 'floating';
});
const resolvedIcon = computed(() => props.icon || (props.presentation === 'square-icon' ? 'bars' : props.presentation === 'circle-label' ? 'list-ul' : ''));
const showsLabel = computed(() => props.presentation !== 'square-icon');
const supportsActive = computed(() => ['text', 'square-icon'].includes(props.presentation));
const colors = computed(() => {
  const theme = buttonColors[props.theme] || buttonColors.light;
  const level = props.surfaceLevel ?? 1;
  const palette = props.disabled
    ? (props.variant === 'neutral' ? theme.disabled.neutralByLevel[level] : theme.disabled[props.variant])
    : (props.variant === 'neutral' ? theme.neutralByLevel[level] : theme[props.variant]);
  const activeBackground = props.surfaceLevel === null ? 'transparent' : surfaceColors[props.theme]?.active['level' + props.surfaceLevel] || surfaceColors.light.active.level1;
  return Object.fromEntries(Object.entries({
    ...palette,
    background: props.surfaceLevel === null && props.variant === 'neutral' ? 'transparent' : palette.backgroundGradient || palette.background,
    hover: palette.hoverGradient || palette.hover,
    press: palette.pressGradient || palette.press,
    activeBackground,
    circleBackground: designTokens.colors.button.circleBackground,
    circleForeground: designTokens.colors.button.circleForeground,
  }).map(([key, value]) => ['--action-' + key, value]));
});
</script>

<style scoped>
.action-button {
  box-sizing: border-box;
  display: inline-flex; align-items: center; justify-content: center;
  flex: 0 0 auto; touch-action: manipulation;
  border: 1px solid var(--action-border); border-radius: 8px;
  background: var(--action-background); color: var(--action-foreground);
  box-shadow: 0 3px 12px #00000040; line-height: 1;
}
.action-button i { flex: 0 0 auto; }
.action-button__custom-icon { width: 1em; height: 1em; flex: 0 0 auto; }
.action-button__label { white-space: nowrap; }
.action-button:hover:not(:disabled) { background: var(--action-hover); color: var(--action-foreground); }
.action-button:active:not(:disabled) { background: var(--action-press); color: var(--action-foreground); box-shadow: inset 0 2px 4px #00000030; }
.action-button:focus-visible { outline: 2px solid var(--action-focus); outline-offset: -4px; }
.action-button:disabled { opacity: 1; cursor: default; }

.action-button--text {
  width: fit-content; height: 48px; min-height: 48px;
  gap: 8px; margin: 4px; padding: 0 12px;
  font-size: 16px;
}
.action-button--text i { font-size: 18px; }

.action-button--square-icon {
  width: 48px; height: 48px; min-width: 48px; min-height: 48px;
  margin: 4px; padding: 0; flex-basis: 48px; aspect-ratio: 1;
  font-size: 20px;
}

.action-button--circle-label {
  width: 72px; height: 72px; min-width: 72px; min-height: 72px;
  flex-basis: 72px; flex-direction: column; gap: 4px;
  margin: 4px; padding: 0; aspect-ratio: 1;
  border-radius: 50%; font-size: 18px;
  background: var(--action-circleBackground); color: var(--action-circleForeground);
}
.action-button--circle-label .action-button__label { font-size: 12px; font-weight: 500; line-height: 14px; }

.action-button--menu-row {
  box-sizing: border-box; width: 100%; height: 48px; min-height: 48px;
  flex: 0 0 100%; justify-content: flex-start; gap: 8px;
  margin: 0; padding: 0 12px; border: 0;
  border-bottom: 1px solid var(--action-border); border-radius: 0;
  box-shadow: none; font-size: 16px;
}
.action-button--menu-row i { box-sizing: border-box; width: 24px; flex-basis: 24px; text-align: center; font-size: 18px; }
.action-button--menu-row .action-button__label { flex: 1 1 auto; text-align: left; }

.action-button[data-layout="tight"]:not(.action-button--menu-row) { margin: 0; border-radius: 0; box-shadow: none; }
.action-button[data-layout="tight"]:active:not(:disabled):not(.action-button--menu-row) { box-shadow: none; }
.action-button[data-active="true"]:not(.action-button--circle-label):not(.action-button--menu-row),
.action-button[data-active="true"]:hover:not(:disabled):not(.action-button--circle-label):not(.action-button--menu-row),
.action-button[data-active="true"]:active:not(:disabled):not(.action-button--circle-label):not(.action-button--menu-row) { background: var(--action-activeBackground); }
</style>
