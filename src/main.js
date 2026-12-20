import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import './style.css';
import './presentation.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import '@fontsource/roboto/latin-300.css';
import '@fontsource/roboto/latin-400.css';
import '@fontsource/roboto/latin-500.css';
import '@fontsource/roboto/latin-700.css';
import '@fontsource/roboto/latin-400-italic.css';
import '@fontsource/roboto/latin-500-italic.css';
import '@fontsource/roboto/latin-700-italic.css';
import { initTheme } from './services/theme';

// Initialize theme immediately before mount
initTheme();

// Initialize PWA service worker registration if available
import { registerSW } from 'virtual:pwa-register';

function cacheDiagramExamples(controller) {
  const assets = document.querySelector('meta[name="offline-diagram-assets"]')?.content;
  if (!controller || !assets || !navigator.onLine || navigator.connection?.saveData) return;
  // Workbox handles these as optional CacheFirst reads after activation.
  // The filenames are relative to the service worker scope, including on Pages.
  controller.postMessage({
    type: 'CACHE_URLS',
    payload: { urlsToCache: assets.split(' ') },
  });
}

function enableOfflineSupport() {
  const workers = navigator.serviceWorker;
  if (!workers) return;
  registerSW({
    immediate: true,
    onNeedRefresh() {
      console.log('New content available, ready to reload.');
    },
    onOfflineReady() {
      console.log('The app shell is available offline.');
    },
  });
  const cacheExamples = () => cacheDiagramExamples(workers.controller);
  workers.addEventListener('controllerchange', cacheExamples);
  window.addEventListener('online', cacheExamples);
  cacheExamples();
}

try {
  enableOfflineSupport();
} catch (error) {
  // Some privacy settings block even reading navigator.serviceWorker.
  console.warn('Offline support unavailable.', error);
}

const app = createApp(App);
app.use(router);
app.mount('#app');
