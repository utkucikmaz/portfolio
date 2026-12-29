import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import svgr from 'vite-plugin-svgr'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    svgr({
      include: '**/*.svg',
    }),
  ],
  build: {
    rollupOptions: {
      // Volute has a page of its own: /volute
      input: { main: 'index.html', volute: 'volute/index.html' },
      output: {
        manualChunks: {
          // three.js is left out on purpose: named here, it would also take in
          // what React shares with it, and every page would load it.
          'react-vendor': [
            'react',
            'react/jsx-runtime',
            'react-dom',
            'scheduler',
          ],
          'i18n-vendor': [
            'i18next',
            'react-i18next',
            'i18next-browser-languagedetector',
          ],
          'animation-vendor': ['framer-motion'],
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
})
