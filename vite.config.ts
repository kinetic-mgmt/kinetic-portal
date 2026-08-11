import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Kinetic Portal v2 — desktop-first admin app on the existing Supabase backend.
export default defineConfig({
  base: '/kinetic-portal/',
  plugins: [react(), tailwindcss()],
  server: { port: 5273, host: true },
})
