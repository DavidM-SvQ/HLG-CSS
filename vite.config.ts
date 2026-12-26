import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/',
          name: 'Fantasy Ciclismo HLG',
          short_name: 'Fantasy HLG',
          description:
            'Liga Fantasy de Ciclismo HLG: clasificaciones, draft, predictor xPts, rivalidades H2H y álbum de logros.',
          lang: 'es',
          theme_color: '#171a21',
          background_color: '#121418',
          display: 'standalone',
          orientation: 'portrait-primary',
          start_url: '/',
          scope: '/',
          categories: ['sports', 'games', 'entertainment'],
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
          shortcuts: [
            {
              name: 'General Temporada',
              short_name: 'Temporada',
              description: 'Ver la clasificación general y estadísticas de la temporada',
              url: '/season',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Resultados de Carrera',
              short_name: 'Carreras',
              description: 'Consultar clasificaciones y etapas por carrera',
              url: '/race',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Startlist y Predictor xPts',
              short_name: 'Startlist',
              description: 'Ver corredores convocados y previas xPts',
              url: '/startlist',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Equipos del Draft',
              short_name: 'Equipos',
              description: 'Explorar plantillas y vitrinas de logros por mánager',
              url: '/team',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          globIgnores: ['**/vendor-editor-*.js', '**/TestsView-*.js', '**/TestsIdeasTracker-*.js'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//],
          runtimeCaching: [
            {
              urlPattern: /^\/api\/.*/i,
              handler: 'NetworkOnly',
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
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;

            if (
              id.includes('/react/') ||
              id.includes('/react-dom/') ||
              id.includes('/react-router/') ||
              id.includes('/react-router-dom/') ||
              id.includes('/scheduler/') ||
              id.includes('/react-is/')
            ) {
              return 'vendor-react';
            }

            if (id.includes('/@supabase/')) {
              return 'vendor-supabase';
            }

            if (
              id.includes('/@tiptap/') ||
              id.includes('/prosemirror-') ||
              id.includes('/orderedmap/') ||
              id.includes('/rope-sequence/') ||
              id.includes('/w3c-keyname/')
            ) {
              return 'vendor-editor';
            }

            if (
              id.includes('/recharts/') ||
              id.includes('/d3-') ||
              id.includes('/victory-vendor/') ||
              id.includes('/react-smooth/')
            ) {
              return 'vendor-charts';
            }

            if (id.includes('/motion/') || id.includes('/framer-motion/')) {
              return 'vendor-motion';
            }

            if (id.includes('/lucide-react/')) {
              return 'vendor-icons';
            }

            if (
              id.includes('/@base-ui/') ||
              id.includes('/cmdk/') ||
              id.includes('/sonner/') ||
              id.includes('/canvas-confetti/') ||
              id.includes('/class-variance-authority/') ||
              id.includes('/clsx/') ||
              id.includes('/tailwind-merge/')
            ) {
              return 'vendor-ui';
            }

            if (
              id.includes('/zustand/') ||
              id.includes('/localforage/') ||
              id.includes('/papaparse/') ||
              id.includes('/@tanstack/react-virtual/') ||
              id.includes('/modern-screenshot/')
            ) {
              return 'vendor-data';
            }
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react-router-dom',
        'lucide-react',
        'recharts',
        'zustand',
        'zustand/react/shallow',
        '@supabase/supabase-js',
        'cmdk',
        'sonner',
        'localforage',
        'papaparse',
        'motion/react',
        '@tanstack/react-virtual',
        'modern-screenshot',
        'canvas-confetti',
        'clsx',
        'tailwind-merge',
      ],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
