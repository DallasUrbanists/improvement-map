<template>
  <div class="app-shell">
    <main class="app-shell__main">
      <MapWorkspace v-if="route.name && route.name !== 'TestDiagram' && !presentationRoute" />
      <router-view v-else />
    </main>
    <AnnouncementDialog v-if="!presentationRoute" :is-submitting="isSubmitting" />
  </div>
</template>

<script setup>
import { ref, provide, onMounted, computed } from 'vue';
import { useRoute } from 'vue-router';
import MapWorkspace from './components/MapWorkspace.vue';
import AnnouncementDialog from './components/AnnouncementDialog.vue';
import { initTheme } from './services/theme';

const route = useRoute();
const presentationRoute = computed(() => route.meta?.shell === 'presentation');
const isSubmitting = ref(false);
provide('isSubmitting', isSubmitting);
provide('setSubmitting', (val) => {
  isSubmitting.value = val;
});

onMounted(() => {
  initTheme();
});
</script>

<style>
.view-panel {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
</style>
