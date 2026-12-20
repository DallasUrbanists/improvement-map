import { setup } from '@storybook/vue3-vite';
import { createRouter, createMemoryHistory } from 'vue-router';
import { watchEffect } from 'vue';
import { applyTheme } from '../src/services/theme.js';
import '../src/style.css';
import '../src/presentation.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import '@fontsource/roboto/latin-400.css';
import '@fontsource/roboto/latin-500.css';
import '@fontsource/roboto/latin-700.css';
import './preview.css';
import { resetCatalogFixtures } from '../stories/support/reset.js';
import { resetCatalogRoutes } from '../stories/support/appScreen.js';
import { installCatalogNetworkFixtures } from '../stories/support/network.js';
import { DocsThemeContainer } from './DocsThemeContainer.js';
import { skipAutoplay } from './editing-mode.js';

// Native editing defaults to no autoplay. The manager forwards query parameters but
// strips `embed`; set it in the preview before Storybook selects the story.
// Storybook 10.6.3 skips play functions in embed mode. Vitest's independent
// browser entry and production catalogs keep normal playback.
if (skipAutoplay({ development: import.meta.env.DEV, pathname: window.location.pathname,
  search: window.location.search, defaultEditing: import.meta.env.STORYBOOK_PUBLIC_EDITING })) {
  const url = new URL(window.location.href);
  url.searchParams.set('embed', 'true');
  window.history.replaceState(window.history.state, '', url);
}

installCatalogNetworkFixtures(window);
// The production workspace requests a location on mount. Keep catalog previews
// deterministic and never invoke the browser's permission prompt.
Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
  getCurrentPosition(_resolve, reject) { queueMicrotask(() => reject?.({ code: 1, message: 'Location unavailable in Storybook' })); },
  watchPosition(_resolve, reject) { queueMicrotask(() => reject?.({ code: 1, message: 'Location unavailable in Storybook' })); return 0; },
  clearWatch() {},
} });

const catalogRouter = createRouter({ history: createMemoryHistory(), routes: [
  { path: '/:pathMatch(.*)*', component: { template: '<div />' } },
] });
setup(app => app.use(catalogRouter));

export default {
  tags: ['autodocs', 'draft'],
  initialGlobals: { theme: 'light' },
  globalTypes: {
    theme: { description: 'Application color mode', toolbar: { icon: 'circlehollow', items: ['light', 'dark'], dynamicTitle: true } },
  },
  parameters: {
    layout: 'fullscreen',
    controls: { expanded: true, exclude: ['theme'] },
    a11y: { test: 'error' },
    options: { storySort: { order: ['Foundations', 'Components', 'Screens'] } },
    docs: { codePanel: true, container: DocsThemeContainer },
  },
  async beforeEach(context) {
    resetCatalogRoutes(catalogRouter);
    await catalogRouter.replace('/');
    resetCatalogFixtures();
    applyTheme(context.globals.theme || 'light');
    document.documentElement.removeAttribute('data-storybook-ready');
  },
  afterEach(context) { document.documentElement.setAttribute('data-storybook-ready', context.id); },
  decorators: [(story, context) => ({
    components: { story },
    setup() {
      const dark = context.globals.theme === 'dark';
      watchEffect(() => {
        document.documentElement.classList.toggle('dark', dark);
        document.documentElement.classList.toggle('light', !dark);
        document.body.classList.add('sb-preview', 'map-ui');
        document.documentElement.setAttribute('data-storybook-preview', 'ready');
      });
      return { dark };
    },
    template: '<story />',
  })],
};
