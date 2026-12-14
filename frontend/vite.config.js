import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Gym-Bro: app standalone. Sin backend ni proxy: las imágenes y GIFs se sirven desde
// public/img y public/gif (los deja ahí scripts/media.mjs) y viajan dentro del APK.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { chunkSizeWarningLimit: 1500 }
})
