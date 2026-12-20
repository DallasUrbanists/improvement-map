import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: './tests/ux', testMatch: 'live.spec.js',
  timeout: 60000, workers: 1, retries: 0,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report/ux-live', open: 'never' }]],
  outputDir: 'test-results/ux-live',
  use: { serviceWorkers: 'block', screenshot: 'only-on-failure', trace: 'retain-on-failure', reducedMotion: 'reduce' },
  projects: [
    { name: 'android', use: { ...devices['Pixel 5'] } },
    { name: 'iphone', use: { ...devices['iPhone 13'], colorScheme: 'dark' } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
});
