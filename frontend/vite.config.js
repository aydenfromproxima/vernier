import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { qrcode } from 'vite-plugin-qrcode';

export default defineConfig({
  plugins: [react(), qrcode()],
  server: {
    host: true,
    allowedHosts: true,
    proxy: {
      '/measure': 'http://localhost:5000',
      '/classify': 'http://localhost:5000',
      '/feedback': 'http://localhost:5000',
      '/stats': 'http://localhost:5000',
      '/history': 'http://localhost:5000',
      '/signup': 'http://localhost:5000',
      '/login': 'http://localhost:5000',
      '/me': 'http://localhost:5000',
    },
  },
})