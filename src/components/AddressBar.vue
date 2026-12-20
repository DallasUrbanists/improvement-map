<template>
  <div ref="bar" class="address-bar" :data-mode="activeMode" :data-theme="theme" :style="colors"
    @focus.capture="onAddressFocus" @click.capture="onAddressFocus" @keydown="onKeydown">
    <div class="address-bar__controls">
      <ActionButton
        class="address-bar__menu"
        :id="menuId"
        aria-haspopup="menu"
        :aria-expanded="menuExpanded"
        presentation="square-icon"
        :theme="theme"
        icon="bars"
        label="Menu"
        layout="floating"
        @click="$emit('menu-click')"
      />
      <TextWithInlineButton
        class="address-bar__address"
        :theme="theme"
        :variant="'neutral'"
        :placeholder="inputPlaceholder"
        :input-label="activeMode === 'viewing' ? inputPlaceholder : searchLabel"
        :button-icon="actionIcon"
        :button-label="actionLabel"
        :layout="'floating'"
        :model-value="addressValue"
        :readonly="activeMode === 'viewing'"
        @update:model-value="updateAddress"
        @action="activate"
      />
    </div>
    <div v-if="activeMode === 'searching' && addressValue.trim() && results.length > 0" class="address-bar__results" role="list" aria-label="Address search results">
      <ContentRow
        v-for="(result, index) in results"
        :key="result.id || `${result.label}-${index}`"
        role="listitem"
        action-target="row"
        :theme="theme"
        :label="result.label"
        :subtitle="result.subtitle"
        symbol-type="icon"
        icon="location-dot"
        :buttons="[{ icon: 'arrow-right', label: `Go to ${result.label}` }]"
        @button-click="$emit('select-result', result)"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import ActionButton from './ActionButton.vue';
import TextWithInlineButton from './TextWithInlineButton.vue';
import ContentRow from './ContentRow.vue';
import { buttonColors } from '../design/buttonColors.js';

/** Floating address/search bar with browsing, searching, and read-only viewing modes. */
const props = defineProps({
  theme: { type: String, default: 'light', validator: value => ['light', 'dark'].includes(value) },
  mode: { type: String, default: 'browsing', validator: value => ['browsing', 'searching', 'viewing'].includes(value) },
  /** Address text is kept in sync as the surrounding map navigates or the user searches. */
  modelValue: { type: String, default: '' },
  /** Search results rendered while searching. Each item accepts id, label, and subtitle. */
  results: { type: Array, default: () => [] },
  /** Optional replacement for the default searching hint. */
  placeholder: { type: String, default: 'Search address or place' },
  /** Full input name when the visible search hint is shortened. */
  searchLabel: { type: String, default: '' },
  /** Optional id and expanded state when the menu is controlled by a parent popover. */
  menuId: { type: String, default: undefined },
  menuExpanded: { type: Boolean, default: false },
});
const emit = defineEmits(['update:mode', 'mode-change', 'update:modelValue', 'menu-click', 'select-result', 'search']);
const bar = ref(null);
const activeMode = ref(props.mode);
const addressValue = ref(props.modelValue);
watch(() => props.mode, value => { activeMode.value = value; });
watch(() => props.modelValue, value => { addressValue.value = value; });
const inputPlaceholder = computed(() => activeMode.value === 'viewing' ? 'Current address' : props.placeholder);
const actionIcon = computed(() => activeMode.value === 'viewing' ? 'location-dot' : 'magnifying-glass');
const actionLabel = computed(() => activeMode.value === 'viewing' ? 'Current location' : 'Search');
const colors = computed(() => {
  const palette = buttonColors[props.theme]?.neutral || buttonColors.light.neutral;
  return {
    '--address-background': palette.background,
    '--address-border': palette.border,
  };
});
function changeMode(value) {
  if (value === activeMode.value) return;
  activeMode.value = value;
  emit('update:mode', value);
  emit('mode-change', value);
}
function onAddressFocus(event) {
  if (event.target.matches('input.text-input') && activeMode.value !== 'viewing') changeMode('searching');
}
function updateAddress(value) {
  if (activeMode.value !== 'viewing') changeMode('searching');
  addressValue.value = value;
  emit('update:modelValue', value);
}
function activate() {
  const input = bar.value.querySelector('input');
  input.focus();
  if (activeMode.value === 'viewing') {
    input.select();
    return;
  }
  changeMode('searching');
  if (addressValue.value.trim()) emit('search');
}
function onKeydown(event) {
  if (event.isComposing || activeMode.value === 'viewing') return;
  const input = bar.value.querySelector('input');
  if (event.key === 'Enter' && event.target === input) {
    event.preventDefault();
    activate();
  } else if (event.key === 'Escape' && activeMode.value === 'searching') {
    event.preventDefault();
    input.focus();
    changeMode('browsing');
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    const options = Array.from(bar.value.querySelectorAll('.address-bar__results button'));
    if (!options.length || (event.target !== input && !options.includes(event.target))) return;
    event.preventDefault();
    const index = options.indexOf(event.target);
    const target = event.key === 'ArrowDown' ? options[index + 1] : options[index < 0 ? options.length - 1 : index - 1];
    (target || input).focus();
  }
}
</script>

<style scoped>
.address-bar {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  color: inherit;
  padding: 4px;
}
.address-bar__controls {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  width: 100%;
  min-width: 0;
}
.address-bar__menu {
  flex: 0 0 48px;
}
.address-bar__controls :deep(.address-bar__address) {
  flex: 1 1 auto;
  min-width: 0;
}
.address-bar__controls :deep(.text-with-inline-button) {
  width: auto;
  min-width: 0;
}
.address-bar__results {
  box-sizing: border-box;
  width: calc(100% - 8px);
  margin: 4px;
  max-height: calc(100dvh - 100px);
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--address-border);
  border-radius: 8px;
  background: var(--address-background);
  box-shadow: 0 3px 12px #00000040;
}
.address-bar__results :deep(.content-row:last-child) {
  border-bottom: 0;
}
.address-bar__results :deep(.content-row:last-child::after) {
  display: none;
}
</style>
