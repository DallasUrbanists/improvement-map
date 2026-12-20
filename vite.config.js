import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';
import fs from 'fs';
import { stagingBuildPlugin } from './scripts/staging-build.js';
import { localDevelopmentPlugin } from './scripts/local-development/vite-plugin.js';
import { designTokensPlugin } from './scripts/design-tokens-vite-plugin.js';
import { releaseManifestPlugin } from './scripts/release-manifest-vite-plugin.js';

// Generate 404.html for GitHub Pages SPA routing fallback
function spa404Plugin() {
  let outDir;
  return {
    name: 'spa-404-plugin',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const indexPath = path.join(outDir, 'index.html');
      const notFoundPath = path.join(outDir, '404.html');
      if (fs.existsSync(indexPath)) {
        fs.copyFileSync(indexPath, notFoundPath);
      }
    },
  };
}

// Record the hashed gallery chunks without importing or parsing their 3 MB of
// example data. A missing fixture must never prevent the app worker installing.
function diagramAssetsPlugin() {
  return {
    name: 'offline-diagram-assets',
    apply: 'build',
    transformIndexHtml(_html, { bundle }) {
      const assets = Object.keys(bundle).filter(file => /^assets\/diagram-[\w-]+\.js$/.test(file));
      return [{ tag: 'meta', attrs: { name: 'offline-diagram-assets', content: assets.join(' ') } }];
    },
  };
}

const getBasePath = (env) => {
  if (env.BASE_PATH !== undefined) {
    if (env.BASE_PATH === '' || env.BASE_PATH === '/') return '/';
    return env.BASE_PATH.endsWith('/') ? env.BASE_PATH : `${env.BASE_PATH}/`;
  }
  return '/';
};

export default defineConfig(({ mode }) => ({
  base: mode === 'sandbox' ? '/' : getBasePath({ ...loadEnv(mode, process.cwd(), ''), ...process.env }),
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const fixture = id.match(/[\\/](test-location-osm|additional-test-locations-osm|extra-test-locations-osm|arts-district-test-location|downtown-test-location)\.json$/);
          if (fixture) return `diagram-${fixture[1]}`;
        },
      },
    },
  },
  plugins: [
    ...(mode === 'sandbox' ? [localDevelopmentPlugin()] : []),
    releaseManifestPlugin(),
    vue(),
    designTokensPlugin(),
    spa404Plugin(),
    diagramAssetsPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'favicon.ico', 'robots.txt', 'apple-touch-icon.png', 'icons/*.png'],
      manifest: {
        name: 'Dallas Urbanists Improvement Map',
        short_name: 'Improvement Map',
        description: 'Touch-friendly, mobile-first civic improvement suggestion tool for pedestrians, cyclists, and transit users.',
        theme_color: '#0c2340',
        background_color: '#071527',
        display: 'standalone',
        orientation: 'any',
        start_url: './',
        icons: [
          {
            src: 'icons/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'icons/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: 'icons/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2}', '45degreee_fabric.webp', '5-dots.png', '**/arrow-left-edge.svg'],
        globIgnores: ['**/storybook/**', '**/build-info.json', '**/assets/diagram-*.js'],
        navigateFallbackDenylist: [/\/storybook(?:\/|$)/, /\/build-info\.json$/],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname === '/build-info.json',
            handler: 'NetworkOnly',
          },
          {
            urlPattern: /^https?:\/\/[^/]+\/api\/public-improvements\/presentation(?:\/|$)/i,
            handler: 'NetworkOnly',
          },
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /\/assets\/diagram-[\w-]+\.js$/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'diagram-fixtures-v1',
              expiration: { maxEntries: 10 },
              // Static hosting can rewrite a missing chunk to index.html (200).
              // Reject that fallback so a later download can repair the cache.
              plugins: [{
                cacheWillUpdate: ({ response }) =>
                  response.status === 200 && /^(application|text)\/javascript\b/i.test(response.headers.get('content-type')) ? response : null,
              }],
            },
          },
          {
            urlPattern: /^https:\/\/maps\.googleapis\.com\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'google-maps-api',
              networkTimeoutSeconds: 4,
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 7,
              },
            },
          },
          {
            // The app labels cached lists/details and exposes retry. Workbox
            // must not silently present a stale response as a successful HTTP read.
            urlPattern: /^https?:\/\/[^?#]+\/api\/public-improvements\/suggestions\/[^/?#]+\/[^/?#]+/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-suggestions-cache',
              networkTimeoutSeconds: 5,
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          }
        ]
      }
    }),
    stagingBuildPlugin(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  envPrefix: ['VITE_', 'GOOGLE_', 'MAPS_'],
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/__overpass-kumi': {
        target: 'https://overpass.private.coffee',
        changeOrigin: true,
        headers: { 'User-Agent': 'DallasUrbanists-ImprovementMap/4.2 (https://github.com/DallasUrbanists/improvement-map)' },
        rewrite: (url) => url.replace(/^\/__overpass-kumi/, '/api/interpreter'),
        timeout: 30000,
        proxyTimeout: 25000,
        configure: (proxy) => {
          proxy.on('error', (error, _request, response) => {
            if (response && !response.headersSent) {
              response.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
              response.end(`Overpass fallback proxy connection failed: ${error.message}`);
            }
          });
        },
      },
      '/__overpass': {
        target: 'https://overpass.openstreetmap.fr',
        changeOrigin: true,
        headers: { 'User-Agent': 'DallasUrbanists-ImprovementMap/4.2 (https://github.com/DallasUrbanists/improvement-map)' },
        rewrite: (url) => url.replace(/^\/__overpass/, '/api/interpreter'),
        timeout: 30000,
        proxyTimeout: 25000,
        configure: (proxy) => {
          proxy.on('error', (error, _request, response) => {
            if (response && !response.headersSent) {
              response.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
              response.end(`Overpass proxy connection failed: ${error.message}`);
            }
          });
        },
      },
    },
  }
}));
