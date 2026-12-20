<template>
  <Drawer v-model:open="open" from-direction="left" :theme="theme" :surface-level="surfaceLevel"
    @keydown.esc.stop.prevent="open = false" @keydown.tab="cycleMenuFocus">
    <ContentRow
      as="header"
      label="Idea Map"
      variant="neutral"
      :theme="theme"
      :surface-level="surfaceLevel"
      :buttons="[{ icon: 'arrow-left-edge', label: 'Close menu' }]"
      :seamless-button-edge="true"
      @button-click="open = false"
    />
    <div ref="menuItems" class="app-menu__items">
      <MenuItem v-for="item in items" :key="item.label" :theme="theme" :label="item.label" :href="item.href" symbol-type="icon" :icon="item.icon" @click.prevent="$emit('item-click', item)" />
    </div>
  </Drawer>
</template>

<script setup>
import { nextTick, ref, watch } from 'vue';
import Drawer from './Drawer.vue';
import ContentRow from './ContentRow.vue';
import MenuItem from './MenuItem.vue';

defineProps({
  theme: { type: String, default: 'light', validator: value => ['light', 'dark'].includes(value) },
  surfaceLevel: { type: Number, default: 1, validator: value => value === null || (Number.isInteger(value) && value >= 0 && value <= 5) },
});
const open = defineModel('open', { type: Boolean, default: true });
defineEmits(['item-click']);
const menuItems = ref(null);
function menuControls() {
  return Array.from(menuItems.value?.closest('aside')?.querySelectorAll('button:not(:disabled), a[href]') || []);
}
watch(open, async visible => {
  if (!visible) return;
  await nextTick();
  if (open.value) menuControls()[0]?.focus();
}, { immediate: true });

function cycleMenuFocus(event) {
  // WebKit can skip all links on Tab, including those between the two ends.
  const controls = menuControls();
  const index = controls.indexOf(event.target);
  if (!open.value || index < 0) return;
  event.preventDefault();
  const next = index + (event.shiftKey ? -1 : 1);
  controls[(next + controls.length) % controls.length].focus();
}
const items = [
  { label: 'Saved ideas', href: '/bookmarks', icon: 'lightbulb' },
  { label: 'Saved actions', href: '/my-actions', icon: 'square-check' },
  { label: 'Welcome guide', href: '/welcome', icon: 'hand' },
  { label: "What's new", href: '/whats-new', icon: 'burst' },
  { label: 'Map settings', href: '/map-settings', icon: 'gear' },
];
</script>

<style scoped>
.app-menu__items { display: flex; flex-direction: column; }
</style>
