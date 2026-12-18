import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { dashboardApi } from './dashboard-api.mjs'

const dashboardPlugin = {
  name: 'dashboard-api',
  configureServer(server) {
    server.middlewares.use(dashboardApi());
  },
  configurePreviewServer(server) {
    server.middlewares.use(dashboardApi());
  },
};

export default defineConfig({
  plugins: [dashboardPlugin, react()],
  server: {
    host: '127.0.0.1',
    cors: false,
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.history/**', '**/config.json', '**/*.local'] },
  },
  preview: { host: '127.0.0.1', cors: false },
})
