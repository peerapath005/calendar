import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  base: process.env.BASE_PATH || '/',
  envPrefix: 'SUPABASE_',
  build: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        register: resolve(__dirname, 'register.html'),
        calendar: resolve(__dirname, 'calendar.html'),
      },
    },
  },
});