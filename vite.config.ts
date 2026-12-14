import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The saved model runs are bundled into the page, so the main chunk is larger than Vite's default warning size.
export default defineConfig({
  plugins: [react()],
  build: { chunkSizeWarningLimit: 900 },
})
