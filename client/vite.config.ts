import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react({
      // Disable Fast Refresh to prevent automatic reloads
      fastRefresh: false,
    }),
  ],
  server: {
    port: 5173,
    // Completely disable HMR to prevent cross-tab refreshes
    // Each tab should be independent
    hmr: false,
    // Disable file watching to prevent automatic reloads
    watch: null,
    // Disable all automatic reloads
    strictPort: false,
    proxy: {
      '/socket.io': {
        target: 'http://localhost:3000',
        ws: true
      }
    }
  },
  // Prevent automatic page reloads on file changes
  build: {
    watch: null
  },
  // Disable all HMR-related features
  optimizeDeps: {
    exclude: []
  }
})

