import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';
import { localDevelopmentPlugin } from '../scripts/local-development/vite-plugin.js';
import { designTokensPlugin } from '../scripts/design-tokens-vite-plugin.js';
import { releaseManifestPlugin } from '../scripts/release-manifest-vite-plugin.js';

const local = path => fileURLToPath(new URL(path, import.meta.url));
export default defineConfig(({ command }) => {
  const testBrowserHost = process.env.STORYBOOK_BROWSER_API_HOST;
  return {
    base: './',
    envDir: local('./env'),
    envPrefix: 'STORYBOOK_PUBLIC_',
    server: testBrowserHost ? { host: testBrowserHost } : undefined,
    plugins: [releaseManifestPlugin(), vue(), designTokensPlugin(), localDevelopmentPlugin({ staticCatalog: command === 'build', surface: 'storybook' })],
    // The state toolbar imports theming lazily; prebundle it so a cold browser
    // test run cannot reload its test modules partway through the suite.
    optimizeDeps: { include: ['storybook/theming'] },
    resolve: { alias: [
      { find: '@', replacement: local('../src') },
      { find: /^(?:.*[\\/])api(?:\.js)?$/, replacement: local('../stories/support/api.js') },
      { find: /^(?:.*[\\/])bookmarks(?:\.js)?$/, replacement: local('../stories/support/bookmarks.js') },
      { find: /^(?:.*[\\/])storage(?:\.js)?$/, replacement: local('../stories/support/storage.js') },
      { find: /^(?:.*[\\/])localActions(?:\.js)?$/, replacement: local('../stories/support/localActions.js') },
      { find: /^(?:.*[\\/])savedRepresentatives(?:\.js)?$/, replacement: local('../stories/support/savedRepresentatives.js') },
      { find: /^(?:.*[\\/])announcements(?:\.js)?$/, replacement: local('../stories/support/announcements.js') },
      { find: /^(?:.*[\\/])railSettings(?:\.js)?$/, replacement: local('../stories/support/settings.js') },
      { find: /^(?:.*[\\/])styleSettings(?:\.js)?$/, replacement: local('../stories/support/settings.js') },
      { find: /^(?:.*[\\/])streetmix(?:\.js)?$/, replacement: local('../stories/support/streetmix.js') },
      { find: /^(?:.*[\\/])presentationApi(?:\.js)?$/, replacement: local('../stories/support/presentationApi.js') },
      { find: /^(?:.*[\\/])presentationSession(?:\.js)?$/, replacement: local('../stories/support/presentationSession.js') },
    ] },
    define: {
      __STORYBOOK_COMMIT__: JSON.stringify(process.env.GITHUB_SHA?.slice(0, 8) || 'local'),
    },
  };
});
