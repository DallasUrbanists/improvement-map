<template>
  <FloatingModal ref="tray" :surface-level="2" class="idea-list-tray" :open="true" label="Saved ideas" :subtitle="items.length === 1 ? '1 saved idea' : `${items.length} saved ideas`"
    form-factor="tall" position="left" :blocking="false" :theme="isDark ? 'dark' : 'light'" @close="workspace.closeTray" @scroll="workspace.saveViewState">
    <div v-if="items.length >= 10 || search" class="saved-search"><label for="saved-idea-search">Search saved ideas</label><input id="saved-idea-search" type="search" v-model="search" placeholder="Idea or address" /></div>
    <div v-if="undoEntry" class="idea-notice undo-notice" role="status">Idea removed. <button ref="undoButton" class="action-button" @click="undo">Undo</button></div>
    <BookmarkFeedback :notice="bookmarkNotice" :message="bookmarkMessage" />
    <ul v-if="filteredItems.length" class="idea-list"><IdeaRow v-for="item in filteredItems" :surface-level="2" :key="item.id" :item="item" @bookmark-changed="removed" /></ul>
    <p v-else-if="search" class="idea-notice" role="status">No matching ideas.</p>
    <div v-else class="idea-empty"><h2>No saved ideas</h2><p>Tap a bookmark to save an idea.</p><router-link class="map-ui-button" to="/?view=list">Browse ideas</router-link></div>
  </FloatingModal>
</template>
<script setup>
import { computed, inject, nextTick, onMounted, ref, watch } from 'vue';
import FloatingModal from '../components/FloatingModal.vue';
import { isDark } from '../services/theme';
import IdeaRow from '../components/IdeaRow.vue';
import BookmarkFeedback from '../components/BookmarkFeedback.vue';
import { mapWorkspaceKey } from '../services/mapWorkspace';
import { bookmarkNotice, bookmarkMessage, restoreBookmark } from '../services/bookmarks';
const workspace = inject(mapWorkspaceKey), tray = ref(null);
const items = computed(() => workspace.bookmarkedIdeas.value);
const search = ref(workspace.getViewState()?.savedIdeaSearch || '');
const undoEntry = ref(null), undoButton = ref(null);
watch(search, value => {
  workspace.getViewState().savedIdeaSearch = value;
  workspace.saveViewState();
});
const filteredItems = computed(() => items.value.filter(item => [item.content?.summary, item.location?.address].join(' ').toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase())));
async function undo() {
  const entry = undoEntry.value;
  if (!entry || !restoreBookmark(entry)) return;
  undoEntry.value = null;
  await nextTick();
  const restored = Array.from(tray.value?.content?.querySelectorAll('[data-idea-id]') || []).find(el => el.dataset.ideaId === String(entry.suggestion.id));
  (restored || tray.value?.content?.querySelector('input'))?.focus();
}
async function removed(button, previous) {
  undoEntry.value = previous || null;
  const row = button.closest('.idea-row');
  const sibling = row.nextElementSibling || row.previousElementSibling;
  const hadFocus = document.activeElement === button;
  await nextTick();
  if (hadFocus) (sibling?.querySelector('button') || undoButton.value)?.focus();
  workspace.saveViewState();
}
onMounted(async () => { await nextTick(); if (tray.value?.content) tray.value.content.scrollTop = workspace.getViewState()?.scroll || 0; });
</script>
