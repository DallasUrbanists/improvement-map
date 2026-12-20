import { computed, reactive } from 'vue';
import {
  createAudienceView, createDefaultPresentationState, getAlbumItem, getPresentationAlbum,
  reduceAudienceView, shouldFollowPresenter,
} from '../../src/services/presentationState.js';
import {
  clearActivePresentationCredential, createReceiverEnrollment, endPresentation,
  getActivePresentationCredential, joinAudience, leavePresentation, loadPresentationIdeas,
  pairController, rotatePresenterCode as rotateCodeRequest, saveActivePresentationCredential,
} from './presentationApi.js';

const makeFinder = () => ({ query: '', sort: 'newest', filter: 'all', placeQuery: '', placeResults: [], placeError: '' });
const session = reactive({
  role: null, credential: null, status: 'disconnected', transportState: 'stopped', transportError: '',
  state: createDefaultPresentationState(), content: null, participants: [], receiver: null, localView: null,
  catalog: [], catalogLoaded: false, lastSuccessAt: 0, error: '', errorCode: '', ending: false, endError: '', renderStatus: 'loading', renderError: null,
  reportedRevision: 0, finder: makeFinder(), audienceView: createAudienceView(), inflightChanges: {}, pendingChanges: {}, pending: false,
});
export const presentationSession = session;
export const writableViewState = computed(() => ({
  ...session.state, ...session.inflightChanges, ...session.pendingChanges,
  camera: { ...session.state.camera, ...session.inflightChanges.camera, ...session.pendingChanges.camera },
  photoFrame: { ...session.state.photoFrame, ...session.inflightChanges.photoFrame, ...session.pendingChanges.photoFrame },
  audienceDisplay: { ...session.state.audienceDisplay, ...session.inflightChanges.audienceDisplay, ...session.pendingChanges.audienceDisplay },
  iconStyle: { ...session.state.iconStyle, ...session.inflightChanges.iconStyle, ...session.pendingChanges.iconStyle },
}));
export const selectedAlbumItem = computed(() => getAlbumItem(session.content, writableViewState.value.albumItemId));
export const audienceFollowing = computed(() => shouldFollowPresenter(session.audienceView, writableViewState.value, session.status === 'active'));
export const audienceDisplayedState = computed(() => {
  const shared = writableViewState.value, local = session.audienceView, following = audienceFollowing.value;
  return {
    ...shared, mode: local.mode,
    camera: following && local.mode === 'map' ? shared.camera : local.camera,
    albumItemId: following && local.mode === 'photo' ? shared.albumItemId : local.albumItemId,
    photoFrame: following && local.mode === 'photo' ? shared.photoFrame : local.photoFrame,
    descriptionPage: following && local.mode === 'description' ? shared.descriptionPage : local.descriptionPage,
  };
});

