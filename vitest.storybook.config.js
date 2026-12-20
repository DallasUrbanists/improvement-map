import { defineConfig, mergeConfig } from 'vitest/config';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import previewConfig from './.storybook/vite.config.js';
const executablePath = process.env.STORYBOOK_BROWSER_EXECUTABLE_PATH;
export default defineConfig(({ mode }) => mergeConfig(
  previewConfig({ mode, command: 'serve', isSsrBuild: false, isPreview: false }),
  {
    test: {
      api: process.env.STORYBOOK_BROWSER_API_HOST ? { host: process.env.STORYBOOK_BROWSER_API_HOST } : undefined,
      projects: ['light', 'dark'].map(theme => ({
        extends: true,
        // Each Vite server owns its optimizer cache; themes must not rewrite it concurrently.
        cacheDir: `node_modules/.cache/storybook-vitest-${theme}`,
        plugins: [storybookTest({ configDir: '.storybook', initialGlobals: { theme } })],
        test: {
          name: `storybook-${theme}`,
          maxWorkers: 2,
          browser: { enabled: true, headless: true, provider: playwright({ launchOptions: executablePath ? { executablePath } : undefined }), instances: [{ browser: 'chromium' }] },
        },
      })),
      reporters: ['default', 'json'],
      outputFile: { json: 'test-results/storybook/interactions.json' },
    },
  },
));
