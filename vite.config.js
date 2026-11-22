import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    // local dev: run the API with `cd server && npm run dev`
    proxy: { '/api': { target: 'http://localhost:3001' } },
  },
})
