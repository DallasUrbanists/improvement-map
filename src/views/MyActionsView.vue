<template>
  <FloatingModal ref="tray" class="saved-actions-modal" :open="true" :surface-level="2" label="Saved actions" form-factor="tall" position="left" :blocking="false"
    :theme="isDark ? 'dark' : 'light'" @close="workspace.closeTray()" @scroll="workspace.saveViewState">
    <div class="actions-panel">
      <p v-if="storageNotice" role="alert">{{ storageNotice }}</p>
      <p v-if="message" role="status">{{ message }} <button v-if="undoEntry" ref="undoButton" class="action-button" @click="undo">Undo</button></p>
      <p v-if="!savedActions.length">No saved actions yet. Save an action from an idea’s recommendations.</p>
      <section v-for="entry in savedActions.slice(0, limit)" :key="entry.action.key">
        <router-link class="action-idea-link" :to="`/suggestion/${encodeURIComponent(entry.suggestionId)}`">{{ entry.suggestionSummary }}</router-link>
        <ActionCard :action="entry.action" saved in-my-actions @save="remove(entry.action.key)" />
      </section>
      <p v-if="limit < savedActions.length">Showing {{ Math.min(limit, savedActions.length) }} of {{ savedActions.length }}</p>
      <button v-if="limit < savedActions.length" class="action-button" @click="showMore">Show 10 more</button>
    </div>
  </FloatingModal>
</template>
<script setup>
import { inject, ref, nextTick, onMounted } from 'vue';
import FloatingModal from '../components/FloatingModal.vue';
import { isDark } from '../services/theme';
import ActionCard from '../components/ActionCard.vue';
import { mapWorkspaceKey } from '../services/mapWorkspace';
import { savedActions, removeAction, restoreAction, storageNotice } from '../services/localActions';
const workspace = inject(mapWorkspaceKey);
const limit = ref(workspace.getViewState()?.savedActionLimit || 10);
const undoEntry = ref(null), undoButton = ref(null), tray = ref(null), message = ref('');
async function showMore() {
  const firstNewItem = limit.value;
  limit.value += 10;
  workspace.getViewState().savedActionLimit = limit.value;
  workspace.saveViewState();
  await nextTick();
  tray.value?.content?.querySelectorAll('.action-idea-link')[firstNewItem]?.focus();
}
async function undo() {
  const entry = undoEntry.value;
  if (!entry || !restoreAction(entry)) return;
  undoEntry.value = null; message.value = 'Action restored.';
  await nextTick();
  Array.from(tray.value?.content?.querySelectorAll('[data-action-key]') || []).find(el => el.dataset.actionKey === entry.action.key)?.querySelector('button')?.focus();
}
async function remove(key) {
  const entry = savedActions.value.find(item => item.action.key === key);
  message.value = '';
  const section = document.activeElement?.closest('section');
  const next = section?.nextElementSibling, previous = section?.previousElementSibling;
  if (removeAction(key)) {
    undoEntry.value = entry;
    message.value = 'Action removed.';
    await nextTick();
    ([next, previous].find(el => el?.isConnected && el.matches('section'))?.querySelector('button') || undoButton.value)?.focus();
  }
}
onMounted(async () => { await nextTick(); if (tray.value?.content) tray.value.content.scrollTop = workspace.getViewState()?.scroll || 0; });
</script>
<style scoped>
.action-idea-link { max-width: 100%; overflow-wrap: anywhere; }
</style>
