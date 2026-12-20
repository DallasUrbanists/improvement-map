import { resetAnnouncements } from './announcements.js';
import { resetApiScenario } from './api.js';
import { resetBookmarks } from './bookmarks.js';
import { resetLocalActions } from './localActions.js';
import { resetSavedRepresentatives } from './savedRepresentatives.js';
import { resetPresentationApi } from './presentationApi.js';
import { resetPresentationSession } from './presentationSession.js';
import { resetSettings } from './settings.js';
import { resetStorage } from './storage.js';
import { resetStreetmix } from './streetmix.js';

export function resetCatalogFixtures() {
  resetApiScenario();
  resetAnnouncements();
  resetBookmarks();
  resetLocalActions();
  resetSavedRepresentatives();
  resetPresentationApi();
  resetPresentationSession();
  resetSettings();
  resetStorage();
  resetStreetmix();
}
