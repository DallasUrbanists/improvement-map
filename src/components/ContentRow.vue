<template>
  <component
    :is="as"
    class="content-row"
    :class="`content-row--${as}`"
    :data-theme="theme"
    :data-variant="variant"
    :data-surface-level="surfaceLevel === null ? 'transparent' : surfaceLevel"
    :style="colors"
  >
    <div class="content-row__leading">
      <span v-if="symbolType === 'emoji' && emoji" class="content-row__symbol content-row__emoji" aria-hidden="true">{{ emoji }}</span>
      <i v-else-if="symbolType === 'icon' && icon" class="content-row__symbol fa-solid" :class="`fa-${icon}`" aria-hidden="true"></i>
      <input
        v-else-if="symbolType === 'checkbox'"
        class="content-row__symbol content-row__checkbox"
        type="checkbox"
        :aria-label="label"
      />
      <div class="content-row__text">
        <span class="content-row__label">{{ label }}</span>
        <span v-if="subtitle" class="content-row__subtitle">{{ subtitle }}</span>
      </div>
    </div>
    <slot name="actions" />
    <ActionButton
      v-for="(button, index) in buttons"
      :key="`${button.label}-${index}`"
      class="content-row__action"
      :class="{ 'content-row__action--row': isRowWideAction, 'content-row__action--seamless-edge': seamlessButtonEdge && index === 0 }"
      presentation="square-icon"
      layout="tight"
      :icon="button.icon"
      :label="button.label"
      :disabled="button.disabled"
      :theme="theme"
      :variant="button.variant || variant"
      :surface-level="surfaceLevel"
      @click="emit('button-click', { button, index })"
    />
  </component>
</template>

<script setup>
import { computed } from 'vue';
import ActionButton from './ActionButton.vue';
import { buttonColors } from '../design/buttonColors.js';

/** A semantic title row with optional symbol, supporting text and independently targeted actions. */
const props = defineProps({
  /** Native root element. Use header for a section heading, div for a row, or li inside a list. */
  as: { type: String, default: 'div', validator: value => ['div', 'header', 'li'].includes(value) },
  theme: { type: String, default: 'light', validator: value => ['light', 'dark'].includes(value) },
  variant: { type: String, default: 'neutral', validator: value => ['neutral', 'primary', 'secondary'].includes(value) },
  label: { type: String, required: true },
  subtitle: { type: String, default: '' },
  /** Actions inherit the row theme and variant unless an item sets its own variant. */
  buttons: { type: Array, default: () => [] },
  /** Remove the first action's left seam when adjoining another surface. */
  seamlessButtonEdge: Boolean,
  /** Neutral surface level; null makes the row background transparent. */
  surfaceLevel: { type: Number, default: 1, validator: value => value === null || (Number.isInteger(value) && value >= 0 && value <= 5) },
  /** Row-wide hit area requires exactly one action; buttons keeps each target separate. */
  actionTarget: { type: String, default: 'buttons', validator: value => ['buttons', 'row'].includes(value) },
  symbolType: {
    type: String,
    default: 'none',
    validator: (value, props) => ['none', 'emoji', 'icon', 'checkbox'].includes(value)
      && (value !== 'emoji' || Boolean(props.emoji))
      && (value !== 'icon' || Boolean(props.icon)),
  },
  /** Required when symbolType is emoji. */
  emoji: { type: String, default: '', validator: (value, props) => props.symbolType !== 'emoji' || Boolean(value) },
  /** Font Awesome solid name; required when symbolType is icon. */
  icon: { type: String, default: '', validator: (value, props) => props.symbolType !== 'icon' || Boolean(value) },
});
const emit = defineEmits(['button-click']);
const colors = computed(() => {
  const theme = buttonColors[props.theme] || buttonColors.light;
  const palette = props.variant === 'neutral'
    ? theme.neutralByLevel[props.surfaceLevel ?? 1]
    : theme[props.variant];
  return {
    '--content-row-background': props.surfaceLevel === null && props.variant === 'neutral' ? 'transparent' : palette.background,
    '--content-row-foreground': palette.foreground,
    '--content-row-border': palette.border,
  };
});
const isRowWideAction = computed(() => props.actionTarget === 'row' && props.buttons.length === 1);
</script>

<style scoped>
.content-row {
  position: relative;
  box-sizing: border-box;
  display: flex;
  width: 100%;
  height: 49px;
  min-height: 49px;
  align-items: center;
  justify-content: space-between;
  gap: 0;
  border-bottom: 1px solid var(--content-row-border);
  background-color: var(--content-row-background);
  color: var(--content-row-foreground);
}
.content-row::after { content: ''; position: absolute; right: 0; bottom: -1px; left: 0; z-index: 2; height: 1px; background: var(--content-row-border); pointer-events: none; }
.content-row__leading {
  position: relative;
  z-index: 1;
  pointer-events: none;
  display: flex;
  min-width: 0;
  flex: 1 1 auto;
  align-items: center;
  gap: 12px;
  padding-left: 12px;
}
.content-row__text {
  display: flex;
  min-width: 0;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 0;
}
.content-row__label {
  min-width: 0;
  flex-grow: 1;
  overflow: hidden;
  font-weight: 700;
  line-height: 18px;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.content-row__subtitle {
  min-width: 0;
  overflow: hidden;
  font-size: 10px;
  line-height: 12px;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.content-row__symbol {
  display: inline-flex;
  width: 18px;
  height: 18px;
  flex: 0 0 18px;
  align-items: center;
  justify-content: center;
  color: inherit;
}
.content-row__emoji { font-size: 18px; line-height: 18px; }
.content-row__checkbox {
  position: relative;
  z-index: 1;
  box-sizing: border-box;
  margin: 0;
  accent-color: currentColor;
  cursor: pointer;
  pointer-events: auto;
}
.content-row__action {
  margin: 0;
  padding: 0;
  border-top: 0;
  border-bottom: 0;
  border-right: 0;
}
.content-row :deep(.content-row__action--seamless-edge) { border-left: 0; }
.content-row__action--row {
  position: absolute;
  z-index: 0;
  top: 0;
  right: 0;
  bottom: auto;
  left: 0;
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  height: 49px;
  min-height: 49px;
  flex: none;
  justify-content: flex-end;
  padding-right: 14px;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}
.content-row__action--row:hover:not(:disabled) { background: var(--action-hover); }
.content-row__action--row:active:not(:disabled) { background: var(--action-press); }
.content-row__action--row:focus-visible { outline-offset: -3px; }
</style>
