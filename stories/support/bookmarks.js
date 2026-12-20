import { computed, ref } from 'vue';
// Storybook-only alias: no access to the application's localStorage keys.
const saved = ref([]);
export const bookmarks = computed(() => saved.value);
export const bookmarkNotice = ref('');
export const bookmarkMessage = ref('');
export const isBookmarked = id => saved.value.some(entry => String(entry.suggestion.id) === String(id));
function entryFor(item, savedAt = '2026-10-01T12:00:00Z') {
  return { suggestion: item, savedAt };
}
export function saveBookmark(item) {
  const id = String(item.id);
  saved.value = [...saved.value.filter(entry => String(entry.suggestion.id) !== id), entryFor(item)];
  bookmarkMessage.value = 'Idea bookmarked.';
  return true;
}
export function removeBookmark(id) {
  saved.value = saved.value.filter(entry => String(entry.suggestion.id) !== String(id));
  bookmarkMessage.value = 'Bookmark removed.';
  return true;
}
export function toggleBookmark(item) {
  return isBookmarked(item.id) ? removeBookmark(item.id) : saveBookmark(item);
}
export function restoreBookmark(entry) {
  const id = String(entry.suggestion.id);
  if (!isBookmarked(id)) saved.value = [...saved.value, entry];
  bookmarkMessage.value = 'Idea restored.';
  return true;
}
export function seedBookmarks(items = []) {
  saved.value = items.map((suggestion, index) => entryFor(suggestion, `2026-10-${String(index + 1).padStart(2, '0')}T12:00:00Z`));
}
export function resetBookmarks() { saved.value = []; bookmarkNotice.value = bookmarkMessage.value = ''; }
