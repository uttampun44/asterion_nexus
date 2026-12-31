import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@assets': fileURLToPath(new URL('./src/assets', import.meta.url)),
      '@components': fileURLToPath(new URL('./src/components', import.meta.url)),
      '@page': fileURLToPath(new URL('./src/page', import.meta.url)),
      '@routes': fileURLToPath(new URL('./src/routes', import.meta.url)),
      '@utils': fileURLToPath(new URL('./src/utils', import.meta.url)),
      '@hooks': fileURLToPath(new URL('./src/hooks', import.meta.url)),
      '@context': fileURLToPath(new URL('./src/context-api', import.meta.url)),
    },
  },
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react(), tailwindcss()],
  server: {
    port: 3000,
    open: true,
    host: '0.0.0.0',
    allowedHosts: [
      'localhost',
      'asterion-nexus-j4ke.onrender.com',
    ],
    watch: {
      usePolling: true,
      interval: 100,
    },
  
    proxy: {
      '/api': {
        target: 'https://asterion-nexus-1.onrender.com',
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: '0.0.0.0',
    allowedHosts: [
      'localhost',
      'asterion-nexus-j4ke.onrender.com',
    ],
  },
})
