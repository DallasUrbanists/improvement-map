import { ref } from 'vue';

export const DEFAULT_RAIL_THICKNESS = 2;
export const railVisible = ref(true);
export const railThickness = ref(DEFAULT_RAIL_THICKNESS);
export function setRailVisible(value) { railVisible.value = Boolean(value); }
export function setRailThickness(value) {
  const width = Number(value);
  if (Number.isFinite(width)) railThickness.value = Math.max(1, Math.min(9, Math.round(width * 2) / 2));
}
export const suggestionIconSize = ref(100);
export const selectedMapStyle = ref('streets');
export function setSuggestionIconSize(value) {
  const size = Number(value);
  if (Number.isFinite(size)) suggestionIconSize.value = Math.max(50, Math.min(150, Math.round(size / 5) * 5));
}
export function setSelectedMapStyle(value) { if (value === 'streets' || value === 'satellite') selectedMapStyle.value = value; }
export function resetSettings() { railVisible.value = true; railThickness.value = 2; suggestionIconSize.value = 100; selectedMapStyle.value = 'streets'; }