function seedSession(role = null, status = 'disconnected') {
  session.role = role;
  session.credential = role ? getActivePresentationCredential() || { role, sessionId: 'catalog-session', participantId: `catalog-${role}`, participantToken: `catalog-${role}-token`, presenterCode: '12345', audienceCode: '54321', expiresAt: '2099-01-01T00:00:00.000Z' } : null;
  session.status = status;
  session.transportState = status === 'active' ? 'disabled' : 'stopped';
  session.transportError = '';
  session.state = createDefaultPresentationState(role ? { selectedIdeaId: '101', mode: 'description', theme: 'dark' } : {});
  session.content = role ? { id: '101', summary: 'Make the Elm Street crossing safer', details: 'A clear crossing gives neighbors a safer route to the bus stop.', descriptionPages: ['Improve visibility at the crossing.', 'Add curb ramps and a raised crossing.'], location: { latitude: 32.78, longitude: -96.8, address: 'Elm Street, Dallas, TX' }, contentVersion: 'catalog-1', emoji: '🚶', album: [{ id: 'photo-1', kind: 'photo', url: '/fixtures/crossing.svg', caption: 'Current crossing' }] } : null;
  session.participants = role === 'controller' ? [{ id: 'audience-1', connected: true, displayName: 'Catalog guest', localView: 'map' }] : [];
  session.receiver = null;
  session.localView = null;
  session.catalog = [];
  session.catalogLoaded = false;
  session.lastSuccessAt = role ? Date.now() : 0;
  session.error = '';
  session.errorCode = '';
  session.ending = false;
  session.endError = '';
  session.renderStatus = 'ready';
  session.renderError = null;
  session.reportedRevision = session.state.revision;
  session.finder = makeFinder();
  session.audienceView = createAudienceView(session.state, session.content);
  session.inflightChanges = {};
  session.pendingChanges = {};
  session.pending = false;
}
export function configurePresentationSessionScenario({ role = 'receiver', status = 'active' } = {}) { seedSession(role, status); }
export function resetPresentationSession() { clearActivePresentationCredential(); seedSession(null); }
export function stopPresentationSession() { seedSession(null); }
export function retryPresentationTransport() { session.transportState = 'disabled'; session.transportError = ''; }
export async function restorePresentationSession() {
  const credential = getActivePresentationCredential();
  if (!credential) return null;
  seedSession(credential.role, 'active');
  session.credential = credential;
  return credential;
}
export async function startReceiver() {
  const enrollment = await createReceiverEnrollment();
  seedSession('receiver', 'active');
  session.credential = enrollment.credential;
  return enrollment.credential;
}
export async function connectController(code) {
  const enrollment = await pairController(code);
  seedSession('controller', 'waiting');
  session.credential = enrollment.credential;
  return enrollment.credential;
}
export async function connectAudience(code) {
  const enrollment = await joinAudience(code);
  seedSession('audience', 'active');
  session.credential = enrollment.credential;
  return enrollment.credential;
}
export function enqueuePresentationChanges(changes = {}) {
  session.state = createDefaultPresentationState({ ...session.state, ...changes,
    camera: { ...session.state.camera, ...changes.camera },
    photoFrame: { ...session.state.photoFrame, ...changes.photoFrame },
    audienceDisplay: { ...session.state.audienceDisplay, ...changes.audienceDisplay },
    iconStyle: { ...session.state.iconStyle, ...changes.iconStyle },
    revision: session.state.revision + 1,
  });
  session.pending = false;
}
export async function selectPresentationIdea(id) {
  if (!session.catalogLoaded) await ensurePresentationCatalog();
  const idea = session.catalog.find(value => String(value.id) === String(id));
  if (!idea) return false;
  session.content = idea;
  enqueuePresentationChanges({ selectedIdeaId: String(id), mode: idea.album.length ? 'map' : 'description', albumItemId: idea.album[0]?.id || null, descriptionPage: 0 });
  return true;
}
export async function clearPresentedIdea() { session.content = null; enqueuePresentationChanges({ selectedIdeaId: null, mode: 'map', albumItemId: null, descriptionPage: 0 }); }
export async function ensurePresentationCatalog() {
  try { session.catalog = await loadPresentationIdeas(session.credential); session.catalogLoaded = true; session.error = ''; }
  catch (error) { session.error = error?.message || 'The idea catalog is unavailable.'; session.catalog = []; session.catalogLoaded = true; }
  return session.catalog;
}
export async function chooseAlbumItem(itemId) {
  if (!getAlbumItem(session.content, itemId)) return false;
  enqueuePresentationChanges({ albumItemId: itemId, mode: 'photo' });
  return true;
}
export function reportReceiverRender(revision, status, errorCode = null) {
  session.reportedRevision = revision; session.renderStatus = status; session.renderError = errorCode;
}
export function setLocalAudienceView(action) {
  session.audienceView = reduceAudienceView(session.audienceView, action, writableViewState.value, session.content);
}
export async function rotatePresenterCode() {
  const value = await rotateCodeRequest(session.credential);
  session.credential = { ...session.credential, ...value };
  return value;
}
export async function leaveOrEndPresentation({ end = false } = {}) {
  if (session.credential) {
    if (end) await endPresentation(session.credential);
    else await leavePresentation(session.credential);
  }
  clearActivePresentationCredential();
  seedSession(null);
  return true;
}
export async function loadInitialFromCodeFragment() { return null; }

// Keep the in-memory fixture's credential behavior observable to stories without browser storage.
export function setCatalogCredential(credential) { if (credential) saveActivePresentationCredential(credential); else clearActivePresentationCredential(); }
