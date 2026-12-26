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
          enabled: false,
        },
      }),
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            const normalizedId = id.replace(/\\/g, '/');
            const nmIndex = normalizedId.lastIndexOf('/node_modules/');
            if (nmIndex === -1) return;

            const pkgPath = normalizedId.slice(nmIndex + '/node_modules/'.length);
            const hasPkg = (prefixes: string[]) =>
              prefixes.some((p) => pkgPath.startsWith(p));

            if (
              hasPkg([
                'react/',
                'react-dom/',
                'react-router/',
                'react-router-dom/',
                'scheduler/',
                'react-is/',
                'cookie/',
                'set-cookie-parser/',
              ])
            ) {
              return 'vendor-react';
            }

            if (hasPkg(['@supabase/'])) {
              return 'vendor-supabase';
            }

            if (
              hasPkg([
                '@tiptap/',
                'prosemirror-',
                'orderedmap/',
                'rope-sequence/',
                'w3c-keyname/',
                'linkifyjs/',
              ])
            ) {
              return 'vendor-editor';
            }

            if (
              hasPkg([
                'recharts/',
                'd3-',
                'victory-vendor/',
                'react-smooth/',
                'es-toolkit/',
                'decimal.js-light/',
                'eventemitter3/',
                'tiny-invariant/',
                '@reduxjs/toolkit/',
                'redux/',
                'react-redux/',
                'reselect/',
                'immer/',
              ])
            ) {
              return 'vendor-charts';
            }

            if (hasPkg(['motion/', 'framer-motion/', 'motion-dom/', 'motion-utils/'])) {
              return 'vendor-motion';
            }

            if (hasPkg(['lucide-react/'])) {
              return 'vendor-icons';
            }

            if (
              hasPkg([
                '@base-ui/',
                '@floating-ui/',
                'tabbable/',
                'cmdk/',
                'sonner/',
                'canvas-confetti/',
                'class-variance-authority/',
                'clsx/',
                'tailwind-merge/',
              ])
            ) {
              return 'vendor-ui';
            }

            if (
              hasPkg([
                'zustand/',
                'use-sync-external-store/',
                'localforage/',
                'papaparse/',
                '@tanstack/react-virtual/',
                '@tanstack/virtual-core/',
                'modern-screenshot/',
              ])
            ) {
              return 'vendor-data';
            }
          },
        },
      },
    },
    resolve: {
      dedupe: ['react', 'react-dom', 'react-router', 'react-router-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    optimizeDeps: {
      include: [
        'react',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'react-dom',
        'react-dom/client',
        'react-is',
        'react-router-dom',
        'lucide-react',
        'recharts',
        'zustand',
        'zustand/react/shallow',
        '@supabase/supabase-js',
        '@base-ui/react/button',
        '@base-ui/react/checkbox',
        '@base-ui/react/dialog',
        '@base-ui/react/input',
        '@base-ui/react/menu',
        '@base-ui/react/merge-props',
        '@base-ui/react/popover',
        '@base-ui/react/preview-card',
        '@base-ui/react/select',
        '@base-ui/react/tooltip',
        '@base-ui/react/use-render',
        '@tiptap/react',
        '@tiptap/starter-kit',
        'class-variance-authority',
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
