<template>
  <div
    class="toolbar"
    :class="[`toolbar--${mode}`, { 'toolbar--grouped': hasGroups }]"
    :data-mode="mode"
    :data-button-type="buttonType"
    :data-theme="theme"
    :data-variant="variant"
    :data-surface-level="surfaceLevel === null ? 'transparent' : surfaceLevel"
    :style="colors"
  >
    <template v-if="hasGroups">
      <div v-for="group in actionGroups" :key="group.name" :class="`toolbar__${group.name}`">
        <ActionButton v-for="(button, index) in group.buttons" :key="`${button.label}-${index}`"
          :presentation="buttonType === 'text' ? 'text' : 'square-icon'" :theme="theme" :variant="variant"
          layout="tight" :icon="button.icon || ''" :label="button.label" :disabled="button.disabled"
          :is-active="Boolean(button.isActive)" :surface-level="surfaceLevel" :id="button.id"
          :role="button.role === 'tab' ? undefined : button.role" @click="activate(button, index)" />
      </div>
    </template>
    <template v-else>
    <ActionButton
      v-for="(button, index) in buttons"
      :key="`${button.label}-${index}`"
      :presentation="buttonType === 'text' ? 'text' : 'square-icon'"
      :theme="theme"
      :variant="variant"
      layout="tight"
      :icon="button.icon || ''"
      :label="button.label"
      :disabled="button.disabled"
      :is-active="mode === 'actions' && Boolean(button.isActive)"
      :surface-level="surfaceLevel"
      :data-toolbar-selected="mode === 'tabs' ? selectedIndex === index : undefined"
      :id="button.id"
      :role="mode === 'tabs' ? button.role : (button.role === 'tab' ? undefined : button.role)"
      :aria-selected="mode === 'tabs' && button.role === 'tab' ? String(selectedIndex === index) : undefined"
      :aria-controls="mode === 'tabs' ? button.controls : undefined"
      :tabindex="mode === 'tabs' && button.role === 'tab' ? (selectedIndex === index ? 0 : -1) : undefined"
      @click="activate(button, index)"
    />
    </template>
  </div>
</template>

<script setup>
import ActionButton from './ActionButton.vue';
import { computed } from 'vue';
import { buttonColors } from '../design/buttonColors.js';

/** A full-width row of action buttons or a controlled selected button strip. */
const props = defineProps({
  /** Tabs mode adds selection styling; TabNavigation owns tablist and panel relationships. */
  mode: { type: String, default: 'actions', validator: value => ['actions', 'tabs'].includes(value) },
  theme: { type: String, default: 'light', validator: value => ['light', 'dark'].includes(value) },
  variant: { type: String, default: 'neutral', validator: value => ['neutral', 'primary', 'secondary'].includes(value) },
  /** Each entry accepts icon, label and optional disabled. */
  buttons: { type: Array, default: () => [] },
  /** Optional action groups keep controls aligned at opposite ends; indices are relative to each group. */
  leftButtons: { type: Array, default: () => [] },
  rightButtons: { type: Array, default: () => [] },
  /** Surface depth forwarded to buttons and used by tabs-mode surfaces. */
  surfaceLevel: { type: Number, default: 1, validator: value => value === null || (Number.isInteger(value) && value >= 0 && value <= 5) },
  /** Story-level composition choice; consumers normally choose a story. */
  buttonType: { type: String, default: 'icon', validator: value => ['icon', 'text'].includes(value) },
});
const selectedIndex = defineModel('selectedIndex', { type: Number, default: 0 });
const emit = defineEmits(['button-click']);
const hasGroups = computed(() => props.mode === 'actions' && (props.leftButtons.length > 0 || props.rightButtons.length > 0));
const actionGroups = computed(() => [{ name: 'left', buttons: props.leftButtons }, { name: 'right', buttons: props.rightButtons }]);
const colors = computed(() => {
  const theme = buttonColors[props.theme] || buttonColors.light;
  const palette = props.variant === 'neutral'
    ? theme.neutralByLevel[props.surfaceLevel ?? 1]
    : theme[props.variant];
  return {
    '--toolbar-background': props.surfaceLevel === null && props.variant === 'neutral' ? 'transparent' : palette.background,
    '--toolbar-border': palette.border,
    '--toolbar-button-background': palette.backgroundGradient || palette.background,
    '--toolbar-button-hover': palette.hoverGradient || palette.hover,
    '--toolbar-button-press': palette.pressGradient || palette.press,
    '--toolbar-button-foreground': palette.foreground,
    '--toolbar-button-border': palette.border,
    '--toolbar-inactive-foreground': 'var(--color-text-inactive-tab)',
    '--toolbar-dim-background': `linear-gradient(rgba(0, 0, 0, var(--opacity-tab-inactive-overlay)), rgba(0, 0, 0, var(--opacity-tab-inactive-overlay))), ${palette.background}`,
  };
});

function activate(button, index) {
  if (button.disabled) return;
  if (props.mode === 'tabs') selectedIndex.value = index;
  emit('button-click', { button, index });
}
</script>

<style scoped>
.toolbar {
  box-sizing: border-box;
  width: 100%;
  min-height: 49px;
  display: flex;
  align-items: center;
  position: relative;
  background-color: var(--toolbar-background);
  border-bottom: 1px solid var(--toolbar-border);
}
.toolbar :deep(.action-button) {
  border-left: 1px solid var(--toolbar-border);
  border-right: 0;
  border-top: 0;
  border-bottom: 0;
}
.toolbar:not(.toolbar--grouped) > :deep(.action-button:first-child),
.toolbar--grouped .toolbar__left :deep(.action-button:first-child) { border-left: 0; }
.toolbar--grouped { justify-content: space-between; }
.toolbar__left, .toolbar__right { display: flex; align-items: center; }
.toolbar--tabs {
  isolation: isolate;
  border-bottom: 0;
}
.toolbar--tabs::before {
  position: absolute;
  z-index: -1;
  inset: 0;
  background: var(--toolbar-background);
  content: '';
  filter: brightness(.5);
}
.toolbar--tabs :deep(.action-button) {
  border-bottom: 0;
  border-top-left-radius: 0;
  border-top-right-radius: 0;
}
.toolbar--tabs :deep(.action-button:not(:disabled)) {
  background: var(--toolbar-button-background);
  color: var(--toolbar-button-foreground);
  border-left-color: var(--toolbar-button-border);
}
.toolbar--tabs :deep(.action-button:not(:disabled):hover) { background: var(--toolbar-button-hover); }
.toolbar--tabs :deep(.action-button:not(:disabled):active) { background: var(--toolbar-button-press); }
.toolbar--tabs :deep(.action-button[data-toolbar-selected="false"]:not(:disabled)),
.toolbar--tabs :deep(.action-button[data-toolbar-selected="false"]:not(:disabled):hover),
.toolbar--tabs :deep(.action-button[data-toolbar-selected="false"]:not(:disabled):active) {
  background: var(--toolbar-dim-background, var(--toolbar-background));
  color: var(--toolbar-inactive-foreground);
}
.toolbar--tabs :deep(.action-button:first-child) { border-left: 0; }
</style>
