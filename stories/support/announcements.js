import { ref } from 'vue';
import { compareVersions, versionParts } from '../../src/services/releaseVersions.js';

export const ANNOUNCEMENT_KEY = 'improvement_map_announcements_v1';
export const WELCOME_SESSION_KEY = 'improvement_map_welcome_session_v1';
export const announcementRequest = ref(null);
const values = new Map();
const sessionValues = new Map();
let failReads = false, failWrites = false;
export function openAnnouncement(screen) { announcementRequest.value = { screen, nonce: 1 }; }
export function configureAnnouncementScenario({ failReads: reads = false, failWrites: writes = false } = {}) { failReads = Boolean(reads); failWrites = Boolean(writes); }
export function seedAnnouncementRecord(value = { version: 1, skipWelcome: true, acknowledged: '9999.0.0', initialized: true }) {
  values.set(ANNOUNCEMENT_KEY, JSON.stringify(value));
  sessionValues.set(WELCOME_SESSION_KEY, '1');
}
export function createAnnouncementStore(storage, session) {
  let memory = { version: 1, skipWelcome: false, acknowledged: null, initialized: false };
  let sessionSeen = false, storageFailed = false;
  const notice = ref('');
  function read() {
    if (storageFailed) return { ...memory };
    try {
      if (failReads) throw Error('story storage read failure');
      const raw = storage.getItem(ANNOUNCEMENT_KEY);
      if (!raw) memory = { version: 1, skipWelcome: false, acknowledged: null, initialized: false };
      else {
        const value = JSON.parse(raw);
        if (value.version !== 1 || typeof value.skipWelcome !== 'boolean' || typeof value.initialized !== 'boolean' || (value.acknowledged !== null && !versionParts(value.acknowledged))) throw Error();
        memory = value;
      }
    } catch { storageFailed = true; notice.value = 'Preferences cannot be remembered in this browser. You can still use the app.'; }
    return { ...memory };
  }
  function write(change) {
    memory = { ...read(), ...change };
    try { if (failWrites) throw Error('story storage write failure'); storage.setItem(ANNOUNCEMENT_KEY, JSON.stringify(memory)); }
    catch { storageFailed = true; notice.value = 'Preferences cannot be remembered in this browser. You can still use the app.'; }
  }
  return {
    notice, read,
    initialize(latest) { if (!read().initialized) write({ initialized: true, acknowledged: latest || null }); },
    skip(value) { write({ skipWelcome: value }); },
    acknowledge(version) { const old = read().acknowledged; if (version && (!old || compareVersions(version, old) > 0)) write({ acknowledged: version }); },
    welcomeSeen() { try { sessionSeen ||= session.getItem(WELCOME_SESSION_KEY) === '1'; } catch { notice.value = 'Preferences cannot be remembered in this browser. You can still use the app.'; } return sessionSeen; },
    markWelcomeSeen() { sessionSeen = true; try { session.setItem(WELCOME_SESSION_KEY, '1'); } catch { notice.value = 'Preferences cannot be remembered in this browser. You can still use the app.'; } },
    resetSession() { sessionSeen = false; try { session.removeItem(WELCOME_SESSION_KEY); } catch { /* memory fallback */ } },
  };
}
export function createBrowserAnnouncementStore() {
  return createAnnouncementStore({
    getItem: key => failReads ? (() => { throw Error('story storage read failure'); })() : values.get(key) ?? null,
    setItem: (key, value) => { if (failWrites) throw Error('story storage write failure'); values.set(key, String(value)); },
  }, {
    getItem: key => failReads ? (() => { throw Error('story storage read failure'); })() : sessionValues.get(key) ?? null,
    setItem: (key, value) => { if (failWrites) throw Error('story storage write failure'); sessionValues.set(key, String(value)); },
    removeItem: key => { if (failWrites) throw Error('story storage write failure'); sessionValues.delete(key); },
  });
}
export function resetAnnouncements() { values.clear(); sessionValues.clear(); failReads = failWrites = false; announcementRequest.value = null; }
