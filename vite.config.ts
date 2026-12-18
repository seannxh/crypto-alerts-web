import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// The browser talks only to the dev server. /api is forwarded to the backend,
// so there is one origin and the backend needs no CORS settings.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backend = env.BACKEND_URL || 'http://localhost:8080'
  return {
    plugins: [react()],
    server: { proxy: { '/api': { target: backend, changeOrigin: true } } },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/test-setup.ts',
    },
  }
})
