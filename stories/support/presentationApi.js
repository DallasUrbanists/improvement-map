import { createDefaultPresentationState } from '../../src/services/presentationState.js';
import { idea } from './fixtures.js';

export const PRESENTATION_API_PATH = '/api/public-improvements/presentation';
export class PresentationApiError extends Error {
  constructor(status, body, retryAfterMs = 0) { super(body?.message || `Presentation service returned HTTP ${status}.`); this.name = 'PresentationApiError'; this.status = status; this.code = body?.error || 'PRESENTATION_UNAVAILABLE'; this.body = body; this.retryAfterMs = retryAfterMs; }
}
let active = null;
let scenario = { state: 'success' };
const credentials = role => ({ role, sessionId: 'catalog-session', participantId: `catalog-${role}`, participantToken: `catalog-token-${role}`, expiresAt: '2099-01-01T00:00:00.000Z', presenterCode: '12345', presenterCodeExpiresAt: '2099-01-01T00:00:00.000Z', audienceCode: '54321', displayName: 'Catalog guest' });
export const presentationIdeas = [
  { id: '101', summary: idea.content.summary, details: 'A clear crossing gives neighbors a safer route to the bus stop.', descriptionPages: ['Improve visibility at the crossing.', 'Add curb ramps and a raised crossing.'], location: idea.location, contentVersion: 'catalog-1', emoji: '🚶', album: [{ id: 'photo-1', kind: 'photo', url: 'https://catalog.invalid/fixtures/crossing.svg', caption: 'Current crossing' }] },
  { id: '102', summary: 'Connect the protected bike lane to the trail', details: 'Close the gap at the trail entrance.', descriptionPages: [], location: idea.location, contentVersion: 'catalog-2', emoji: '🚲', album: [] },
];
function fail() { if (scenario.state === 'error') throw new PresentationApiError(503, { message: 'Presentation service unavailable in this catalog scenario.' }); }
export function configurePresentationApiScenario(value = {}) { scenario = { ...scenario, ...value }; }
export function resetPresentationApi() { active = null; scenario = { state: 'success' }; }
export function getActivePresentationCredential() { return active ? { ...active } : null; }
export function saveActivePresentationCredential(value) { active = { ...value }; return true; }
export function clearActivePresentationCredential() { active = null; }
export function clearPresentationCredentialForRole(role) { if (active?.role === role) active = null; }
export function clearPresentationCredentialIfMatches(value) { const matches = Boolean(active && value && active.role === value.role && active.participantId === value.participantId); if (matches) active = null; return matches; }
export function parsePresentationRetryAfter(value, now = Date.now()) { if (!value) return 0; if (/^\d+(?:\.\d+)?$/.test(value)) return Math.max(0, Number(value) * 1000); const date = Date.parse(value); return Number.isFinite(date) ? Math.max(0, date - now) : 0; }
export async function createReceiverEnrollment() { fail(); active = credentials('receiver'); return { credential: { ...active }, result: { ...active, protocolVersion: 1 } }; }
export async function pairController(code) { fail(); if (!/^\d{5}$/.test(code)) throw new Error('Enter the five-digit presenter code.'); active = credentials('controller'); return { credential: { ...active }, result: { ...active, protocolVersion: 1 } }; }
export async function joinAudience(code) { fail(); if (!/^\d{5}$/.test(code)) throw new Error('Enter the five-digit audience viewing code.'); active = credentials('audience'); return { credential: { ...active }, result: { ...active, protocolVersion: 1 } }; }
export async function syncPresentation(_credential, payload = {}) { fail(); return { protocolVersion: 1, state: createDefaultPresentationState(payload.state), content: payload.content || null, participants: [], status: 'active' }; }
export async function writePresentationState(_credential, payload = {}, _key) { fail(); return { protocolVersion: 1, state: createDefaultPresentationState(payload.state), accepted: true }; }
export async function loadPresentationIdeas() { fail(); return [...presentationIdeas]; }
export async function loadPresentationIdea(_credential, id) { fail(); const result = presentationIdeas.find(value => value.id === String(id)); if (!result) throw new PresentationApiError(404, { message: 'Idea unavailable.' }); return result; }
export async function loadStreetmixThumbnail() { fail(); return new Blob([], { type: 'image/png' }); }
export async function rotatePresenterCode() { fail(); return { presenterCode: '23456', presenterCodeExpiresAt: '2099-01-01T00:00:00.000Z' }; }
export async function leavePresentation() { active = null; }
export async function endPresentation() { active = null; }
export function presentationIsEnabled() { return true; }
export function presentationWebSocketIsEnabled() { return false; }
