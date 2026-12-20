import { ref } from 'vue';

export const REPRESENTATIVES_STORAGE_KEY = 'improvement_map_representatives_v1';
export const representativeNotice = ref('');
export const representativeMessage = ref('');
const saved = ref({});
let storageFails = false;

export const isRepresentativeSaved = id => Object.hasOwn(saved.value, String(id));
export function toggleRepresentative(representative, suggestionId) {
  representativeMessage.value = '';
  if (storageFails) {
    representativeNotice.value = 'Unable to save representatives on this device. Check browser storage and try again.';
    return false;
  }
  const id = String(representative.id);
  const next = { ...saved.value };
  const removing = Object.hasOwn(next, id);
  if (removing) delete next[id];
  else next[id] = { representative, suggestionId: String(suggestionId), savedAt: '2026-01-01T00:00:00.000Z' };
  saved.value = next;
  representativeNotice.value = '';
  representativeMessage.value = removing ? 'Representative removed from saved.' : 'Representative saved.';
  return true;
}
export function configureRepresentativeStorage({ fail = false } = {}) { storageFails = Boolean(fail); }
export function resetSavedRepresentatives() {
  saved.value = {};
  storageFails = false;
  representativeNotice.value = '';
  representativeMessage.value = '';
}
