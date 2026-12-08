import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

const PRIVATE_FOUNDER_ASSET_RE = /(?:Founder_Emblem|Cendana_The_Founder|Concierge_Gateway|Archway_Key|CD-P01|CD-P02|Signature_Graphic|botanical|nexus|CD-T0|texture|midnight_subtle|royal_navy_subtle)/i;

function stripPrivateFounderPublicAssets() {
  return {
    name: 'strip-private-founder-public-assets',
    closeBundle() {
      const distAistudioDir = path.resolve(import.meta.dirname, 'dist', 'assets', 'aistudio');
      if (!fs.existsSync(distAistudioDir)) return;
      for (const entry of fs.readdirSync(distAistudioDir)) {
        if (PRIVATE_FOUNDER_ASSET_RE.test(entry)) {
          fs.rmSync(path.join(distAistudioDir, entry), { force: true });
        }
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      stripPrivateFounderPublicAssets(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/',
          name: 'CENDANA — Centralisasi Dana & Aset',
          short_name: 'CENDANA',
          description:
            'Aplikasi pencatatan keuangan pribadi, anggaran bulanan, multi-wallet, dan target tabungan real-time.',
          theme_color: '#FAF8F3',
          background_color: '#FAF8F3',
          display: 'standalone',
          orientation: 'any',
          scope: '/',
          start_url: '/',
          lang: 'id',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          navigationPreload: true,
          maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,webp,woff2}'],
          globIgnores: [
            '**/assets/aistudio/image_*',
            '**/assets/aistudio/IMG_*',
            '**/assets/aistudio/Gemini_*',
            '**/assets/portfolio-captures/**',
            '**/assets/promo/scene-*',
            '**/kasbon-capture-fitur/**',
            '**/private/**',
            '**/founder-bundle*',
            '**/assets/aistudio/*Founder_Emblem*',
            '**/assets/aistudio/Cendana_The_Founder*',
            '**/assets/aistudio/*Concierge_Gateway*',
            '**/assets/aistudio/*Archway_Key*',
            '**/assets/aistudio/*CD-P01*',
            '**/assets/aistudio/*CD-P02*',
            '**/assets/aistudio/*botanical*',
            '**/assets/aistudio/*nexus*',
            '**/assets/aistudio/*CD-T0*',
            '**/assets/aistudio/*texture*',
            '**/assets/aistudio/*subtle*',
          ],
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//, /^\/__\//, /^\/private\//],
          runtimeCaching: [
            {
              urlPattern: /\/api\/private\//i,
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /\/assets\/aistudio\/.*(?:Founder_Emblem|Cendana_The_Founder|Concierge_Gateway|Archway_Key|CD-P01|CD-P02|Signature_Graphic|botanical|nexus|CD-T0|texture|midnight_subtle|royal_navy_subtle)/i,
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\/assets\/(?:portfolio-captures|promo)\//i,
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp)$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'kasbon-images-cache',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
    ],
    build: {
      sourcemap: false,
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
