import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const server = { host: '0.0.0.0', port: 3000, strictPort: true, allowedHosts: ['.preview.chatgpt.site'] }
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server,
  preview: server,
  worker: { format: 'es' },
  build: { target: 'es2022' },
})
