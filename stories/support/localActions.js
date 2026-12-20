import { computed, ref } from 'vue';

export const ACTIONS_STORAGE_KEY = 'improvement_map_actions_v1';
export const storageNotice = ref('');
const state = ref({ saved: {}, hidden: {}, generated: {} });
let failWrites = false;
const validAction = action => action && typeof action.key === 'string' && typeof action.summary === 'string'
  && ['instructions', 'reason', 'sourceUrl'].every(field => typeof action[field] === 'string');
function write(change) {
  if (failWrites) { storageNotice.value = 'Unable to save on this device. Check browser storage and try again.'; return false; }
  const next = JSON.parse(JSON.stringify(state.value));
  change(next);
  state.value = next;
  storageNotice.value = '';
  return true;
}
export const savedActions = computed(() => Object.values(state.value.saved).sort((a, b) => b.savedAt.localeCompare(a.savedAt)));
export const isSaved = key => !!state.value.saved[key];
export const isHidden = key => !!state.value.hidden[key];
export function saveAction(action, suggestion) {
  return write(data => { data.saved[action.key] = { action, suggestionId: String(suggestion.id), suggestionSummary: suggestion.content?.summary || suggestion.summary || 'Idea', savedAt: '2026-10-01T12:00:00.000Z' }; });
}
export const removeAction = key => write(data => { delete data.saved[key]; });
export const setHidden = (key, hidden) => write(data => { if (hidden) data.hidden[key] = true; else delete data.hidden[key]; });
export const cachedActions = (id, fingerprint) => {
  const entry = state.value.generated[String(id)];
  return entry?.fingerprint === fingerprint ? entry.actions : null;
};
export const cacheActions = (id, fingerprint, actions) => write(data => { data.generated[String(id)] = { fingerprint, actions }; });
export function recommendationInput(suggestion) {
  const text = [suggestion.content?.summary || suggestion.summary, suggestion.content?.details].filter(Boolean).join('\n\n').slice(0, 10000);
  const { latitude, longitude } = suggestion.location || {};
  return { text, ...(Number.isFinite(latitude) && Math.abs(latitude) <= 90 && Number.isFinite(longitude) && Math.abs(longitude) <= 180 ? { latitude, longitude } : {}) };
}
export function normalizeActions(items, suggestionId, catalog = false) {
  const seen = new Set();
  return (items || []).filter(a => a && a.id != null && typeof a.summary === 'string').map(a => {
    const catalogId = catalog ? String(a.id) : a.recommendableId;
    return { id: String(a.id), catalogId, key: JSON.stringify([String(suggestionId), catalogId ? 'catalog' : 'attached', String(catalogId || a.id)]), summary: a.summary,
      instructions: a.instructions || '', reason: catalog ? a.why || '' : a.reason || '', sourceUrl: a.sourceUrl || '',
      expirationDate: a.expirationDate || null, status: catalog ? null : a.status || null };
  }).filter(action => { if (seen.has(action.key)) return false; seen.add(action.key); return true; });
}
export function restoreAction(entry) { return write(data => { if (!Object.hasOwn(data.saved, entry.action.key)) data.saved[entry.action.key] = entry; }); }
export function configureLocalActions({ fail = false, saved = [], hidden = [], generated = {} } = {}) {
  failWrites = Boolean(fail);
  state.value = {
    saved: Object.fromEntries(saved.map(entry => [entry.action.key, entry])),
    hidden: Object.fromEntries(hidden.map(key => [key, true])),
    generated: structuredClone(generated),
  };
}
export function resetLocalActions() { failWrites = false; state.value = { saved: {}, hidden: {}, generated: {} }; storageNotice.value = ''; }
